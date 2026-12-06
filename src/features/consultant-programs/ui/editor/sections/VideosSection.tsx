"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type Modifier,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDeleteConsultantProgramVideo } from "../../../hooks/useDeleteConsultantProgramVideo";
import { useReorderConsultantProgramVideos } from "../../../hooks/useReorderConsultantProgramVideos";
import { useUpdateConsultantProgramVideo } from "../../../hooks/useUpdateConsultantProgramVideo";
import type { VideoUploadQueue } from "../../../hooks/useVideoUploadQueue";
import type { ConsultantProgram, ConsultantProgramVideo } from "../../../types/consultant-program";
import { VIDEOS_MAX, VIDEOS_MIN, formatDuration, isEditableStatus } from "../../../utils/readiness";
import { SectionCard, SectionIssues } from "../EditorParts";
import { VideoDialog, type VideoDialogValues } from "../videos/VideoDialog";
import { UploadRow, VideoRow } from "../videos/VideoRow";

export { VIDEOS_MAX, VIDEOS_MIN };

interface VideosSectionProps {
  program: ConsultantProgram;
  /** Messages not tied to one video (videos_min, intro_missing...). */
  issueMessages: string[];
  /** Messages tied to a video, shown on that video's row. */
  issuesByVideoId: Record<number, string[]>;
  upload: VideoUploadQueue;
  /** Next step. Videos save as they're added, so there's no "save" — only "continue". */
  onContinue: () => void;
}

type DialogState = { mode: "add" } | { mode: "edit"; video: ConsultantProgramVideo } | null;

// The list is vertical: keep the dragged row in its column.
const restrictToVerticalAxis: Modifier = ({ transform }) => ({ ...transform, x: 0 });

export function VideosSection({ program, issueMessages, issuesByVideoId, upload, onContinue }: VideosSectionProps) {
  const t = useTranslations("consultantPrograms.editor");
  const tVideo = useTranslations("consultantPrograms.video");
  const locale = useLocale();
  const { deleteVideo } = useDeleteConsultantProgramVideo(program.id);
  const { updateVideo, isLoading: isUpdatingVideo } = useUpdateConsultantProgramVideo(program.id);
  const { reorderVideos, isLoading: isReordering } = useReorderConsultantProgramVideos(program.id);
  // Uploads started from the dialog, kept until they succeed so a failure can be retried.
  const { pending } = upload;

  const [dialog, setDialog] = useState<DialogState>(null);

  // Order shown right away after a drop (optimistic), until the refetch arrives.
  const [localOrder, setLocalOrder] = useState<number[] | null>(null);
  // Briefly highlights the row that just moved — with similar titles a move is easy to miss.
  const [movedId, setMovedId] = useState<number | null>(null);

  useEffect(() => {
    setLocalOrder(null);
  }, [program.videos]);

  useEffect(() => {
    if (movedId === null) return;
    const timer = setTimeout(() => setMovedId(null), 1500);
    return () => clearTimeout(timer);
  }, [movedId]);

  const videos = useMemo(() => {
    const byServerOrder = [...program.videos].sort((a, b) => a.order - b.order);
    if (!localOrder) return byServerOrder;
    const position = new Map(localOrder.map((id, index) => [id, index]));
    return byServerOrder.sort((a, b) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0));
  }, [program.videos, localOrder]);
  const titleOf = (video: ConsultantProgramVideo) =>
    locale === "en" && video.title_en ? video.title_en : video.title_ar;

  const sensors = useSensors(
    // A few pixels of movement before a drag starts, so a click on the handle stays a click.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const totalCount = videos.length + pending.filter((item) => item.status !== "failed").length;
  const canAdd = program.can.add_video && totalCount < VIDEOS_MAX;
  const canReorder = (program.can.reorder ?? isEditableStatus(program.status)) && videos.length > 1;

  const totalSeconds =
    program.total_duration_seconds ??
    videos.reduce((sum, video) => sum + (video.duration_seconds ?? 0), 0);

  // One intro and at most one free video. Uploads still in progress count too — otherwise
  // a second intro could be picked while the first one is uploading.
  const editingId = dialog?.mode === "edit" ? dialog.video.id : null;
  const isVideoEditable = (video: ConsultantProgramVideo) =>
    program.status !== "archived" && (program.status === "draft" || video.review_status === "rejected");

  const findHolder = (flag: "is_program_intro" | "is_free") => {
    const saved = videos.find((video) => video[flag] && video.id !== editingId);
    if (saved) return { title: titleOf(saved), video: saved, swappable: isVideoEditable(saved) };
    const uploading = pending.find((item) => item.status !== "failed" && item.payload[flag]);
    return uploading ? { title: uploading.title, video: undefined, swappable: false } : null;
  };
  const introHolder = findHolder("is_program_intro");
  const freeHolder = findHolder("is_free");

  // Moves the intro/free flag: the previous holder is unmarked first, so there's never two.
  const unmark = (video: ConsultantProgramVideo, flag: "is_program_intro" | "is_free") =>
    updateVideo({
      videoId: video.id,
      payload: {
        title_ar: video.title_ar,
        title_en: video.title_en ?? "",
        description_ar: video.description_ar ?? "",
        description_en: video.description_en ?? "",
        order: video.order,
        is_program_intro: flag === "is_program_intro" ? false : video.is_program_intro,
        is_free: flag === "is_free" ? false : video.is_free,
      },
    });

  const releaseFlags = async (values: VideoDialogValues) => {
    if (values.is_program_intro && introHolder?.video) await unmark(introHolder.video, "is_program_intro");
    if (values.is_free && freeHolder?.video) await unmark(freeHolder.video, "is_free");
  };

  const handleDialogSubmit = async (values: VideoDialogValues) => {
    try {
      await releaseFlags(values);
    } catch {
      // The hook already showed the error; don't create a second intro/free video.
      return;
    }

    if (dialog?.mode === "edit") {
      try {
        await updateVideo({
          videoId: dialog.video.id,
          payload: { ...values, order: dialog.video.order },
        });
        setDialog(null);
      } catch {
        // The hook already showed the error; keep the dialog open.
      }
      return;
    }

    if (!values.video) return;
    // Close right away and show the upload as a row — the specialist can keep working.
    setDialog(null);
    upload.add(values.title_ar, {
      title_ar: values.title_ar,
      title_en: values.title_en,
      description_ar: values.description_ar,
      description_en: values.description_en,
      is_program_intro: values.is_program_intro,
      is_free: values.is_free,
      order: totalCount + 1,
      video: values.video,
    });
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id || isReordering) return;
    const ids = videos.map((video) => video.id);
    const from = ids.indexOf(Number(active.id));
    const to = ids.indexOf(Number(over.id));
    if (from === -1 || to === -1) return;
    const next = arrayMove(ids, from, to);
    setLocalOrder(next);
    setMovedId(Number(active.id));
    reorderVideos(next).catch(() => {
      // Error toast + refetch are handled by the hook; drop the optimistic order.
      setLocalOrder(null);
    });
  };

  // Screen-reader messages in the page's language (dnd-kit's defaults are English only).
  const titleById = (id: UniqueIdentifier) => {
    const video = videos.find((item) => item.id === Number(id));
    return video ? titleOf(video) : String(id);
  };
  const positionOf = (id: UniqueIdentifier) => videos.findIndex((item) => item.id === Number(id)) + 1;
  const announcements: Announcements = {
    onDragStart: ({ active }) => t("dnd.picked", { title: titleById(active.id) }),
    onDragOver: ({ active, over }) =>
      over ? t("dnd.over", { title: titleById(active.id), position: positionOf(over.id) }) : undefined,
    onDragEnd: ({ active, over }) =>
      !over
        ? t("dnd.cancelled", { title: titleById(active.id) })
        : over.id === active.id
          ? t("dnd.unchanged", { title: titleById(active.id) })
          : t("dnd.dropped", { title: titleById(active.id), position: positionOf(over.id) }),
    onDragCancel: ({ active }) => t("dnd.cancelled", { title: titleById(active.id) }),
  };

  return (
    <SectionCard
      title={t("sections.videos.title")}
      description={t("videosRules", { min: VIDEOS_MIN, max: VIDEOS_MAX })}
      actions={
        canAdd ? (
          <Button type="button" onClick={() => setDialog({ mode: "add" })}>
            <Plus className="h-4 w-4" />
            {tVideo("addTitle")}
          </Button>
        ) : undefined
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <p>
          {t("videosCount", { count: totalCount, max: VIDEOS_MAX })}
          {totalSeconds > 0 && (
            <>
              {" · "}
              {t("totalDuration")} <span dir="ltr">{formatDuration(totalSeconds)}</span>
            </>
          )}
        </p>
      </div>

      <SectionIssues messages={issueMessages} />

      <div className="space-y-2.5">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[restrictToVerticalAxis]}
          onDragEnd={handleDragEnd}
          accessibility={{ announcements, screenReaderInstructions: { draggable: t("dnd.instructions") } }}
        >
          <SortableContext items={videos.map((video) => video.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-2.5">
              {videos.map((video, index) => (
                <VideoRow
                  key={video.id}
                  video={video}
                  position={index + 1}
                  programStatus={program.status}
                  issues={issuesByVideoId[video.id]}
                  canReorder={canReorder}
                  isBusy={isReordering}
                  highlighted={video.id === movedId}
                  onEdit={() => setDialog({ mode: "edit", video })}
                  onDelete={async () => {
                    await deleteVideo(video.id);
                  }}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>

        {pending.map((item) => (
          <UploadRow
            key={item.tempId}
            title={item.title}
            file={item.payload.video}
            status={item.status}
            percent={item.percent}
            onRetry={() => upload.retry(item.tempId)}
            onDismiss={() => upload.dismiss(item.tempId)}
          />
        ))}

        {/* Big drop-zone-style button while there's room for more videos. */}
        {canAdd && (
          <button
            type="button"
            onClick={() => setDialog({ mode: "add" })}
            className="flex w-full flex-col items-center gap-1.5 rounded-xl border-2 border-dashed p-6 text-center transition-colors hover:border-primary/50 hover:bg-primary/5"
          >
            <UploadCloud className="h-7 w-7 text-muted-foreground" />
            <span className="text-sm font-semibold">
              {totalCount === 0 ? t("addFirstVideo") : tVideo("addTitle")}
            </span>
            <span className="text-xs text-muted-foreground">{tVideo("uploadHint")}</span>
          </button>
        )}
      </div>

      {program.can.add_video && !canAdd && (
        <p className="text-sm text-muted-foreground">{t("videosMaxReached", { max: VIDEOS_MAX })}</p>
      )}

      {/* Same footer as the basics and cover/price sections, so every step ends the same way. */}
      {isEditableStatus(program.status) && (
        <div className="flex justify-end border-t pt-5">
          <Button type="button" className="min-w-36" onClick={onContinue}>
            {t("continueToReview")}
          </Button>
        </div>
      )}

      <VideoDialog
        open={dialog !== null}
        onOpenChange={(open) => !open && setDialog(null)}
        video={dialog?.mode === "edit" ? dialog.video : undefined}
        nextOrder={totalCount + 1}
        introTakenBy={introHolder?.title ?? null}
        introSwappable={introHolder?.swappable ?? false}
        freeTakenBy={freeHolder?.title ?? null}
        freeSwappable={freeHolder?.swappable ?? false}
        isSaving={isUpdatingVideo}
        onSubmit={handleDialogSubmit}
      />
    </SectionCard>
  );
}
