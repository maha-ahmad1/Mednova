import axios, { type AxiosInstance } from "axios";
import { logger } from "@/utils/logger";

const progressPath = (programId: number, videoId: number) =>
  `/api/programs/${programId}/videos/${videoId}/progress`;

// The progress endpoint can answer 404 (not built yet on some environments). Once it does for a
// video, stop sending for that video until the page is reloaded: no retries, no request spam.
// The learn page keeps working from local progress.
const unsupportedVideos = new Set<string>();
const progressKey = (programId: number, videoId: number) => `${programId}:${videoId}`;

export const isVideoProgressUnsupported = (programId: number, videoId: number): boolean =>
  unsupportedVideos.has(progressKey(programId, videoId));

const markVideoProgressUnsupported = (programId: number, videoId: number): void => {
  const key = progressKey(programId, videoId);
  if (unsupportedVideos.has(key)) return;
  unsupportedVideos.add(key);
  logger.warn("Video progress endpoint returned 404, saving is paused for this video", key);
};

// Regular periodic save (every ~15s while playing, and on pause/end).
export const updateVideoProgress = async (
  axiosInstance: AxiosInstance,
  programId: number,
  videoId: number,
  positionSeconds: number,
): Promise<void> => {
  if (isVideoProgressUnsupported(programId, videoId)) return;

  try {
    await axiosInstance.put(progressPath(programId, videoId), {
      position_seconds: positionSeconds,
    });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      markVideoProgressUnsupported(programId, videoId);
      return;
    }
    throw error;
  }
};

interface KeepaliveProgressArgs {
  programId: number;
  videoId: number;
  positionSeconds: number;
  token?: string;
  locale: string;
}

// Last save when the page is being left (tab closed, reload, SPA navigation, video switch).
// `keepalive` lets the request outlive the page; axios can't set it. sendBeacon isn't usable
// because it can't send PUT or an Authorization header.
export const sendVideoProgressKeepalive = ({
  programId,
  videoId,
  positionSeconds,
  token,
  locale,
}: KeepaliveProgressArgs): void => {
  const baseURL = process.env.NEXT_PUBLIC_API_URL;
  if (!baseURL || !token) return;
  if (isVideoProgressUnsupported(programId, videoId)) return;

  fetch(`${baseURL}${progressPath(programId, videoId)}`, {
    method: "PUT",
    keepalive: true,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "Accept-Language": locale,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ position_seconds: positionSeconds }),
  })
    .then((response) => {
      if (response.status === 404) markVideoProgressUnsupported(programId, videoId);
    })
    .catch(() => {
      // Best effort: the page is going away, nothing left to report to.
    });
};
