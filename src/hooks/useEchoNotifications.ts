"use client";

import { useCallback, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter as useLocaleRouter } from "@/i18n/navigation";
import {
  listenToKawaderEvents,
  type KawaderRealtimeContext,
} from "@/features/kawader/utils/kawader-realtime";
import type { KawaderTranslator } from "@/features/kawader/utils/kawader-notification";
import { getEcho } from "@/lib/echo";
import { useConsultationStore } from "@/store/consultationStore";
import { useNotificationStore } from "@/store/notificationStore";
import { subscribeConsultationEvents } from "@/services/echo/subscribeConsultationEvents";
import { subscribeAccountEvents } from "@/services/echo/subscribeAccountEvents";
import {
  getMessagesReadChannelName,
  subscribeMessageReadEvents,
} from "@/services/echo/subscribeMessageReadEvents";
import { subscribeMeasurementEvents } from "@/services/echo/subscribeMeasurementEvents";
import { subscribeProgramReviewEvents } from "@/services/echo/subscribeProgramReviewEvents";
import { useEventDeduplicator } from "@/hooks/useEventDeduplicator";
import { logger } from "@/utils/logger";

const RETRY_THROTTLE_MS = 30_000;

interface WatchedChannel {
  channel: {
    subscription: {
      subscribed: boolean;
      subscriptionPending: boolean;
      subscribe: () => void;
    };
    error: (callback: (error: unknown) => void) => unknown;
  };
  lastRetryAt: number;
}

// Logs one warning per failed auth attempt. The label keeps user ids out of the log.
const watchChannel = (
  channel: WatchedChannel["channel"],
  label: string,
  skipFirstWarning = false,
): WatchedChannel => {
  let skip = skipFirstWarning;
  channel.error((error) => {
    if (skip) {
      skip = false;
      return;
    }
    const status = (error as { status?: number } | null)?.status;
    logger.warn("Realtime channel subscription failed", label, status ?? "unknown status");
  });
  return { channel, lastRetryAt: 0 };
};

export const useEchoNotifications = (): void => {
  const { data: session, update, status } = useSession();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  const t = useTranslations("accountStatus");
  const tRoot = useTranslations();
  const queryClient = useQueryClient();
  const locale = useLocale();
  const tKawader = useTranslations("kawader");
  const localeRouter = useLocaleRouter();

  // Read by the Kawader listener on every event, so the main effect below does not
  // need locale/translator/router as dependencies (it would re-subscribe on each change).
  const kawaderContextRef = useRef<KawaderRealtimeContext | null>(null);
  useEffect(() => {
    kawaderContextRef.current = {
      role: "patient",
      queryClient,
      locale,
      t: tKawader as unknown as KawaderTranslator,
      userId: session?.user?.id,
      navigate: (href) => localeRouter.push(href),
    };
  }, [queryClient, locale, tKawader, localeRouter, session?.user?.id]);

  const addRequest = useConsultationStore((state) => state.addRequest);
  const updateRequest = useConsultationStore((state) => state.updateRequest);
  const requests = useConsultationStore((state) => state.requests);
  const addNotification = useNotificationStore((state) => state.addNotification);
  const clearNotifications = useNotificationStore((state) => state.clearNotifications);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  const requestsRef = useRef(requests);
  useEffect(() => {
    requestsRef.current = requests;
  }, [requests]);

  const echoRef = useRef<ReturnType<typeof getEcho> | null>(null);
  const subscribedRef = useRef(false);
  const channelNameRef = useRef<string>("");
  // Channels of the current subscription, watched for failed auth.
  const channelsRef = useRef<WatchedChannel[]>([]);

  const userId = session?.user?.id;
  const role = session?.user?.type_account || session?.role;
  const token = session?.accessToken;
  const hasToken = !!token;
  // Not `status` itself: it turns "loading" during update(), which must not resubscribe.
  const isSignedOut = status === "unauthenticated";

  const dedupScope = userId && role ? `${userId}:${role}` : "anonymous";
  const deduplicator = useEventDeduplicator(dedupScope);
  const lastIdentityRef = useRef<string | null>(null);
  const instanceIdRef = useRef<string>(
    `echo-hook-${Math.random().toString(36).slice(2, 10)}`
  );

  // Everything the subscription and its handlers read besides the identity. Kept in a
  // ref so a new session object, translator, etc. never re-subscribes the channels.
  // This effect must stay above the ones that read the ref.
  const latest = {
    token,
    sessionUser: session?.user,
    update,
    t,
    tRoot,
    queryClient,
    addRequest,
    updateRequest,
    addNotification,
    clearNotifications,
    deduplicator,
  };
  const latestRef = useRef(latest);
  useEffect(() => {
    latestRef.current = latest;
  });

  // Pusher never retries a failed channel auth by itself. Only channels that are
  // neither subscribed nor pending are retried; nothing is left.
  const retryFailedChannels = useCallback(() => {
    // While disconnected, Pusher re-subscribes every channel itself on reconnect.
    if (echoRef.current?.connector?.pusher?.connection?.state !== "connected") return;

    const now = Date.now();
    for (const watched of channelsRef.current) {
      const { subscription } = watched.channel;
      if (subscription.subscribed || subscription.subscriptionPending) continue;
      if (now - watched.lastRetryAt < RETRY_THROTTLE_MS) continue;
      watched.lastRetryAt = now;
      subscription.subscribe();
    }
  }, []);

  useEffect(() => {
    window.addEventListener("focus", retryFailedChannels);
    window.addEventListener("online", retryFailedChannels);
    return () => {
      window.removeEventListener("focus", retryFailedChannels);
      window.removeEventListener("online", retryFailedChannels);
    };
  }, [retryFailedChannels]);

  // A new token for the same user: Echo reads it on each channel auth, so the
  // subscribed channels stay as they are.
  useEffect(() => {
    if (!token || channelsRef.current.length === 0) return;
    getEcho(token);
    retryFailedChannels();
  }, [token, retryFailedChannels]);

  useEffect(() => {
    const instanceId = instanceIdRef.current;

    if (isSignedOut) {
      lastIdentityRef.current = null;
      latestRef.current.clearNotifications();
      latestRef.current.deduplicator.clear();
      return;
    }

    // Session still loading: keep everything as it is.
    const { token: accessToken } = latestRef.current;
    if (!hasToken || !accessToken || !userId) {
      return;
    }

    const {
      queryClient,
      addRequest,
      updateRequest,
      addNotification,
      clearNotifications,
      deduplicator,
    } = latestRef.current;

    const identityKey = `${userId}:${role}`;

    if (lastIdentityRef.current && lastIdentityRef.current !== identityKey) {
      clearNotifications();
      deduplicator.clear();
    }
    lastIdentityRef.current = identityKey;

    let channelName = "";
    if (role === "patient") {
      channelName = `patient.${userId}`;
    } else if (role === "therapist" || role === "rehabilitation_center") {
      channelName = `consultant.${userId}`;
    } else if (role === "admin") {
      return;
    } else {
      return;
    }

    if (echoRef.current && channelNameRef.current) {
      echoRef.current.leave(channelNameRef.current);
      subscribedRef.current = false;
    }

    const echo = getEcho(accessToken);
    echoRef.current = echo;
    channelNameRef.current = channelName;

    const channel = echo.private(channelName);
    const accountChannel = echo.private(`customer.${userId}`);

    const stopConsultationEvents = subscribeConsultationEvents({
      channel,
      queryClient,
      requestsRef,
      addRequest,
      updateRequest,
      addNotification,
      setSubscribed: (value) => {
        subscribedRef.current = value;
      },
      channelName,
      deduplicator,
      t: (key, values) => latestRef.current.tRoot(key, values),
    });

    subscribeAccountEvents({
      accountChannel,
      userId,
      addNotification,
      updateSession: (data) => latestRef.current.update(data),
      getSessionUser: () => latestRef.current.sessionUser,
      t: (key) => latestRef.current.t(key),
      instanceId,
    });

    // Read receipts for the current user's messages (private messages.read.{userId}).
    const stopMessageRead = subscribeMessageReadEvents({ echo, userId, queryClient });

    subscribeMeasurementEvents({
      channel,
      role: role as "patient" | "therapist" | "rehabilitation_center",
      queryClient,
      addNotification,
      t: (key, values) => latestRef.current.tRoot(key, values),
    });

    if (role === "therapist" || role === "rehabilitation_center") {
      subscribeProgramReviewEvents({
        channel,
        queryClient,
        addNotification,
      });
    }

    // Kawader events arrive on the patient's customer.{id} channel (same object as above).
    const stopKawaderListener =
      role === "patient"
        ? listenToKawaderEvents(accountChannel, () => kawaderContextRef.current)
        : undefined;

    channelsRef.current = [
      watchChannel(channel, "primary"),
      watchChannel(accountChannel, "account"),
      // subscribeMessageReadEvents already warns about its first failure.
      watchChannel(echo.private(getMessagesReadChannelName(userId)), "messages-read", true),
    ];

    return () => {
      channelsRef.current = [];
      stopKawaderListener?.();
      stopConsultationEvents();
      stopMessageRead();
      if (echoRef.current && channelNameRef.current) {
        echoRef.current.leave(channelNameRef.current);
        echoRef.current.leave(`customer.${userId}`);
        subscribedRef.current = false;
      }
    };
  }, [userId, role, hasToken, isSignedOut]);
};
