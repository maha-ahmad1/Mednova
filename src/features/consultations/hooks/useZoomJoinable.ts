"use client";

import { useTimeReached } from "@/hooks/useTimeReached";
import { parseAppointmentTime } from "../utils/appointmentTime";

// Zoom becomes joinable this many minutes before the scheduled appointment time.
export const ZOOM_JOINABLE_LEAD_MS = 5 * 60 * 1000;

/**
 * Whether the session can be joined now. An active consultation is always joinable, and so is
 * one with no appointment time to check.
 */
export function useZoomJoinable(status: string, requestedTime: string | null | undefined) {
  const appointment = parseAppointmentTime(requestedTime);
  const opensAt = appointment ? appointment.getTime() - ZOOM_JOINABLE_LEAD_MS : null;
  const isTimeReached = useTimeReached(opensAt);

  return status === "active" || opensAt === null || isTimeReached;
}
