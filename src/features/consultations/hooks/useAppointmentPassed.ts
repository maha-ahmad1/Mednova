"use client";

import { useTimeReached } from "@/hooks/useTimeReached";
import { parseAppointmentTime } from "../utils/appointmentTime";

/**
 * Whether a video appointment's time has passed. Chat consultations never expire, and nor does
 * one whose type or time is not known yet.
 */
export function useAppointmentPassed(
  type: string | null | undefined,
  requestedTime: string | null | undefined,
) {
  const startsAt =
    type === "video" ? (parseAppointmentTime(requestedTime)?.getTime() ?? null) : null;

  return useTimeReached(startsAt);
}
