import type { ProgramDetail } from "../types/program";

/**
 * Total running time of a program in whole minutes. Prefers the backend's seconds total,
 * falls back to its minutes total, then to the sum of the videos.
 */
export const getProgramTotalMinutes = (program: ProgramDetail): number => {
  const seconds = (program as ProgramDetail & { total_duration_seconds?: number | null })
    .total_duration_seconds;
  if (seconds) return Math.round(seconds / 60);
  if (program.total_duration_minutes) return Math.round(program.total_duration_minutes);
  const fromVideos = program.videos.reduce(
    (sum, video) => sum + (video.duration_seconds ?? (video.duration_minute ?? 0) * 60),
    0,
  );
  return Math.round(fromVideos / 60);
};

/** Splits minutes into hours + minutes for the "{h} h {m} min" style labels. */
export const splitMinutes = (totalMinutes: number) => ({
  h: Math.floor(totalMinutes / 60),
  m: totalMinutes % 60,
});
