import type { Notification } from "@/store/notificationStore";
import type { ConsultationEvent } from "@/services/consultations/consultationFactory";
import type { MeasurementOutcome } from "@/features/measurements/utils/mapSessionOutcome";
import type {
  MeasurementEndedEventConsultant,
  MeasurementEndedEventPatient,
} from "@/features/measurements/types";

// Payload of the `.program.review` broadcast. `video_id` is null for a program-level decision
// and set for a video-level one.
export type ProgramReviewDecision =
  | "program_approved"
  | "program_video_approved"
  | "program_rejected"
  | "program_video_rejected";

export type ProgramReviewEvent = {
  decision: ProgramReviewDecision;
  program_id: number;
  video_id: number | null;
  rejection_reason: string | null;
  message: string;
};

export const createConsultationNotification = (
  event: ConsultationEvent,
  notificationType: Notification["type"],
  title: string,
): Notification => {
  const eventTimestamp = event.created_at || "no-ts";
  const serverCreatedAt = event.created_at || new Date().toISOString();
  const mapped: Notification = {
    id: `consultation_${event.id}_${notificationType}_${event.status}_${eventTimestamp}`,
    type: notificationType,
    title,
    message: event.message,
    read: false,
    createdAt: serverCreatedAt,
    source: "pusher",
    data: {
      consultation_id: event.id,
      patient_id: event.patient_id,
      patient_name: event.patient_name,
      consultant_id: event.consultant_id,
      consultant_name: event.consultant_name,
      consultant_type: event.consultant_type,
      consultation_type: event.consultation_type,
      status: event.status,
      video_room_link: event.video_room_link,
    },
  };
  return mapped;
};

// `body` is our own translated copy for {outcome, role} — never the backend's
// raw `event.message`, which is hardcoded English and not fit for a bilingual app.
export const createMeasurementNotification = (
  event: MeasurementEndedEventPatient | MeasurementEndedEventConsultant,
  outcome: MeasurementOutcome,
  body: string,
): Notification => {
  const mapped: Notification = {
    id: `measurement_${event.measurement_id}_${outcome.key}`,
    type: `measurement_${outcome.key}` as Notification["type"],
    title: body,
    message: body,
    read: false,
    createdAt: event.completed_at,
    source: "pusher",
    data: {
      consultation_id: event.consultation_id,
      consultation_type: event.consultation_type,
      measurement_id: event.measurement_id,
      exercise_type: event.exercise_type,
      status: event.status,
      end_reason: event.end_reason,
      needs_elevated_attention: outcome.needsElevatedAttention,
    },
  };
  return mapped;
};

export type ProgramReviewOutcome = "approved" | "rejected" | "neutral";

// Any decision outside the four known values is neutral (the backend may add more).
export const getProgramReviewOutcome = (decision: string): ProgramReviewOutcome => {
  switch (decision) {
    case "program_approved":
    case "program_video_approved":
      return "approved";
    case "program_rejected":
    case "program_video_rejected":
      return "rejected";
    default:
      return "neutral";
  }
};

export const createProgramReviewNotification = (
  event: ProgramReviewEvent,
): Notification => {
  const programId = Number(event.program_id);
  const videoId = event.video_id ?? null;
  const outcome = getProgramReviewOutcome(event.decision);
  const type: Notification["type"] =
    outcome === "approved"
      ? "program_review_approved"
      : outcome === "rejected"
        ? "program_review_rejected"
        : "system";
  const mapped: Notification = {
    id: `program_review_${programId}_${videoId ?? "program"}_${event.decision}`,
    type,
    title: event.message,
    message: event.message,
    read: false,
    createdAt: new Date().toISOString(),
    source: "pusher",
    data: {
      program_id: programId,
      video_id: videoId,
      decision: event.decision,
      rejection_reason: event.rejection_reason ?? null,
    },
  };
  return mapped;
};

export const createAccountStatusNotification = (
  event: {
    status: string;
    reason?: string;
    message?: string;
  },
  title: string,
  message: string,
): Notification => {
  const normalizedReason = event.reason?.trim() || "no-reason";
  const mapped: Notification = {
    id: `account_${event.status}_${normalizedReason.slice(0, 64)}`,
    type: event.status === "approved" ? "account_approved" : "account_rejected",
    title,
    message,
    read: false,
    createdAt: new Date().toISOString(),
    source: "pusher",
    data: event,
  };
  return mapped;
};
