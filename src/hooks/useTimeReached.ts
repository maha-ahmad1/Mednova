"use client";

import { useEffect, useState } from "react";

// Longer delays overflow setTimeout and fire immediately (about 24.8 days).
const MAX_TIMEOUT_MS = 2_147_483_647;

/** Whether `timestamp` has passed; flips on time without a refresh. False without one. */
export function useTimeReached(timestamp: number | null) {
  const isReached = timestamp !== null && Date.now() >= timestamp;
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (timestamp === null || isReached) return;

    const recheck = () => setTick((value) => value + 1);
    const timerId = setTimeout(recheck, Math.min(timestamp - Date.now(), MAX_TIMEOUT_MS));
    // Timers lag in background tabs and during sleep.
    document.addEventListener("visibilitychange", recheck);
    return () => {
      clearTimeout(timerId);
      document.removeEventListener("visibilitychange", recheck);
    };
  }, [timestamp, isReached, tick]);

  return isReached;
}
