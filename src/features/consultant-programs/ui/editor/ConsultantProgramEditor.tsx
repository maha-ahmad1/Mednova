"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useVideoUploadQueue } from "../../hooks/useVideoUploadQueue";
import { useSubmitConsultantProgramForReview } from "../../hooks/useSubmitConsultantProgramForReview";
import type { ConsultantProgram, ReadinessSection } from "../../types/consultant-program";
import {
  CONTENT_SECTIONS,
  EDITOR_SECTIONS,
  getInitialSection,
  getSectionStates,
  isEditableStatus,
  type EditorSection,
} from "../../utils/readiness";
import { ConsultantProgramSales } from "../components/ConsultantProgramSales";
import { ProgramChecklist } from "./ProgramChecklist";
import { ProgramStatusBanner } from "./ProgramStatusBanner";
import { BasicsSection } from "./sections/BasicsSection";
import { CoverPriceSection } from "./sections/CoverPriceSection";
import { ReviewSection } from "./sections/ReviewSection";
import { VideosSection } from "./sections/VideosSection";
import { useReadinessMessage } from "./useReadinessMessage";

interface ConsultantProgramEditorProps {
  program: ConsultantProgram;
}

/**
 * Program edit page: a checklist on the side (4 sections) instead of one long form.
 * Each section saves on its own; what's missing comes from the backend's readiness_errors.
 */
export function ConsultantProgramEditor({ program }: ConsultantProgramEditorProps) {
  const searchParams = useSearchParams();
  // ?section=cover_price — used right after creating a program.
  const [active, setActive] = useState<EditorSection>(() => {
    const requested = searchParams.get("section") as EditorSection | null;
    return requested && EDITOR_SECTIONS.includes(requested) ? requested : getInitialSection(program);
  });
  const readinessMessage = useReadinessMessage(program);
  const tEditor = useTranslations("consultantPrograms.editor");
  const tBanner = useTranslations("consultantPrograms.editor.banner.rejected");

  // Lifted here so the submit button knows a video is still uploading.
  // Kept outside React state so uploads survive a language switch (see the hook).
  const upload = useVideoUploadQueue(program.id);
  const { submitForReview, isLoading: isSubmitting } = useSubmitConsultantProgramForReview(program.id);

  const { states, grouped } = useMemo(() => getSectionStates(program), [program]);

  const { messagesBySection, issuesByVideoId } = useMemo(() => {
    const bySection = {} as Record<ReadinessSection, string[]>;
    const byVideo: Record<number, string[]> = {};
    for (const section of CONTENT_SECTIONS) {
      bySection[section] = grouped[section].map(readinessMessage);
      for (const error of grouped[section]) {
        if (error.video_id) (byVideo[error.video_id] ??= []).push(readinessMessage(error));
      }
    }
    return { messagesBySection: bySection, issuesByVideoId: byVideo };
  }, [grouped, readinessMessage]);

  const issueCounts = {
    basics: grouped.basics.length,
    cover_price: grouped.cover_price.length,
    videos: grouped.videos.length,
  };

  const editable = isEditableStatus(program.status);
  const readOnly = !program.can.edit;

  const goTo = (section: EditorSection) => {
    setActive(section);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goToNext = (from: EditorSection) => {
    const order: EditorSection[] = ["basics", "cover_price", "videos", "review"];
    goTo(order[Math.min(order.indexOf(from) + 1, order.length - 1)]);
  };

  const submit = () => {
    if (isSubmitting || upload.isUploading) return;
    submitForReview().catch(() => {
      // Errors are shown by the hook; the refetched readiness list updates the checklist.
    });
  };

  // Banner button when rejected: only when we know where the fix is.
  const rejectedVideos = program.videos.filter((video) => video.review_status === "rejected").length;
  const firstIncomplete = CONTENT_SECTIONS.find((section) => states[section] !== "done");
  const bannerAction =
    program.status !== "rejected"
      ? undefined
      : rejectedVideos > 0
        ? { label: tBanner("showRejectedVideos", { count: rejectedVideos }), onClick: () => goTo("videos") }
        : firstIncomplete
          ? {
              label: tBanner("goTo", { section: tEditor(`sections.${firstIncomplete}.title`) }),
              onClick: () => goTo(firstIncomplete),
            }
          : undefined;

  // Plain (non-video) messages for the videos section; video-specific ones go on the cards.
  const videoSectionMessages = grouped.videos
    .filter((error) => !error.video_id)
    .map(readinessMessage);

  return (
    <div className="space-y-5">
      <ProgramStatusBanner program={program} action={bannerAction} />

      <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
        <ProgramChecklist
          active={active}
          onSelect={goTo}
          states={states}
          issueCounts={issueCounts}
          showSubmit={editable}
          canSubmit={program.can.submit}
          isResubmit={program.status === "rejected"}
          isSubmitting={isSubmitting}
          isUploading={upload.isUploading}
          onSubmit={submit}
        />

        {/* All sections stay mounted and are only hidden: switching sections must not
            drop an upload in progress (its row lives in the videos section) or unsaved input. */}
        <div className="min-w-0">
          <div hidden={active !== "basics"}>
            <BasicsSection
              program={program}
              readOnly={readOnly}
              issueMessages={messagesBySection.basics}
              onContinue={() => goToNext("basics")}
            />
          </div>
          <div hidden={active !== "cover_price"}>
            <CoverPriceSection
              program={program}
              readOnly={readOnly}
              issueMessages={messagesBySection.cover_price}
              onContinue={() => goToNext("cover_price")}
            />
          </div>
          <div hidden={active !== "videos"}>
            <VideosSection
              program={program}
              issueMessages={videoSectionMessages}
              issuesByVideoId={issuesByVideoId}
              upload={upload}
              onContinue={() => goToNext("videos")}
            />
          </div>
          <div hidden={active !== "review"}>
            <ReviewSection
              program={program}
              messagesBySection={messagesBySection}
              onGoTo={goTo}
              onSubmit={submit}
              isSubmitting={isSubmitting}
              isUploading={upload.isUploading}
            />
          </div>
        </div>
      </div>

      {/* Sales only exist once the program has been published (archived keeps its history). */}
      {(program.status === "approved" || program.status === "archived") && (
        <ConsultantProgramSales programId={program.id} />
      )}
    </div>
  );
}
