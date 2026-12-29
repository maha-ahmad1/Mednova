"use client";

import { useEffect, useState } from "react";
import { parseAppointmentTime } from "../utils/appointmentTime";

// Zoom becomes joinable this many minutes before the scheduled appointment time.
export const ZOOM_JOINABLE_LEAD_MS = 5 * 60 * 1000;

// Longer delays overflow setTimeout and fire immediately (about 24.8 days).
const MAX_TIMEOUT_MS = 2_147_483_647;

/**
 * Whether the session can be joined now; flips on time without a refresh. An active
 * consultation is always joinable, and so is one with no appointment time to check.
 */
export function useZoomJoinable(status: string, requestedTime: string | null | undefined) {
  const appointment = parseAppointmentTime(requestedTime);
  const opensAt = appointment ? appointment.getTime() - ZOOM_JOINABLE_LEAD_MS : null;
  const isTimeReached = opensAt === null || Date.now() >= opensAt;
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (opensAt === null || isTimeReached) return;

    const recheck = () => setTick((value) => value + 1);
    const timerId = setTimeout(recheck, Math.min(opensAt - Date.now(), MAX_TIMEOUT_MS));
    // Timers lag in background tabs and during sleep.
    document.addEventListener("visibilitychange", recheck);
    return () => {
      clearTimeout(timerId);
      document.removeEventListener("visibilitychange", recheck);
    };
  }, [opensAt, isTimeReached, tick]);

  return status === "active" || isTimeReached;
}
