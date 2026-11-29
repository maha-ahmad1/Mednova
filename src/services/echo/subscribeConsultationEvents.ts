import type { MutableRefObject } from "react";
import { toast } from "sonner";
import type { Notification } from "@/store/notificationStore";
import {
  createConsultationMessageNotification,
  createConsultationNotification,
  type ConsultationMessageEvent,
} from "@/utils/notificationFactory";
import {
  createConsultationRequest,
  type ConsultationEvent,
} from "@/services/consultations/consultationFactory";
import type { ConsultationRequest } from "@/types/consultation";

interface SubscribeConsultationEventsParams {
  channel: {
    listen: (event: string, callback: (payload: unknown) => void) => void;
    subscribed: (callback: () => void) => void;
    error: (callback: (error: unknown) => void) => void;
  };
  requestsRef: MutableRefObject<ConsultationRequest[]>;
  addRequest: (request: ConsultationRequest) => void;
  updateRequest: (id: number, payload: Partial<ConsultationRequest>) => void;
  addNotification: (notification: Notification) => void;
  setSubscribed: (value: boolean) => void;
  channelName: string;
  deduplicator: {
    markIfNew: (key: string) => boolean;
    removeAfter: (key: string, delayMs: number) => void;
  };
}

const getConsultationNotificationMeta = (
  status: ConsultationEvent["status"],
): { type: Notification["type"]; title: string } => {
  switch (status) {
    case "accepted":
      return {
        type: "consultation_accepted",
        title: "تم قبول طلب الاستشارة",
      };
    case "active":
      return {
        type: "consultation_active",
        title: "تم تفعيل الاستشارة",
      };
    case "completed":
      return {
        type: "consultation_completed",
        title: "تم إكمال الاستشارة",
      };
    case "cancelled":
      return {
        type: "consultation_cancelled_by_consultant",
        title: "تم إلغاء طلب الاستشارة",
      };
    case "pending":
    default:
      return {
        type: "consultation_requested",
        title: "طلب استشارة جديد",
      };
  }
};

const handleConsultationEvent = (
  event: ConsultationEvent,
  eventType: "requested" | "updated",
  params: Omit<SubscribeConsultationEventsParams, "channel" | "setSubscribed">,
) => {
  const eventTimestamp = event.updated_at || event.created_at || "no-ts";
  const eventKey = `consultation:${eventType}:${event.id}:${event.status}:${eventTimestamp}`;

  if (!params.deduplicator.markIfNew(eventKey)) {
    return;
  }


  const existingRequest = params.requestsRef.current.find((r) => r.id === event.id);

  if (eventType === "requested") {
    if (existingRequest) {
      params.updateRequest(event.id, {
        status: event.status,
        updated_at: event.updated_at || new Date().toISOString(),
        video_room_link: event.video_room_link || existingRequest.video_room_link,
      });
    } else {
      params.addRequest(createConsultationRequest(event));
    }

    const notificationMeta = getConsultationNotificationMeta(event.status);
    const notification = createConsultationNotification(
      event,
      notificationMeta.type,
      notificationMeta.title,
    );
    params.addNotification(notification);

    toast.info(event.message, {
      duration: 5000,
      position: "top-center",
    });
  } else if (eventType === "updated") {
    if (!existingRequest) {
      params.addRequest(createConsultationRequest(event));
    } else {
      params.updateRequest(event.id, {
        status: event.status,
        updated_at: event.updated_at || new Date().toISOString(),
        video_room_link: event.video_room_link || existingRequest.video_room_link,
        type: event.consultation_type || existingRequest.type,
      });
    }

    const notificationMeta = getConsultationNotificationMeta(event.status);
    const notification = createConsultationNotification(
      event,
      notificationMeta.type,
      notificationMeta.title,
    );
    params.addNotification(notification);

    toast.info(notificationMeta.title, {
      duration: 5000,
      position: "top-center",
    });
  }

  params.deduplicator.removeAfter(eventKey, 10000);
};

export const subscribeConsultationEvents = (
  params: SubscribeConsultationEventsParams,
): void => {
  const baseParams = {
    requestsRef: params.requestsRef,
    addRequest: params.addRequest,
    updateRequest: params.updateRequest,
    addNotification: params.addNotification,
    deduplicator: params.deduplicator,
    channelName: params.channelName,
  };

  params.channel.listen("ConsultationRequestedBroadcast", (event) => {
    handleConsultationEvent(event as ConsultationEvent, "requested", baseParams);
  });

  params.channel.listen("ConsultationUpdatedBroadcast", (event) => {
    handleConsultationEvent(event as ConsultationEvent, "updated", baseParams);
  });

  params.channel.listen("ConsultationMessageBroadcast", (event) => {
    const notification = createConsultationMessageNotification(
      event as ConsultationMessageEvent,
    );
    params.addNotification(notification);
  });

  params.channel.subscribed(() => {
    params.setSubscribed(true);
  });

  params.channel.error(() => {
    params.setSubscribed(false);
  });
};
