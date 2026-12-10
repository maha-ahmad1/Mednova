import type { AxiosInstance } from "axios";
import type {
  ReviewQueue,
  ReviewQueuePages,
  ReviewQueuePagination,
  ReviewQueueProgram,
  ReviewQueueVideo,
} from "../types/review";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  status: string;
}

interface PaginatedItems<T> {
  items?: T[];
  pagination?: Partial<ReviewQueuePagination>;
}

// Raw payload: two separate paginated lists, each wrapped in `{ items, pagination }`.
// Item fields are read loosely (title_ar / title, creator / creator_name, ...) since the
// backend names differ from the UI-facing ReviewQueue* types.
type RawItem = Record<string, unknown>;

interface RawReviewQueue {
  pending_programs?: PaginatedItems<RawItem>;
  pending_videos?: PaginatedItems<RawItem>;
}

const str = (value: unknown, fallback = ""): string =>
  typeof value === "string" || typeof value === "number" ? String(value) : fallback;

const num = (value: unknown, fallback = 0): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

// Optional fields the backend doesn't send yet: null when missing, never a guess.
const optStr = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value : null);
const optNum = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const nameOf = (value: unknown): string => {
  if (value && typeof value === "object") {
    const obj = value as RawItem;
    return str(obj.name ?? obj.full_name);
  }
  return str(value);
};

const mapProgram = (item: RawItem): ReviewQueueProgram => ({
  id: num(item.id),
  title: str(item.title_ar ?? item.title ?? item.title_en),
  creator_name: str(item.creator_name) || nameOf(item.creator ?? item.consultant),
  price: str(item.price),
  videos_count: num(item.videos_count ?? item.videos_total),
  submitted_at: str(item.submitted_at),
  submission_number: num(item.submission_number, 1),
  currency: optStr(item.currency),
  cover_image: optStr(item.cover_image),
  total_duration_minutes: optNum(item.total_duration_minutes),
});

const mapVideo = (item: RawItem): ReviewQueueVideo => ({
  id: num(item.id),
  program_id: num(item.program_id),
  program_title: str(item.program_title ?? item.program_title_ar) || nameOf(item.program),
  title: str(item.title_ar ?? item.title ?? item.title_en),
  created_at: str(item.created_at ?? item.submitted_at),
  creator_name: optStr(item.creator_name),
  duration_minutes: optNum(item.duration_minutes ?? item.duration_minute),
});

const mapPagination = (
  pagination: Partial<ReviewQueuePagination> | undefined,
  itemsCount: number,
): ReviewQueuePagination => ({
  current_page: num(pagination?.current_page, 1),
  last_page: Math.max(1, num(pagination?.last_page, 1)),
  per_page: num(pagination?.per_page, itemsCount),
  total: num(pagination?.total, itemsCount),
});

// Each list pages on its own: `programs_page` and `videos_page` (default 15 per page).
// Confirmed on staging: plain `page` is ignored by this endpoint.
export const getReviewQueue = async (
  axiosInstance: AxiosInstance,
  { programsPage, videosPage }: ReviewQueuePages,
): Promise<ReviewQueue> => {
  const response = await axiosInstance.get<ApiResponse<RawReviewQueue>>(
    "/api/control-panel/programs/review-queue",
    { params: { programs_page: programsPage, videos_page: videosPage } },
  );

  const raw = response.data.data;
  const programs = (raw?.pending_programs?.items ?? []).map(mapProgram);
  const videos = (raw?.pending_videos?.items ?? []).map(mapVideo);

  return {
    programs,
    videos,
    programsPagination: mapPagination(raw?.pending_programs?.pagination, programs.length),
    videosPagination: mapPagination(raw?.pending_videos?.pagination, videos.length),
  };
};
