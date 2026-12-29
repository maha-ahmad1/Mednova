// Our own translated copy for consultation status changes. The backend `message` is only the
// fallback: callers use it when this returns null.

export type ConsultationViewerRole = "patient" | "consultant";

const STATUSES_WITH_TEXT = ["accepted", "active", "completed", "cancelled"];

export const getConsultationViewerRole = (
  role: string | null | undefined,
): ConsultationViewerRole | undefined => {
  if (role === "patient") return "patient";
  if (role === "therapist" || role === "rehabilitation_center") return "consultant";
  return undefined;
};

/** The name of the person on the other side of the consultation. */
export const getOtherPartyName = (
  data: Record<string, unknown>,
  role: ConsultationViewerRole,
): string | undefined => {
  const name = role === "patient" ? data.consultant_name : data.patient_name;
  return typeof name === "string" && name.trim() ? name : undefined;
};

// Stored notifications from the API carry no status, so their type stands in for it.
const getStatusFromType = (type: string | undefined): string | undefined => {
  if (type?.startsWith("consultation_cancelled")) return "cancelled";
  return type?.replace(/^consultation_/, "");
};

/** `t` is bound to the `notifications` namespace. */
export const getConsultationStatusText = (
  data: Record<string, unknown>,
  role: ConsultationViewerRole | undefined,
  t: (key: string, values: { name: string }) => string,
  type?: string,
): string | null => {
  const status = data.status || getStatusFromType(type);
  if (!role || typeof status !== "string" || !STATUSES_WITH_TEXT.includes(status)) return null;
  const name = getOtherPartyName(data, role);
  return name ? t(`consultationStatus.${status}.${role}`, { name }) : null;
};
