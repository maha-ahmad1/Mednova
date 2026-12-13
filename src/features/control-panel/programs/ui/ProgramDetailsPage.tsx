"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Link, useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowRight, BookOpen, Check, CheckCircle2, Clock3, Play, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ConfirmationModal } from "@/features/control-panel/users/ui/components/ConfirmationModal";
import { useProgramDetails } from "../hooks/useProgramDetails";
import { useProgramReviewActions } from "../hooks/useProgramReviewActions";
import { SignedVideoPlayer } from "@/features/programs/ui/shared/SignedVideoPlayer";
import { RejectReasonDialog } from "./components/RejectReasonDialog";
import type { ControlPanelProgramVideo, VideoReviewStatus } from "../types/program";

interface ProgramDetailsPageProps {
  programId: string;
}

type PendingAction =
  | { type: "approve-program" }
  | { type: "reject-program" }
  | { type: "approve-video"; video: ControlPanelProgramVideo }
  | { type: "reject-video"; video: ControlPanelProgramVideo }
  | { type: "note-video"; video: ControlPanelProgramVideo }
  | null;

/**
 * First review of a submitted course: the backend only reviews videos one by one on approved
 * programs ("تتم مراجعة الفيديو منفردًا فقط في البرامج المعتمدة"), and the course decision covers
 * all its videos. So here the admin's per-video checks are kept on this page only: "مناسب", or a
 * note that goes into the course rejection reason. Nothing is sent until the course decision.
 */
type LocalCheck = { state: "approved" } | { state: "rejected"; note: string };

const firstReviewLabel: Record<VideoReviewStatus, string> = {
  pending: "لم تُراجع بعد",
  approved: "مناسب",
  rejected: "عليه ملاحظة",
};

const statusLabel = {
  draft: "مسودة",
  pending: "قيد المراجعة",
  approved: "موافق عليه",
  rejected: "مرفوض",
  published: "منشور",
  archived: "مؤرشف",
};

const statusClasses: Record<keyof typeof statusLabel, string> = {
  draft: "border-amber-200 bg-amber-100 text-amber-700",
  pending: "border-violet-200 bg-violet-100 text-violet-700",
  approved: "border-emerald-200 bg-emerald-100 text-emerald-700",
  rejected: "border-rose-200 bg-rose-100 text-rose-700",
  published: "border-sky-200 bg-sky-100 text-sky-700",
  archived: "border-slate-300 bg-slate-200 text-slate-700",
};

const reviewStatusLabel: Record<VideoReviewStatus, string> = {
  pending: "بانتظار المراجعة",
  approved: "مقبول",
  rejected: "مرفوض",
};

const reviewStatusClasses: Record<VideoReviewStatus, string> = {
  pending: "bg-violet-100 text-violet-700 border-violet-200",
  approved: "bg-emerald-100 text-emerald-700 border-emerald-200",
  rejected: "bg-rose-100 text-rose-700 border-rose-200",
};

const dateFormatter = new Intl.DateTimeFormat("ar", { dateStyle: "medium", numberingSystem: "latn" });
const formatDate = (iso: string | null) => {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : dateFormatter.format(date);
};

// Same bullet clean-up as the patient course page ("what you'll learn").
const toBullets = (text: string) =>
  text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-•*]|\d+\s*[-.)])\s*/, "").trim())
    .filter(Boolean);

/**
 * Admin review of one program. Laid out like the patient course page so the admin sees what
 * patients will see: player + video list on the main side, cover / facts / "what you'll learn"
 * and the decision card beside it. The course can only be approved once every video is approved
 * (medical content: nothing goes live unwatched); it can be rejected at any time.
 */
export function ProgramDetailsPage({ programId }: ProgramDetailsPageProps) {
  const numericProgramId = Number(programId);
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: program, isLoading, isError } = useProgramDetails(programId);
  const { approveProgramMutation, rejectProgramMutation, approveVideoMutation, rejectVideoMutation } =
    useProgramReviewActions(numericProgramId);

  const initialVideoId = Number(searchParams.get("video")) || null;
  const [activeVideoId, setActiveVideoId] = useState<number | null>(initialVideoId);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [localChecks, setLocalChecks] = useState<Record<number, LocalCheck>>({});
  const isFirstReview = program?.status === "pending";
  // The API reviews single videos only on approved programs (new videos added after approval).
  // Drafts / rejected / archived programs are read-only here.
  const canReviewVideos = program?.status === "approved" || program?.status === "published";

  const videos = useMemo(() => program?.videos ?? [], [program?.videos]);
  const activeIndex = Math.max(
    0,
    videos.findIndex((video) => video.id === activeVideoId),
  );
  const activeVideo = videos.length ? videos[activeIndex] : null;

  // Per-video state: local checks during a first review, the server's review otherwise.
  const stateOf = (video: ControlPanelProgramVideo): VideoReviewStatus =>
    isFirstReview ? (localChecks[video.id]?.state ?? "pending") : (video.reviewStatus ?? "pending");
  const noteOf = (video: ControlPanelProgramVideo): string | null => {
    if (!isFirstReview) return video.rejectionReason;
    const check = localChecks[video.id];
    return check?.state === "rejected" ? check.note : null;
  };
  const labelOf = (state: VideoReviewStatus) => (isFirstReview ? firstReviewLabel : reviewStatusLabel)[state];

  const reviewedCount = videos.filter((video) => stateOf(video) !== "pending").length;
  const rejectedVideos = videos.filter((video) => stateOf(video) === "rejected");
  const pendingVideosCount = videos.filter((video) => stateOf(video) === "pending").length;
  const allApproved = videos.length > 0 && videos.every((video) => stateOf(video) === "approved");
  const totalMinutes = videos.reduce((sum, video) => sum + (video.durationMinute ?? 0), 0);

  // Pre-fills the course rejection with the reasons already given for its videos.
  const suggestedRejection = rejectedVideos
    .map((video) => `• ${video.title}: ${noteOf(video) ?? ""}`.trim())
    .join("\n");

  // After deciding on a video, move on to the next one that still needs a decision.
  const goToNextPending = (decidedId: number) => {
    const from = videos.findIndex((video) => video.id === decidedId);
    const ordered = [...videos.slice(from + 1), ...videos.slice(0, from)];
    const next = ordered.find((video) => video.id !== decidedId && stateOf(video) === "pending");
    if (next) setActiveVideoId(next.id);
  };

  const closeAction = () => setPendingAction(null);

  const isReviewingProgram = approveProgramMutation.isPending || rejectProgramMutation.isPending;
  const isReviewingVideo = approveVideoMutation.isPending || rejectVideoMutation.isPending;

  // Each handler closes the dialog only on success, so a backend error (e.g. 422 "already
  // reviewed") leaves it open and the toast shows the backend message.
  const handleApproveProgram = async () => {
    if (isReviewingProgram) return;
    try {
      await approveProgramMutation.mutateAsync();
      closeAction();
      // Decision made: back to the queue for the next one (the hook shows the toast).
      router.push("/control-panel/programs/review-queue");
    } catch {
      /* handled in the hook */
    }
  };

  const handleRejectProgram = async (reason: string) => {
    if (isReviewingProgram) return;
    try {
      await rejectProgramMutation.mutateAsync(reason);
      closeAction();
      router.push("/control-panel/programs/review-queue");
    } catch {
      /* handled in the hook */
    }
  };

  const handleApproveVideo = async () => {
    if (pendingAction?.type !== "approve-video" || isReviewingVideo) return;
    try {
      await approveVideoMutation.mutateAsync(pendingAction.video.id);
      goToNextPending(pendingAction.video.id);
      closeAction();
    } catch {
      /* handled in the hook */
    }
  };

  const handleRejectVideo = async (reason: string) => {
    if (pendingAction?.type !== "reject-video" || isReviewingVideo) return;
    try {
      await rejectVideoMutation.mutateAsync({ videoId: pendingAction.video.id, reason });
      goToNextPending(pendingAction.video.id);
      closeAction();
    } catch {
      /* handled in the hook */
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6" dir="rtl">
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-8 w-72 max-w-full" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <Skeleton className="aspect-video w-full rounded-2xl" />
          <div className="space-y-4">
            <Skeleton className="aspect-video w-full rounded-2xl" />
            <Skeleton className="h-40 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !program) {
    return (
      <div className="mx-auto w-full max-w-7xl p-6" dir="rtl">
        <Card>
          <CardContent className="space-y-3 pt-6 text-center">
            <p className="font-medium text-destructive">تعذر تحميل بيانات البرنامج.</p>
            <Button asChild variant="outline">
              <Link href="/control-panel/programs">العودة إلى البرامج</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isProgramPending = program.status === "pending";
  const backHref = isProgramPending ? "/control-panel/programs/review-queue" : "/control-panel/programs";
  const submittedAt = formatDate(program.submittedAt);
  const learnItems = toBullets(program.whatYouWillLearn ?? "");
  const activeStatus: VideoReviewStatus = activeVideo ? stateOf(activeVideo) : "pending";
  const activeNote = activeVideo ? noteOf(activeVideo) : null;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6" dir="rtl">
      {/* Header: the program itself is the title, with its state and who sent it. */}
      <header className="space-y-2">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowRight className="h-4 w-4" />
          {isProgramPending ? "قائمة المراجعة" : "جميع البرامج"}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <h1 dir="auto" className="text-2xl font-bold text-gray-900">
            {program.title}
          </h1>
          <Badge variant="outline" className={cn("rounded-full", statusClasses[program.status])}>
            {statusLabel[program.status]}
          </Badge>
          {program.submissionCount > 1 && (
            <Badge variant="outline" className="rounded-full border-amber-200 bg-amber-100 text-amber-700">
              أُعيد إرساله · المرة {program.submissionCount}
            </Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          <span dir="auto" className="font-medium text-gray-700">{program.creator}</span>
          {submittedAt && <> · أُرسل للمراجعة {submittedAt}</>}
        </p>
        {!isProgramPending && !canReviewVideos && program.status !== "rejected" && (
          <p className="rounded-xl bg-gray-100 p-3 text-sm text-gray-600">
            {program.status === "draft"
              ? "هذا البرنامج مسودة ولم يُرسل للمراجعة بعد، لذلك لا توجد إجراءات مراجعة عليه."
              : "لا توجد إجراءات مراجعة على هذا البرنامج في حالته الحالية."}
          </p>
        )}
        {program.status === "rejected" && program.rejectionReason && (
          <p className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="whitespace-pre-line">سبب الرفض: {program.rejectionReason}</span>
          </p>
        )}
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Program facts (beside the player on desktop, first on phones) */}
        <aside className="space-y-4 lg:col-start-2 lg:row-start-1">
          <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            <div className="relative aspect-video w-full bg-muted">
              {program.coverImage ? (
                <Image src={program.coverImage} alt={program.title} fill className="object-cover" unoptimized />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-amber-50 text-amber-700">
                  <BookOpen className="h-8 w-8" />
                  <span className="text-xs font-medium">لا توجد صورة غلاف</span>
                </div>
              )}
            </div>
            <dl className="grid grid-cols-3 border-b border-gray-100 text-center [&>div+div]:border-s [&>div+div]:border-gray-100">
              <div className="p-3">
                <dt className="text-xs text-muted-foreground">السعر</dt>
                <dd dir="ltr" className="mt-0.5 font-semibold text-primary">
                  {program.price ?? "-"} {program.currency ?? ""}
                </dd>
              </div>
              <div className="p-3">
                <dt className="text-xs text-muted-foreground">الفيديوهات</dt>
                <dd className="mt-0.5 font-semibold">{videos.length}</dd>
              </div>
              <div className="p-3">
                <dt className="text-xs text-muted-foreground">المدة</dt>
                <dd className="mt-0.5 font-semibold">{totalMinutes} د</dd>
              </div>
            </dl>
            <div className="space-y-4 p-5">
              {learnItems.length > 0 && (
                <div className="space-y-2">
                  <h2 className="text-sm font-bold text-gray-900">ما سيتعلمه المريض</h2>
                  <ul className="space-y-1.5">
                    {learnItems.map((item, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm text-gray-700">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <span dir="auto">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {program.description && program.description !== "-" && (
                <div className="space-y-1.5">
                  <h2 className="text-sm font-bold text-gray-900">عن البرنامج</h2>
                  <p dir="auto" className="whitespace-pre-line text-sm leading-7 text-muted-foreground">
                    {program.description}
                  </p>
                </div>
              )}
            </div>
          </section>
        </aside>

        {/* Player + videos */}
        <main className="min-w-0 space-y-4 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            {activeVideo ? (
              <>
                <div className="aspect-video w-full bg-gray-950">
                  <SignedVideoPlayer
                    key={activeVideo.id}
                    programId={numericProgramId}
                    videoId={activeVideo.id}
                    variant="admin"
                    poster={program.coverImage}
                    posterFit="contain"
                    className="h-full w-full bg-gray-950 object-contain"
                  />
                </div>
                {/* Decision on the video being watched, right under it. */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-4">
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs text-muted-foreground">
                      الفيديو {activeIndex + 1} من {videos.length}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 dir="auto" className="font-bold text-gray-900">{activeVideo.title}</h2>
                      <Badge variant="outline" className={cn("rounded-full", reviewStatusClasses[activeStatus])}>
                        {labelOf(activeStatus)}
                      </Badge>
                    </div>
                  </div>
                  {isFirstReview ? (
                    // First review: local check only (the course decision sends everything).
                    <div className="flex shrink-0 gap-2">
                      <Button
                        size="sm"
                        variant={activeStatus === "approved" ? "default" : "outline"}
                        onClick={() => {
                          setLocalChecks((prev) => ({ ...prev, [activeVideo.id]: { state: "approved" } }));
                          goToNextPending(activeVideo.id);
                        }}
                      >
                        <Check />
                        مناسب
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setPendingAction({ type: "note-video", video: activeVideo })}
                      >
                        <X />
                        عليه ملاحظة
                      </Button>
                    </div>
                  ) : canReviewVideos && activeStatus === "pending" && (
                    <div className="flex shrink-0 gap-2">
                      <Button size="sm" onClick={() => setPendingAction({ type: "approve-video", video: activeVideo })}>
                        <Check />
                        قبول الفيديو
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setPendingAction({ type: "reject-video", video: activeVideo })}
                      >
                        <X />
                        رفض
                      </Button>
                    </div>
                  )}
                </div>
                {activeStatus === "rejected" && activeNote && (
                  <p className="whitespace-pre-line border-b border-gray-100 bg-rose-50 px-4 py-2 text-sm text-rose-700">
                    {isFirstReview ? "الملاحظة" : "سبب الرفض"}: {activeNote}
                  </p>
                )}
              </>
            ) : (
              <p className="p-6 text-sm text-muted-foreground">لا توجد فيديوهات مرتبطة بهذا البرنامج.</p>
            )}

            {videos.length > 0 && (
              <div>
                <div className="flex items-center justify-between px-4 pb-2 pt-4">
                  <h2 className="font-bold text-gray-900">الفيديوهات</h2>
                  <span className="text-xs text-muted-foreground">
                    {isFirstReview ? "تمت مشاهدة" : "تمت مراجعة"} {reviewedCount} من {videos.length}
                  </span>
                </div>
                <ol>
                  {videos.map((video, index) => {
                    const state = stateOf(video);
                    const isActive = video.id === activeVideo?.id;
                    return (
                      <li key={video.id}>
                        <button
                          type="button"
                          onClick={() => setActiveVideoId(video.id)}
                          aria-current={isActive ? "true" : undefined}
                          className={cn(
                            "flex w-full items-center gap-3 border-s-[3px] px-4 py-3 text-start transition-colors",
                            isActive ? "border-primary bg-primary/5" : "border-transparent hover:bg-gray-50",
                          )}
                        >
                          <span
                            className={cn(
                              "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                              state === "approved" && "bg-emerald-100 text-emerald-700",
                              state === "rejected" && "bg-rose-100 text-rose-700",
                              state === "pending" && (isActive ? "bg-primary text-white" : "bg-gray-100 text-gray-500"),
                            )}
                          >
                            {state === "approved" ? (
                              <Check className="h-4 w-4" />
                            ) : state === "rejected" ? (
                              <X className="h-4 w-4" />
                            ) : isActive ? (
                              <Play className="h-3.5 w-3.5 fill-current" />
                            ) : (
                              index + 1
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span dir="auto" className={cn("block truncate text-sm", isActive ? "font-bold" : "font-medium")}>
                              {video.title}
                            </span>
                            <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                              <span className="inline-flex items-center gap-1">
                                <Clock3 className="h-3 w-3" />
                                {video.durationMinute ?? "-"} د
                              </span>
                              {video.isProgramIntro && <span>· فيديو تعريفي</span>}
                              {video.isFree && <span>· مجاني</span>}
                            </span>
                          </span>
                          <Badge variant="outline" className={cn("shrink-0 rounded-full", reviewStatusClasses[state])}>
                            {labelOf(state)}
                          </Badge>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
          </section>
        </main>

        {/* Course decision: only once every video has been decided. */}
        {isProgramPending && (
          <section className="space-y-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm lg:col-start-2 lg:row-start-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-gray-900">قرار المراجعة</h2>
                <span className="text-xs font-semibold text-primary">
                  {reviewedCount} / {videos.length}
                </span>
              </div>
              <Progress
                value={videos.length ? (reviewedCount / videos.length) * 100 : 0}
                className="h-1.5"
                aria-label="تقدّم مراجعة الفيديوهات"
              />
            </div>

            {rejectedVideos.length > 0 ? (
              <p className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm leading-6 text-rose-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                في ملاحظات على {rejectedVideos.length} فيديو، لذا لا يمكن قبول الكورس. يمكن رفضه وإعادته للمختص،
                وستُضاف الملاحظات إلى سبب الرفض تلقائيًا.
              </p>
            ) : pendingVideosCount > 0 ? (
              <p className="flex items-start gap-2 rounded-xl bg-violet-50 p-3 text-sm leading-6 text-violet-800">
                <Clock3 className="mt-0.5 h-4 w-4 shrink-0" />
                يجب مشاهدة ومراجعة {pendingVideosCount} فيديو متبقٍّ قبل قبول الكورس.
              </p>
            ) : (
              <p className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-sm leading-6 text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                كل الفيديوهات مناسبة. يمكن الآن قبول الكورس ونشره للمرضى.
              </p>
            )}

            <div className="flex gap-2">
              <Button
                className="flex-1"
                disabled={!allApproved || isReviewingProgram}
                onClick={() => setPendingAction({ type: "approve-program" })}
              >
                <CheckCircle2 />
                قبول الكورس
              </Button>
              <Button
                variant="outline"
                className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                disabled={isReviewingProgram}
                onClick={() => setPendingAction({ type: "reject-program" })}
              >
                رفض الكورس
              </Button>
            </div>
          </section>
        )}
      </div>

      <ConfirmationModal
        open={pendingAction?.type === "approve-program"}
        title="قبول البرنامج"
        description="تأكيد قبول هذا البرنامج ونشره للمرضى؟"
        confirmLabel="قبول"
        cancelLabel="إلغاء"
        onConfirm={handleApproveProgram}
        onOpenChange={(open) => !open && closeAction()}
        isConfirming={isReviewingProgram}
      />

      <RejectReasonDialog
        open={pendingAction?.type === "reject-program"}
        title="رفض البرنامج"
        defaultReason={suggestedRejection}
        isSubmitting={isReviewingProgram}
        onOpenChange={(open) => !open && closeAction()}
        onConfirm={handleRejectProgram}
      />

      <ConfirmationModal
        open={pendingAction?.type === "approve-video"}
        title="قبول الفيديو"
        description="تأكيد قبول هذا الفيديو؟"
        confirmLabel="قبول"
        cancelLabel="إلغاء"
        onConfirm={handleApproveVideo}
        onOpenChange={(open) => !open && closeAction()}
        isConfirming={isReviewingVideo}
      />

      <RejectReasonDialog
        open={pendingAction?.type === "reject-video"}
        title="رفض الفيديو"
        isSubmitting={isReviewingVideo}
        onOpenChange={(open) => !open && closeAction()}
        onConfirm={handleRejectVideo}
      />

      {/* First review: a note on a video, kept on this page and added to the course rejection. */}
      <RejectReasonDialog
        open={pendingAction?.type === "note-video"}
        title="ملاحظة على الفيديو"
        description="اكتب المشكلة في هذا الفيديو. ستُضاف إلى سبب رفض الكورس عند إرساله للمختص."
        fieldLabel="الملاحظة"
        confirmLabel="حفظ الملاحظة"
        defaultReason={
          pendingAction?.type === "note-video" ? (noteOf(pendingAction.video) ?? "") : ""
        }
        onOpenChange={(open) => !open && closeAction()}
        onConfirm={(note) => {
          if (pendingAction?.type !== "note-video") return;
          const videoId = pendingAction.video.id;
          setLocalChecks((prev) => ({ ...prev, [videoId]: { state: "rejected", note } }));
          closeAction();
          goToNextPending(videoId);
        }}
      />
    </div>
  );
}
