import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import { logger } from "@/utils/logger";

interface EchoLike {
  private: (name: string) => ChannelLike;
  leave: (name: string) => void;
}

interface ChannelLike {
  listen: (event: string, callback: (payload: unknown) => void) => unknown;
  error: (callback: (error: unknown) => void) => unknown;
}

// Channel of the user whose messages were read (the current user). Kept in one place: if the
// backend decides it should be public, only openMessagesReadChannel changes.
export const getMessagesReadChannelName = (userId: string | number) => `messages.read.${userId}`;

const openMessagesReadChannel = (echo: EchoLike, userId: string | number): ChannelLike =>
  echo.private(getMessagesReadChannelName(userId));

const idOf = (value: unknown): number | null => {
  const raw =
    value && typeof value === "object" ? (value as { id?: unknown }).id : value;
  const id = Number(raw);
  return Number.isFinite(id) ? id : null;
};

type MessagePage = { data: Array<Record<string, unknown>> };

// Marks the current user's messages to `receiverId` as read. Returns the same object when
// nothing changes, and null when the cache does not look like InfiniteData<{ data: Message[] }>.
const markMessagesRead = (
  old: unknown,
  userId: number,
  receiverId: number,
  readAt: string,
): unknown | null => {
  const cache = old as InfiniteData<MessagePage> | undefined;
  if (!cache || !Array.isArray(cache.pages)) return null;

  let changed = false;
  const pages = cache.pages.map((page) => {
    if (!page || !Array.isArray(page.data)) throw new Error("unexpected page shape");

    let pageChanged = false;
    const data = page.data.map((message) => {
      if (
        message &&
        !message.is_read &&
        idOf(message.sender_id) === userId &&
        idOf(message.receiver_id) === receiverId
      ) {
        changed = true;
        pageChanged = true;
        return { ...message, is_read: true, read_at: readAt };
      }
      return message;
    });
    return pageChanged ? { ...page, data } : page;
  });

  return changed ? { ...cache, pages } : cache;
};

/**
 * "receiver_id has read your messages" arrives on the current user's messages.read channel.
 * Never throws: a cache with an unexpected shape is invalidated instead.
 * Returns a cleanup that leaves the channel.
 */
export function subscribeMessageReadEvents({
  echo,
  userId,
  queryClient,
}: {
  echo: EchoLike;
  userId: string | number;
  queryClient: QueryClient;
}): () => void {
  const channel = openMessagesReadChannel(echo, userId);
  let warned = false;

  channel.listen("MessageRead", (payload: unknown) => {
    try {
      const body = (payload ?? {}) as { receiver_id?: unknown; read_at?: unknown };
      const receiverId = idOf(body.receiver_id);
      const currentUserId = idOf(userId);
      const readAt = typeof body.read_at === "string" ? body.read_at : new Date().toISOString();

      if (receiverId === null || currentUserId === null) {
        queryClient.invalidateQueries({ queryKey: ["messages"] });
        return;
      }

      let unexpectedShape = false;
      queryClient.setQueriesData({ queryKey: ["messages"] }, (old: unknown) => {
        if (old === undefined) return old;
        try {
          const next = markMessagesRead(old, currentUserId, receiverId, readAt);
          if (next === null) {
            unexpectedShape = true;
            return old;
          }
          return next;
        } catch {
          unexpectedShape = true;
          return old;
        }
      });

      if (unexpectedShape) queryClient.invalidateQueries({ queryKey: ["messages"] });
    } catch {
      queryClient.invalidateQueries({ queryKey: ["messages"] });
    }
  });

  // Channel auth can be refused (403) until the backend allows it: warn once, no retry loop.
  channel.error((error: unknown) => {
    if (warned) return;
    warned = true;
    const status = (error as { status?: number } | null)?.status;
    logger.warn("messages.read channel subscription failed", status ?? "unknown status");
  });

  return () => echo.leave(getMessagesReadChannelName(userId));
}
