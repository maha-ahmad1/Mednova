"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useAxiosInstance } from "@/lib/axios/axiosInstance";
import { getReviewQueue } from "../api/getReviewQueue.api";
import type { ReviewQueuePages } from "../types/review";

export function useReviewQueue(pages: ReviewQueuePages) {
  const axiosInstance = useAxiosInstance();

  return useQuery({
    // Starts with "review-queue", so the approve/reject hooks' invalidation still matches.
    queryKey: ["review-queue", pages.programsPage, pages.videosPage],
    queryFn: () => getReviewQueue(axiosInstance, pages),
    // Keep the current rows on screen while the next page loads.
    placeholderData: keepPreviousData,
  });
}
