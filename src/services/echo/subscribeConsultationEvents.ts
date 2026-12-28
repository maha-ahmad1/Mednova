import type { MutableRefObject } from "react";
import type { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Notification } from "@/store/notificationStore";
import { createConsultationNotification } from "@/utils/notificationFactory";
import {
  createConsultationRequest,
  type ConsultationEvent,
} from "@/services/consultations/consultationFactory";
import type { ConsultationRequest } from "@/types/consultation";
import { createVideoLinkRefresher, isDetailKeyOf } from "./refreshVideoRoomLink";
import { getConsultationStatusText } from "@/features/notifications/utils/consultationStatusText";

interface SubscribeConsultationEventsParams {
  channel: {
    listen: (event: string, callback: (payload: unknown) => void) => void;
    subscribed: (callback: () => void) => void;
    error: (callback: (error: unknown) => void) => void;
  };
  queryClient: QueryClient;
  requestsRef: MutableRefObject<ConsultationRequest[]>;
  addRequest: (request: ConsultationRequest) => void;
  updateRequest: (id: number, payload: Partial<ConsultationRequest>) => void;
  addNotification: (notification: Notification) => void;
  setSubscribed: (value: boolean) => void;
  channelName: string;
  /** Root translator: the keys passed to it are full paths. */
  t: (key: string, values: { name: string }) => string;
  deduplicator: {
    markIfNew: (key: string) => boolean;
    removeAfter: (key: string, delayMs: number) => void;
  };
}

const getConsultationNotificationMeta = (
  status: ConsultationEvent["status"],
): { type: Notification["type"]; title: string } => {
  switch (status) {
    case "accepted":
      return {
        type: "consultation_accepted",
        title: "تم قبول طلب الاستشارة",
      };
    case "active":
      return {
        type: "consultation_active",
        title: "تم تفعيل الاستشارة",
      };
    case "completed":
      return {
        type: "consultation_completed",
        title: "تم إكمال الاستشارة",
      };
    case "cancelled":
      return {
        // The payload does not say who cancelled.
        type: "consultation_cancelled",
        title: "تم إلغاء طلب الاستشارة",
      };
    case "pending":
      return {
        type: "consultation_requested",
        title: "طلب استشارة جديد",
      };
    default:
      return {
        type: "consultation_updated",
        title: "تحديث حالة الاستشارة",
      };
  }
};

type HandlerParams = Omit<
  SubscribeConsultationEventsParams,
  "channel" | "setSubscribed"
> & {
  videoLinkRefresher: ReturnType<typeof createVideoLinkRefresher>;
};

// The backend sends every status change (new, accepted, cancelled, active, completed) through
// ConsultationRequestedBroadcast on patient.{id} / consultant.{id}. The payload has no updated_at.
const handleConsultationEvent = (event: ConsultationEvent, params: HandlerParams) => {
  // hasLink is part of the key so a later event that carries the link is not dropped.
  const eventKey = `consultation:${event.id}:${event.status}:${Boolean(event.video_room_link)}`;

  if (!params.deduplicator.markIfNew(eventKey)) {
    return;
  }

  // Upsert by id: an existing consultation is updated, never duplicated.
  const existingRequest = params.requestsRef.current.find((r) => r.id === event.id);

  if (existingRequest) {
    params.updateRequest(event.id, {
      status: event.status,
      updated_at: new Date().toISOString(),
      video_room_link: event.video_room_link || existingRequest.video_room_link,
      type: event.consultation_type || existingRequest.type,
      data: { ...existingRequest.data, status: event.status },
    });
  } else {
    params.addRequest(createConsultationRequest(event));
  }

  const notificationMeta = getConsultationNotificationMeta(event.status);
  // An open details page of this consultation shows the old status until it refetches.
  params.queryClient.invalidateQueries({
    predicate: (query) => isDetailKeyOf(query.queryKey, event.id),
  });

  const statusText = getConsultationStatusText(
    { ...event },
    params.channelName.startsWith("patient.") ? "patient" : "consultant",
    (key, values) => params.t(`notifications.${key}`, values),
  );
  // The stored message stays the backend one: it is the dedup fingerprint shared with the API
  // copy, and the fallback when we have no text. The panel translates at display time.
  const title = statusText ?? notificationMeta.title;
  params.addNotification(createConsultationNotification(event, notificationMeta.type, title));

  toast.info(statusText ?? (event.message || title), {
    duration: 5000,
    position: "top-center",
  });

  if (event.video_room_link) {
    params.videoLinkRefresher.stop(event.id);
  } else if (
    event.consultation_type === "video" &&
    (event.status === "accepted" || event.status === "active")
  ) {
    params.videoLinkRefresher.start(event.id);
  }

  params.deduplicator.removeAfter(eventKey, 10000);
};

/** Returns a cleanup that cancels any pending video-link retries. */
export const subscribeConsultationEvents = (
  params: SubscribeConsultationEventsParams,
): (() => void) => {
  const videoLinkRefresher = createVideoLinkRefresher({
    queryClient: params.queryClient,
    hasLinkInStore: (id) =>
      Boolean(params.requestsRef.current.find((r) => r.id === id)?.video_room_link),
  });

  const baseParams: HandlerParams = {
    queryClient: params.queryClient,
    requestsRef: params.requestsRef,
    addRequest: params.addRequest,
    updateRequest: params.updateRequest,
    addNotification: params.addNotification,
    deduplicator: params.deduplicator,
    channelName: params.channelName,
    t: params.t,
    videoLinkRefresher,
  };

  params.channel.listen("ConsultationRequestedBroadcast", (event) => {
    handleConsultationEvent(event as ConsultationEvent, baseParams);
  });

  params.channel.subscribed(() => {
    params.setSubscribed(true);
  });

  params.channel.error(() => {
    params.setSubscribed(false);
  });

  return () => videoLinkRefresher.cancelAll();
};
