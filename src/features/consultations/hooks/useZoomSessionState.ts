"use client";

import { useTimeReached } from "@/hooks/useTimeReached";
import { parseAppointmentTime } from "../utils/appointmentTime";

// Zoom becomes joinable this many minutes before the scheduled appointment time.
export const ZOOM_JOINABLE_LEAD_MS = 5 * 60 * 1000;
// Zoom stays joinable this many minutes after the session's confirmed end.
export const ZOOM_CLOSE_GRACE_MS = 30 * 60 * 1000;

export type ZoomSessionState = "early" | "open" | "ended";

/**
 * Where the session stands for joining. A missing end time never ends it. Before that, an active
 * consultation is always open, and so is one with no appointment time to check.
 */
export function useZoomSessionState(
  status: string,
  requestedTime: string | null | undefined,
  endTime: string | null | undefined,
): ZoomSessionState {
  const start = parseAppointmentTime(requestedTime);
  const end = parseAppointmentTime(endTime);
  const opensAt = start ? start.getTime() - ZOOM_JOINABLE_LEAD_MS : null;
  const closesAt = end ? end.getTime() + ZOOM_CLOSE_GRACE_MS : null;
  const isOpenTimeReached = useTimeReached(opensAt);
  const isCloseTimeReached = useTimeReached(closesAt);

  if (isCloseTimeReached) return "ended";
  return status === "active" || opensAt === null || isOpenTimeReached ? "open" : "early";
}
