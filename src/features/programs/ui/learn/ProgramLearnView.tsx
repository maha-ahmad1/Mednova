"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Check, CheckCircle2, ChevronLeft, ChevronRight, Clock, Play, PlayCircle, Star } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { ErrorState } from "@/shared/ui/components/states/ErrorState";
import { classifyApiError } from "@/lib/classifyApiError";
import { useProgramDetailQuery } from "@/features/programs/hooks/useProgramDetailQuery";
import { useVideoProgressTracker } from "@/features/programs/hooks/useVideoProgressTracker";
import { SignedVideoPlayer } from "@/features/programs/ui/shared/SignedVideoPlayer";
import { Logo } from "@/shared/ui/components/Logo";
import { UserMenu } from "@/shared/ui/components/Navbar/UserMenu";
import {
  formatSeconds,
  getResumePosition,
  getVideoDurationSeconds,
  isProgressCompleted,
} from "@/features/programs/utils/progress";
import { getProgramTotalMinutes, splitMinutes } from "@/features/programs/utils/programDuration";
import type { ProgramVideo, ProgramVideoProgress } from "@/features/programs/types/program";

interface ProgramLearnViewProps {
  programId: number;
}

/**
 * The learning page (Udemy/Coursera "learn" view), built from the Figma "03 · Learn" frame:
 * one dark focus header (brand, program, progress), a dark player stage sized so the lesson
 * bar always fits on screen, the lesson bar + tabs under it, and the lesson list beside it on
 * desktop (under it on phones).
 * Only for enrolled patients — anyone else is sent back to the program page.
 */
export function ProgramLearnView({ programId }: ProgramLearnViewProps) {
  const t = useTranslations("programs.learn");
  const tDetail = useTranslations("programs.detail");
  const dir = useLocale() === "ar" ? "rtl" : "ltr";
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { data, isPending, error, refetch } = useProgramDetailQuery(programId);

  const program = data?.data;
  const isEnrolled = program?.is_enrolled === true;
  const videos: ProgramVideo[] = useMemo(
    () =>
      (program?.videos ?? []).filter(
        (video) => video.review_status !== "pending" && video.review_status !== "rejected",
      ),
    [program],
  );

  // Not enrolled (or no access any more): the program page is where they can subscribe.
  useEffect(() => {
    if (program && !isEnrolled) router.replace(`/programs/${programId}`);
  }, [program, isEnrolled, programId, router]);

  // Refresh the program page and "My programs" with the new progress when leaving.
  useEffect(
    () => () => {
      queryClient.invalidateQueries({ queryKey: ["program", programId] });
      queryClient.invalidateQueries({ queryKey: ["my-courses"] });
    },
    [queryClient, programId],
  );

  const [localProgress, setLocalProgress] = useState<Record<number, ProgramVideoProgress>>({});
  const progressOf = useCallback(
    (video: ProgramVideo): ProgramVideoProgress | null => {
      const local = localProgress[video.id];
      if (!local) return video.progress ?? null;
      const completed = isProgressCompleted(local) || isProgressCompleted(video.progress);
      return { position_seconds: local.position_seconds, ...(completed ? { is_completed: true } : {}) };
    },
    [localProgress],
  );
  const handleLocalProgress = useCallback((videoId: number, progress: ProgramVideoProgress) => {
    setLocalProgress((prev) => {
      const current = prev[videoId];
      if (
        current?.position_seconds === progress.position_seconds &&
        isProgressCompleted(current) === isProgressCompleted(progress)
      ) {
        return prev;
      }
      return { ...prev, [videoId]: progress };
    });
  }, []);

  // Which lesson: ?video= → last watched → first not completed → first.
  const requestedId = Number(searchParams.get("video")) || null;
  const [chosenId, setChosenId] = useState<number | null>(null);
  const currentId = useMemo(() => {
    const exists = (id?: number | null) => !!id && videos.some((video) => video.id === id);
    if (exists(chosenId)) return chosenId as number;
    if (exists(requestedId)) return requestedId as number;
    if (exists(program?.last_video_id)) return program?.last_video_id as number;
    return (videos.find((video) => !isProgressCompleted(video.progress)) ?? videos[0])?.id ?? null;
  }, [chosenId, requestedId, program?.last_video_id, videos]);

  const currentIndex = videos.findIndex((video) => video.id === currentId);
  const current = currentIndex >= 0 ? videos[currentIndex] : null;
  const previous = currentIndex > 0 ? videos[currentIndex - 1] : null;
  const next = currentIndex >= 0 && currentIndex < videos.length - 1 ? videos[currentIndex + 1] : null;

  const mainRef = useRef<HTMLElement>(null);
  const [endedId, setEndedId] = useState<number | null>(null);
  const [playRequest, setPlayRequest] = useState(0);

  const tracker = useVideoProgressTracker({
    programId,
    videoId: current?.id ?? null,
    enabled: isEnrolled && !!current && !current.is_locked,
    onLocalProgress: handleLocalProgress,
  });
  const progressHandlers = useMemo(
    () => ({
      ...tracker,
      onEnded: (time: number) => {
        tracker.onEnded(time);
        setEndedId(current?.id ?? null);
      },
    }),
    [tracker, current?.id],
  );

  const goTo = (video: ProgramVideo, autoplay = true) => {
    setChosenId(video.id);
    setEndedId(null);
    if (autoplay) setPlayRequest((n) => n + 1);
    // Keep the lesson in the URL so a refresh or a shared link reopens it.
    router.replace(`/learn/${programId}?video=${video.id}`, { scroll: false });
    // Desktop scrolls inside the player column; phones scroll the page.
    mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const completedCount = videos.filter((video) => isProgressCompleted(progressOf(video))).length;
  const percent = videos.length ? Math.round((completedCount / videos.length) * 100) : 0;

  if (isPending || (program && !isEnrolled)) return <LearnSkeleton />;

  if (error || !program) {
    const { title, message } = error ? classifyApiError(error) : { title: undefined, message: undefined };
    return (
      <div className="mx-auto w-full max-w-3xl p-4 pt-10">
        <ErrorState title={title} description={message} onRetry={() => refetch()} />
      </div>
    );
  }

  const currentProgress = current ? progressOf(current) : null;
  const resumeAt = getResumePosition(currentProgress);
  const { h, m } = splitMinutes(getProgramTotalMinutes(program));
  const totalDuration = h > 0 ? tDetail("durationHM", { h, m }) : tDetail("durationM", { m });

  return (
    <div className="flex min-h-dvh flex-col bg-white lg:h-dvh">
      {/* One focus header: brand, program and progress (Figma 03). No site navigation here. */}
      <header className="shrink-0 bg-secondary text-white">
        <div className="flex h-14 items-center gap-3 px-4 lg:px-6">
          <Link
            href={`/programs/${programId}`}
            aria-label={t("backToProgram")}
            title={t("backToProgram")}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/85 hover:bg-white/10 hover:text-white"
          >
            <ArrowRight className="h-5 w-5 ltr:rotate-180" />
          </Link>
          {/* Official logo, shown in white (brightness-0 invert) so it reads on the dark header. */}
          <Logo width={52} height={52} className="hidden shrink-0 brightness-0 invert sm:block" />
          <span aria-hidden className="hidden h-5 w-px bg-white/25 sm:block" />
          <h1 dir="auto" className="min-w-0 flex-1 truncate text-sm font-semibold sm:text-base">
            {program.title}
          </h1>
          <div className="flex shrink-0 items-center gap-3 text-xs sm:text-sm">
            <span className="hidden text-white/85 sm:inline">
              {t("yourProgress", { done: completedCount, total: videos.length })}
            </span>
            <div
              role="progressbar"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t("progressLabel", { percent })}
              className="hidden h-1.5 w-28 overflow-hidden rounded-full bg-white/20 md:block"
            >
              <div className="h-full rounded-full bg-white transition-[width]" style={{ width: `${percent}%` }} />
            </div>
            <span className="font-bold">{percent}%</span>
          </div>
          {/* Account menu (profile, wallet, sign out) so the patient isn't stuck on this page. */}
          <span aria-hidden className="hidden h-5 w-px bg-white/25 sm:block" />
          <UserMenu />
        </div>
      </header>

      <div className="grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_380px] lg:grid-rows-[minmax(0,1fr)]">
        <main ref={mainRef} className="scrollbar-thin min-w-0 lg:min-h-0 lg:overflow-y-auto">
          {/* Player stage: dark, whole video visible. On desktop its height leaves room for the header
              (3.5rem), the lesson bar (5.5rem) and the tab strip (3rem), so the tabs show without scrolling. */}
          <div className="flex items-center justify-center bg-gray-950 lg:h-[calc(100dvh-12rem)]">
            <div className="relative aspect-video w-full lg:h-full lg:w-auto lg:max-w-full">
              {current ? (
                <SignedVideoPlayer
                  key={current.id}
                  programId={programId}
                  videoId={current.id}
                  poster={program.cover_image}
                  posterFit="contain"
                  resumeLabel={resumeAt > 0 ? t("resumesFrom", { time: formatSeconds(resumeAt) }) : undefined}
                  className="h-full w-full bg-gray-950 object-contain"
                  startAtSeconds={resumeAt}
                  playRequest={playRequest}
                  progress={progressHandlers}
                />
              ) : null}

              {/* Lesson finished: offer the next one right on the player. */}
              {current && endedId === current.id && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/75 p-4 text-center text-white">
                  {next ? (
                    <>
                      <p className="text-sm text-white/80">{t("upNext")}</p>
                      <p dir="auto" className="max-w-md text-lg font-bold">{next.title}</p>
                      <div className="flex gap-2">
                        <Button onClick={() => goTo(next)}>
                          <PlayCircle />
                          {t("playNext")}
                        </Button>
                        <Button
                          variant="outline"
                          className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
                          onClick={() => setEndedId(null)}
                        >
                          {t("stayHere")}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-10 w-10 text-primary" />
                      <p className="text-lg font-bold">{t("allDone")}</p>
                      <Button asChild>
                        <Link href={`/programs/${programId}#program-reviews`}>
                          <Star />
                          {t("rateProgram")}
                        </Link>
                      </Button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {current && (
            // Full width, so the title and the buttons line up with the player's edges (Coursera).
            <div className="px-4 lg:px-8">
              <div className="flex flex-wrap items-center justify-between gap-3 py-4 lg:h-[5.5rem] lg:flex-nowrap lg:py-0">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">
                    {t("lessonOf", { n: currentIndex + 1, total: videos.length })}
                  </p>
                  <h2 dir="auto" className="truncate text-xl font-bold text-gray-900">
                    {current.title}
                  </h2>
                </div>
                <div className="flex w-full shrink-0 gap-2 sm:w-auto">
                  <Button
                    variant="outline"
                    className="flex-1 sm:flex-none"
                    disabled={!previous}
                    onClick={() => previous && goTo(previous)}
                  >
                    <ChevronRight className="ltr:rotate-180" />
                    {t("previous")}
                  </Button>
                  <Button className="flex-1 sm:flex-none" disabled={!next} onClick={() => next && goTo(next)}>
                    {t("next")}
                    <ChevronLeft className="ltr:rotate-180" />
                  </Button>
                </div>
              </div>

              <Tabs dir={dir} defaultValue="about" className="gap-0 pb-8">
                <TabsList className="h-auto w-full justify-start gap-6 rounded-none border-b border-gray-200 bg-transparent p-0">
                  {(["about", "rate"] as const).map((tab) => (
                    <TabsTrigger
                      key={tab}
                      value={tab}
                      className="h-auto flex-none rounded-none border-0 border-b-2 border-transparent px-0 pb-3 pt-1 text-sm text-gray-500 shadow-none hover:text-gray-800 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none"
                    >
                      {tab === "about" ? t("tabAbout") : t("rateProgram")}
                    </TabsTrigger>
                  ))}
                </TabsList>
                <TabsContent value="about" className="max-w-3xl pt-5">
                  {current.description ? (
                    <p dir="auto" className="whitespace-pre-wrap leading-relaxed text-gray-700">
                      {current.description}
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground">{t("noDescription")}</p>
                  )}
                </TabsContent>
                <TabsContent value="rate" className="max-w-3xl space-y-3 pt-5">
                  <p className="text-sm text-gray-700">{t("rateHint")}</p>
                  <Button asChild variant="outline">
                    <Link href={`/programs/${programId}#program-reviews`}>
                      <Star />
                      {t("rateProgram")}
                    </Link>
                  </Button>
                </TabsContent>
              </Tabs>
            </div>
          )}
        </main>

        {/* Lessons (left in RTL on desktop, under the player on phones) */}
        <aside className="scrollbar-thin border-t border-gray-200 bg-white lg:min-h-0 lg:overflow-y-auto lg:border-t-0 lg:border-s">
          <div className="border-b border-gray-100 px-4 py-4 sm:px-6">
            <h2 className="font-bold text-gray-900">{t("content")}</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("completedCount", { done: completedCount, total: videos.length })} · {totalDuration}
            </p>
          </div>
          <ol>
            {videos.map((video, index) => {
              const progress = progressOf(video);
              const done = isProgressCompleted(progress);
              const isCurrent = video.id === current?.id;
              const duration = getVideoDurationSeconds(video);
              const stoppedAt = getResumePosition(progress);
              return (
                <li key={video.id}>
                  <button
                    type="button"
                    onClick={() => goTo(video)}
                    aria-current={isCurrent ? "true" : undefined}
                    className={cn(
                      "flex w-full items-center gap-3 border-s-[3px] px-4 py-3 text-start transition-colors sm:px-6",
                      isCurrent ? "border-primary bg-primary/5" : "border-transparent hover:bg-gray-50",
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span
                        dir="auto"
                        className={cn("block text-sm", isCurrent ? "font-bold text-gray-900" : "font-medium text-gray-800")}
                      >
                        {index + 1}. {video.title}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                        {duration ? (
                          <>
                            <Clock className="h-3 w-3" />
                            <span dir="ltr">{formatSeconds(duration)}</span>
                          </>
                        ) : null}
                        {isCurrent ? ` · ${t("watching")}` : done ? ` · ${t("completed")}` : stoppedAt > 0 ? ` · ${t("stoppedAt", { time: formatSeconds(stoppedAt) })}` : ""}
                      </span>
                    </span>
                    {/* State icon at the end (Figma): done = filled check, current/other = play. */}
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
                        done
                          ? "bg-primary text-white"
                          : isCurrent
                            ? "bg-primary/15 text-primary"
                            : "bg-gray-100 text-gray-500",
                      )}
                    >
                      {done ? (
                        <Check className="h-4 w-4" aria-label={t("completed")} />
                      ) : (
                        <Play className="h-3.5 w-3.5 fill-current" aria-hidden />
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </aside>
      </div>
    </div>
  );
}

function LearnSkeleton() {
  return (
    <div className="flex min-h-dvh animate-pulse flex-col bg-white lg:h-dvh">
      <div className="h-14 shrink-0 bg-secondary" />
      <div className="grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div>
          <div className="aspect-video w-full bg-gray-900 lg:aspect-auto lg:h-[calc(100dvh-12rem)]" />
          <div className="space-y-2 px-4 py-5 lg:px-8">
            <div className="h-3 w-20 rounded bg-gray-200" />
            <div className="h-5 w-1/2 rounded bg-gray-200" />
          </div>
        </div>
        <div className="space-y-3 p-6 lg:border-s lg:border-gray-200">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-12 rounded bg-gray-100" />
          ))}
        </div>
      </div>
    </div>
  );
}
