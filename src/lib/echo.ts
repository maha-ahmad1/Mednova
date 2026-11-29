import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { logger } from "@/utils/logger";
import { describeError } from "@/utils/logUtils";


/* eslint-disable @typescript-eslint/no-explicit-any */
let echoInstance: any = null;
let chatEchoInstance: any = null;

// Latest token per connection; read lazily by Pusher on each channel auth request.
const currentTokens: Record<"notifications" | "chat", string> = {
  notifications: "",
  chat: "",
};

// NEXT_PUBLIC_API_URL has no "/api" suffix (staging locally, production when deployed).
const getBroadcastingAuthEndpoint = () =>
  `${(process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "")}/api/broadcasting/auth`;



export function getEcho(token: string) {
  currentTokens.notifications = token;
  if (echoInstance) {
    return echoInstance;
  }

  return createEchoInstance(token, "notifications");
}

export function getChatEcho(token: string) {
  currentTokens.chat = token;
  if (chatEchoInstance) {
    return chatEchoInstance;
  }

  return createEchoInstance(token, "chat");
}

function createEchoInstance(token: string, type: "notifications" | "chat") {
  if (typeof window === "undefined") {
    return null as any;
  }



  (window as any).Pusher = Pusher;

  // 🔥 إصدار مبسط بدون أنواع معقدة
  const pusherClient = new Pusher("8e0c74bbc25e86b98813", {
    cluster: "eu",
    forceTLS: true,
    channelAuthorization: {
      endpoint: getBroadcastingAuthEndpoint(),
      transport: "ajax",
      headersProvider: () => ({
        Authorization: `Bearer ${currentTokens[type]}`,
        Accept: "application/json",
      }),
    },
  });

  const instance = new Echo({
    broadcaster: "pusher",
    client: pusherClient,
  });

  if (type === "notifications") {
    echoInstance = instance;
  } else {
    chatEchoInstance = instance;
  }

  return instance;
}


export function cleanupChatEcho() {
  if (chatEchoInstance) {
    try {
      chatEchoInstance.disconnect();
      chatEchoInstance = null;
      currentTokens.chat = "";
    } catch (error) {
      logger.error("Chat Echo cleanup failed", describeError(error));
    }
  }
}

export function cleanupAllEcho() {
  cleanupChatEcho();
  
  if (echoInstance) {
    try {
      echoInstance.disconnect();
      echoInstance = null;
      currentTokens.notifications = "";
    } catch (error) {
      logger.error("Echo cleanup failed", describeError(error));
    }
  }
}