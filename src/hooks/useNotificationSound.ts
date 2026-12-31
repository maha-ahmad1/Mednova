"use client";

import { useEffect, useRef } from "react";
import {
  getNotificationDedupKey,
  useNotificationStore,
  type Notification,
} from "@/store/notificationStore";
import { useNotificationSoundStore } from "@/store/notificationSoundStore";
import {
  playNotificationSound,
  unlockNotificationAudio,
} from "@/lib/notificationSound";

// "click" covers touch screens, where the press events do not allow audio.
const GESTURE_EVENTS = ["pointerdown", "keydown", "touchstart", "click"] as const;

/**
 * Plays /sounds/notification.mp3 when a new unread notification reaches the
 * shared store, over Pusher/Echo or an API refetch. Mount this once near the
 * app root (it already lives in ClientEchoWrapper); it has no visual output.
 */
export const useNotificationSound = (): void => {
  const muted = useNotificationSoundStore((state) => state.muted);

  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  // Unlock audio on a user gesture anywhere in the app, retrying until it works.
  useEffect(() => {
    const removeListeners = () => {
      GESTURE_EVENTS.forEach((evt) =>
        window.removeEventListener(evt, handleGesture)
      );
    };
    const handleGesture = () => {
      void unlockNotificationAudio().then((isUnlocked) => {
        if (isUnlocked) removeListeners();
      });
    };
    GESTURE_EVENTS.forEach((evt) =>
      window.addEventListener(evt, handleGesture)
    );

    return removeListeners;
  }, []);

  useEffect(() => {
    // Keyed like the store's dedup, so the API copy of a live notification is not new.
    const seenKeys = new Set<string>();
    let hasApiLoaded = false;

    const remember = (list: Notification[]) =>
      list.forEach((item) => seenKeys.add(getNotificationDedupKey(item)));

    const { persist } = useNotificationStore;
    // Whatever was already on disk is the baseline, never news.
    const captureBaseline = () =>
      remember(useNotificationStore.getState().notifications);
    if (persist.hasHydrated()) captureBaseline();
    const unsubscribeHydration = persist.onFinishHydration(captureBaseline);

    const unsubscribe = useNotificationStore.subscribe((state, previous) => {
      if (!persist.hasHydrated()) return;

      // Cleared on logout: the next account starts from scratch.
      if (state.lastSyncTime === null && previous.lastSyncTime !== null) {
        seenKeys.clear();
        hasApiLoaded = false;
      }

      if (state.notifications === previous.notifications) return;

      const isFirstApiLoad =
        !hasApiLoaded && state.lastSyncTime !== previous.lastSyncTime;
      if (isFirstApiLoad) hasApiLoaded = true;

      const hasNewUnread = state.notifications.some(
        (item) => !item.read && !seenKeys.has(getNotificationDedupKey(item))
      );
      remember(state.notifications);

      // One sound per store update, however many notifications it brought.
      if (hasNewUnread && !isFirstApiLoad) {
        playNotificationSound(mutedRef.current);
      }
    });

    return () => {
      unsubscribeHydration();
      unsubscribe();
    };
  }, []);
};
