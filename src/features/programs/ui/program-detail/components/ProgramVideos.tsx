"use client";

import { useMemo, useRef, useState } from "react";
import { CheckCircle2, Clock, Lock, PlayCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ProgramVideo } from "@/features/programs/types/program";
import { Link } from "@/i18n/navigation";
import {
  formatSeconds,
  getResumePosition,
  getVideoDurationSeconds,
  isProgressCompleted,
} from "@/features/programs/utils/progress";
import { SignedVideoPlayer } from "@/features/programs/ui/shared/SignedVideoPlayer";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface ProgramVideosProps {
  programId: number;
  videos: ProgramVideo[];
  coverImage?: string | null;
  /** Kept for the old ?video= links: opens that free video's preview for visitors. */
  initialVideoId?: number;
  isEnrolled?: boolean;
  progressPercent?: number | null;
  lastVideoId?: number | null;
}

/**
 * The program page's curriculum. Watching happens on the learning page (/learn/{id}):
 * enrolled patients jump there from any lesson; visitors can preview free videos inline.
 */
export function ProgramVideos({
  programId,
  videos,
  coverImage,
  initialVideoId,
  isEnrolled = false,
  progressPercent,
  lastVideoId,
}: ProgramVideosProps) {
  const t = useTranslations("programs.detail");
  const playerRef = useRef<HTMLDivElement>(null);
  const [previewId, setPreviewId] = useState<number | null>(() =>
    !isEnrolled && videos.some((v) => v.id === initialVideoId && !v.is_locked) ? (initialVideoId as number) : null,
  );
  const [playRequest, setPlayRequest] = useState(0);
  const preview = useMemo(() => videos.find((v) => v.id === previewId) ?? null, [previewId, videos]);

  if (!videos.length) return null;

  const learnHref = (videoId?: number | null) =>
    videoId ? (`/learn/${programId}?video=${videoId}` as const) : (`/learn/${programId}` as const);
  const totalSeconds = videos.reduce((sum, v) => sum + (getVideoDurationSeconds(v) ?? 0), 0);
  const completedCount = videos.filter((v) => isProgressCompleted(v.progress)).length;
  const percent = Math.round(progressPercent ?? (videos.length ? (completedCount / videos.length) * 100 : 0));

  const openPreview = (video: ProgramVideo) => {
    setPreviewId(video.id);
    setPlayRequest((n) => n + 1);
    requestAnimationFrame(() => playerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
  };

  return (
    <section
      id="program-videos"
      className="scroll-mt-24 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="mb-5 space-y-1">
        <h2 className="text-xl font-bold text-gray-900">{t("content")}</h2>
        <p className="text-sm text-muted-foreground">
          {t("videosCount", { count: videos.length })}
          {totalSeconds > 0 && <> · <span dir="ltr">{formatSeconds(totalSeconds)}</span></>}
        </p>
      </div>

      {isEnrolled && (
        <div className="mb-5 space-y-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-gray-900">{t("progressTitle")}</p>
              <p className="text-xs text-muted-foreground">
                {t("progressCompleted", { done: completedCount, total: videos.length })}
              </p>
            </div>
            <span className="text-lg font-bold text-primary">{percent}%</span>
          </div>
          <Progress value={percent} aria-label={t("progressTitle")} />
          <Button asChild>
            <Link href={learnHref(lastVideoId)}>
              <PlayCircle />
              {t("continueWatching")}
            </Link>
          </Button>
        </div>
      )}

      {/* Visitors: free videos preview right here. */}
      {!isEnrolled && preview && (
        <div ref={playerRef} className="mb-5 space-y-2">
          <div className="aspect-video overflow-hidden rounded-xl bg-black">
            <SignedVideoPlayer
              key={preview.id}
              programId={programId}
              videoId={preview.id}
              poster={coverImage}
              className="h-full w-full"
              playRequest={playRequest}
            />
          </div>
          <h3 dir="auto" className="font-bold text-gray-900">{preview.title}</h3>
        </div>
      )}

      <ol className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-100">
        {videos.map((video, index) => {
          const locked = video.is_locked;
          const progress = isEnrolled ? video.progress : null;
          const done = isProgressCompleted(progress);
          const resumeAt = getResumePosition(progress);
          const duration = getVideoDurationSeconds(video);
          const isPreviewing = preview?.id === video.id;

          const body = (
            <>
              <span
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                  done ? "bg-primary text-white" : locked ? "bg-gray-100 text-gray-400" : "bg-primary/10 text-primary",
                )}
              >
                {locked ? (
                  <Lock className="h-4 w-4" />
                ) : done ? (
                  <CheckCircle2 className="h-4 w-4" aria-label={t("videoCompleted")} />
                ) : (
                  <PlayCircle className="h-4 w-4" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span dir="auto" className="block text-sm font-semibold text-gray-900">
                  {index + 1}. {video.title}
                  {(video.is_program_intro || video.is_free === true) && (
                    <span className="ms-2 inline-block whitespace-nowrap rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-secondary">
                      {video.is_program_intro ? t("introVideo") : t("freeVideo")}
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  {done
                    ? t("videoCompleted")
                    : resumeAt > 0
                      ? `${t("stoppedAt")} ${formatSeconds(resumeAt)}`
                      : locked
                        ? t("lockedHint")
                        : null}
                </span>
              </span>
              {duration ? (
                <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  <span dir="ltr">{formatSeconds(duration)}</span>
                </span>
              ) : null}
            </>
          );

          const rowClass = cn(
            "flex w-full items-center gap-3 px-4 py-3 text-start transition-colors",
            isPreviewing && "bg-primary/5",
          );

          return (
            <li key={video.id}>
              {isEnrolled ? (
                <Link href={learnHref(video.id)} className={cn(rowClass, "hover:bg-gray-50")}>
                  {body}
                </Link>
              ) : locked ? (
                <div className={rowClass}>{body}</div>
              ) : (
                <button type="button" onClick={() => openPreview(video)} className={cn(rowClass, "hover:bg-gray-50")}>
                  {body}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
