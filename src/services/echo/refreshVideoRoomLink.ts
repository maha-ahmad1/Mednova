import type { QueryClient } from "@tanstack/react-query";
import { logger } from "@/utils/logger";

// The backend often accepts a video consultation without a video_room_link and no later event
// carries it. Refetch a bounded number of times, counted from the event, until a link shows up.
const RETRY_DELAYS_MS = [5_000, 15_000, 40_000];

const LIST_KEY = ["consultations"] as const;

// Detail key is ["consultation", "details", id, type] and `id` is the route string.
export const isDetailKeyOf = (key: readonly unknown[], id: number) =>
  key[0] === "consultation" && key[1] === "details" && String(key[2]) === String(id);

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" ? (value as Record<string, unknown>) : null;

const hasLinkValue = (value: unknown) => typeof value === "string" && value.length > 0;

const cachedLinkExists = (queryClient: QueryClient, id: number): boolean => {
  for (const [, data] of queryClient.getQueriesData({ queryKey: LIST_KEY })) {
    const root = asRecord(data);
    const items = Array.isArray(data) ? data : Array.isArray(root?.data) ? root.data : [];
    for (const item of items) {
      const record = asRecord(item);
      if (record && Number(record.id) === id && hasLinkValue(record.video_room_link)) return true;
    }
  }

  for (const [, data] of queryClient.getQueriesData({
    predicate: (query) => isDetailKeyOf(query.queryKey, id),
  })) {
    const inner = asRecord(asRecord(data)?.data);
    if (hasLinkValue(inner?.video_room_link)) return true;
  }

  return false;
};

interface Params {
  queryClient: QueryClient;
  hasLinkInStore: (consultationId: number) => boolean;
}

export const createVideoLinkRefresher = ({ queryClient, hasLinkInStore }: Params) => {
  const timers = new Map<number, number[]>();

  const hasLink = (id: number) => hasLinkInStore(id) || cachedLinkExists(queryClient, id);

  const invalidate = (id: number) => {
    queryClient.invalidateQueries({ queryKey: LIST_KEY });
    queryClient.invalidateQueries({ predicate: (query) => isDetailKeyOf(query.queryKey, id) });
  };

  const stop = (id: number) => {
    timers.get(id)?.forEach((timer) => window.clearTimeout(timer));
    timers.delete(id);
  };

  const start = (id: number) => {
    stop(id);
    logger.debug("Waiting for the video room link", id);
    invalidate(id);

    const ids = RETRY_DELAYS_MS.map((delay) =>
      window.setTimeout(() => {
        if (hasLink(id)) {
          stop(id);
          return;
        }
        invalidate(id);
      }, delay),
    );
    timers.set(id, ids);
  };

  const cancelAll = () => {
    Array.from(timers.keys()).forEach(stop);
  };

  return { start, stop, cancelAll };
};
