import type { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createProgramReviewNotification,
  getProgramReviewOutcome,
  type ProgramReviewEvent,
} from "@/utils/notificationFactory";
import type { Notification } from "@/store/notificationStore";

interface Channel {
  listen: (event: string, callback: (payload: unknown) => void) => void;
}

interface SubscribeProgramReviewEventsParams {
  channel: Channel;
  queryClient: QueryClient;
  addNotification: (notification: Notification) => void;
}

// Reuses the existing consultant.{id} channel (already opened in useEchoNotifications.ts
// for consultation/measurement events) — this only attaches one more listener to it, no
// new Echo connection or channel subscription.
//
// Payload: { decision, program_id, video_id, rejection_reason, message }. `message` is the
// backend's own text and is what we show. Echo needs the leading dot for `broadcastAs` names,
// otherwise it prefixes the app namespace and the listener never fires.
export function subscribeProgramReviewEvents({
  channel,
  queryClient,
  addNotification,
}: SubscribeProgramReviewEventsParams): void {
  channel.listen(".program.review", (payload: unknown) => {
    const event = payload as ProgramReviewEvent;
    const programId = Number(event.program_id);

    queryClient.invalidateQueries({ queryKey: ["consultant-programs"] });
    queryClient.invalidateQueries({ queryKey: ["consultant-program", programId] });

    if (!event.message) return;

    addNotification(createProgramReviewNotification(event));

    const options = { description: event.rejection_reason ?? undefined };
    const outcome = getProgramReviewOutcome(event.decision);
    if (outcome === "approved") toast.success(event.message, options);
    else if (outcome === "rejected") toast.error(event.message, options);
    else toast.info(event.message, options);
  });
}
