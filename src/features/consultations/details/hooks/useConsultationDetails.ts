import { useSession } from "next-auth/react";
import { useFetcher } from "@/hooks/useFetcher";
import { useUserTimeZone } from "@/hooks/useUserTimeZone";
import type { ConsultationDetails } from "@/features/payment/types";

/**
 * The only reader of the consultation details endpoint. The 'consultant' URL segment is a
 * backend naming quirk: the response shape depends on the token (patient or consultant).
 * `scope` keeps each page's cache entry separate.
 */
export function useConsultationDetails(
  id: string | null,
  type: "video" | "chat" | null,
  scope: "details" | "payment" | "payment-success" = "details",
) {
  const timeZone = useUserTimeZone();
  const { status } = useSession();
  const endpoint = id && type ? `/api/consultation-request/consultant/${id}/${type}` : null;

  const { data, isLoading, error, refetch } = useFetcher<ConsultationDetails, { current_time_zone: string }>(
    ["consultation", scope, id, type],
    endpoint,
    { enabled: !!timeZone, params: { current_time_zone: timeZone } },
  );

  // A disabled query does not report loading, which would flash the "not found" state.
  const isWaiting = !!endpoint && (!timeZone || (status === "loading" && !data));

  return { data, error, refetch, isLoading: isLoading || isWaiting };
}
