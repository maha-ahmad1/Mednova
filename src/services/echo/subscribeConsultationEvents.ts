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
  const debugTimestamp = new Date().toISOString();

  if (!params.deduplicator.markIfNew(eventKey)) {
    return;
  }

  console.log(`📨 استقبال حدث ${eventType}:`, {
    id: event.id,
    status: event.status,
    type: event.consultation_type,
    eventType,
  });

  const existingRequest = params.requestsRef.current.find((r) => r.id === event.id);

  if (eventType === "requested") {
    if (existingRequest) {
      console.log("📝 تحديث طلب موجود:", event.id);
      params.updateRequest(event.id, {
        status: event.status,
        updated_at: event.updated_at || new Date().toISOString(),
        video_room_link: event.video_room_link || existingRequest.video_room_link,
      });
    } else {
      console.log("➕ إضافة طلب جديد:", event.id);
      params.addRequest(createConsultationRequest(event));
    }

    const notificationMeta = getConsultationNotificationMeta(event.status);
    const notification = createConsultationNotification(
      event,
      notificationMeta.type,
      notificationMeta.title,
    );
    console.debug("[EchoDebug][Consultation] addNotification", {
      timestamp: debugTimestamp,
      eventType,
      consultationId: event.id,
      userId: event.patient_id,
      eventKey,
      notificationId: notification.id,
    });
    // TEMP DEBUG - remove after diagnosing sound issue
    console.log("🔔 [SoundDebug] Notification received (consultation:requested)", {
      notificationId: notification.id,
      consultationId: event.id,
    });
    params.addNotification(notification);

    toast.info(event.message, {
      duration: 5000,
      position: "top-center",
    });
  } else if (eventType === "updated") {
    if (!existingRequest) {
      console.log("⚠️ طلب غير موجود للتحديث، سيتم إضافه:", event.id);
      params.addRequest(createConsultationRequest(event));
    } else {
      console.log("🔄 تحديث طلب موجود:", event.id);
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
    console.debug("[EchoDebug][Consultation] addNotification", {
      timestamp: debugTimestamp,
      eventType,
      consultationId: event.id,
      userId: event.patient_id,
      eventKey,
      notificationId: notification.id,
    });
    // TEMP DEBUG - remove after diagnosing sound issue
    console.log("🔔 [SoundDebug] Notification received (consultation:updated)", {
      notificationId: notification.id,
      consultationId: event.id,
    });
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
  console.debug("[EchoDebug][Consultation] attach-listener", {
    timestamp: new Date().toISOString(),
    eventType: "ConsultationRequestedBroadcast",
    channelName: params.channelName,
  });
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

  console.debug("[EchoDebug][Consultation] attach-listener", {
    timestamp: new Date().toISOString(),
    eventType: "ConsultationUpdatedBroadcast",
    channelName: params.channelName,
  });
  params.channel.listen("ConsultationUpdatedBroadcast", (event) => {
    handleConsultationEvent(event as ConsultationEvent, "updated", baseParams);
  });

  console.debug("[EchoDebug][Consultation] attach-listener", {
    timestamp: new Date().toISOString(),
    eventType: "ConsultationMessageBroadcast",
    channelName: params.channelName,
  });
  params.channel.listen("ConsultationMessageBroadcast", (event) => {
    const notification = createConsultationMessageNotification(
      event as ConsultationMessageEvent,
    );
    const messageEvent = event as ConsultationMessageEvent;
    console.debug("[EchoDebug][Consultation] addNotification", {
      timestamp: new Date().toISOString(),
      eventType: "message",
      consultationId: messageEvent.consultation_id,
      userId: messageEvent.sender_id,
      notificationId: notification.id,
    });
    // TEMP DEBUG - remove after diagnosing sound issue
    console.log("🔔 [SoundDebug] Notification received (consultation:message)", {
      notificationId: notification.id,
      consultationId: messageEvent.consultation_id,
    });
    params.addNotification(notification);
  });

  params.channel.subscribed(() => {
    console.log("✅ تم الاشتراك بنجاح في القناة:", params.channelName);
    params.setSubscribed(true);
  });

  params.channel.error(() => {
    params.setSubscribed(false);
  });
};
