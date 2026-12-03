"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertTriangle,
  GripVertical,
  Lock,
  Pencil,
  Play,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ConfirmationModal } from "@/features/control-panel/users/ui/components/ConfirmationModal";
import { cn } from "@/lib/utils";
import type { UploadStatus } from "../../../hooks/useVideoUploadQueue";
import type { ConsultantProgramVideo, ProgramStatus } from "../../../types/consultant-program";
import { formatDuration } from "../../../utils/readiness";

const badgeTone = {
  intro: "bg-primary/10 text-primary",
  free: "bg-emerald-50 text-emerald-700",
  pending: "bg-sky-50 text-sky-700",
  approved: "bg-emerald-50 text-emerald-700",
  rejected: "bg-rose-50 text-rose-700",
  warning: "bg-amber-50 text-amber-800",
} as const;

function Badge({ tone, children }: { tone: keyof typeof badgeTone; children: ReactNode }) {
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", badgeTone[tone])}>
      {children}
    </span>
  );
}

/**
 * Video thumbnail. The API returns no thumbnail for saved videos yet, so those show a
 * placeholder; an upload in progress previews its own local file (first frame).
 */
function Thumb({ file }: { file?: File }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    setFailed(false);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return (
    <div className="relative flex h-10 w-16 shrink-0 sm:h-14 sm:w-24 items-center justify-center overflow-hidden rounded-md bg-muted">
      {url && !failed && (
        // #t=0.5 makes the browser render a frame instead of a black first frame.
        <video
          src={`${url}#t=0.5`}
          muted
          playsInline
          preload="metadata"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-white/90 shadow-sm">
        <Play className="h-3.5 w-3.5 translate-x-px fill-current text-muted-foreground" />
      </span>
    </div>
  );
}

interface VideoRowProps {
  video: ConsultantProgramVideo;
  position: number;
  programStatus: ProgramStatus;
  issues?: string[];
  canReorder: boolean;
  isBusy: boolean;
  /** Just dropped in a new place — gets a short highlight. */
  highlighted?: boolean;
  onEdit: () => void;
  onDelete: () => Promise<void>;
}

/** A saved video in the program's list (wireframes 06 / 06c). */
export function VideoRow({
  video,
  position,
  programStatus,
  issues = [],
  canReorder,
  isBusy,
  highlighted = false,
  onEdit,
  onDelete,
}: VideoRowProps) {
  const t = useTranslations("consultantPrograms.video");
  const locale = useLocale();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  // Only the grip handle starts a drag, so the edit/delete buttons keep working normally.
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: video.id, disabled: !canReorder || isBusy });

  const title = locale === "en" && video.title_en ? video.title_en : video.title_ar;
  const seconds = video.duration_seconds ?? (video.duration_minute ? video.duration_minute * 60 : null);

  // Same rules as before (no per-video `can` in the API yet): archived is fully locked;
  // an approved video in a published program can't be deleted or edited; a pending one
  // can't be edited while it's being reviewed. Anything in a draft can be changed.
  const isArchived = programStatus === "archived";
  const canEdit = !isArchived && (video.review_status === "rejected" || programStatus === "draft");
  const canDelete = !isArchived && !(programStatus === "approved" && video.review_status === "approved");
  const locked = !canEdit && !canDelete;

  const isRejected = video.review_status === "rejected";
  const hasWarning = issues.length > 0;
  // In a draft every upload is "pending" by default — that badge would only confuse.
  const showReviewBadge = isRejected || programStatus !== "draft";

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "relative flex items-center gap-3 rounded-xl border p-3 transition-shadow duration-500",
        highlighted && "ring-2 ring-primary/60",
        isDragging && "z-10 shadow-lg ring-2 ring-primary/40",
        isRejected ? "border-rose-200 bg-rose-50/60" : hasWarning ? "border-amber-200 bg-amber-50/60" : "bg-white",
      )}
    >
      {/* Drag handle + position. Works with mouse, touch, and keyboard (Space, arrows, Space). */}
      <div className="flex shrink-0 items-center gap-1">
        {canReorder ? (
          <>
            {/* Closed while dragging so the hint doesn't follow the row around. */}
            <Tooltip open={isDragging ? false : undefined}>
              <TooltipTrigger asChild>
                <Button
                  ref={setActivatorNodeRef}
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("dragHandle", { title })}
                  disabled={isBusy}
                  className={cn(
                    "size-7 touch-none text-muted-foreground",
                    isDragging ? "cursor-grabbing" : "cursor-grab",
                  )}
                  {...attributes}
                  {...listeners}
                >
                  <GripVertical className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t("dragTooltip")}</TooltipContent>
            </Tooltip>
            <span className="w-4 text-center text-sm font-bold text-muted-foreground">{position}</span>
          </>
        ) : (
          <>
            <span className="text-sm font-bold text-muted-foreground">{position}</span>
            {locked && <Lock className="mt-1 h-3.5 w-3.5 text-muted-foreground/70" />}
          </>
        )}
      </div>

      <Thumb />

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="min-w-0 truncate font-semibold" title={title}>
            {title}
          </p>
          {video.is_program_intro && <Badge tone="intro">{t("introBadge")}</Badge>}
          {video.is_free && <Badge tone="free">{t("freeBadge")}</Badge>}
          {showReviewBadge && (
            <Badge tone={video.review_status}>
              {t(
                video.review_status === "pending"
                  ? "statusPending"
                  : video.review_status === "approved"
                    ? "statusApproved"
                    : "statusRejected",
              )}
            </Badge>
          )}
          {seconds === null && <Badge tone="warning">{t("durationUnknown")}</Badge>}
        </div>
        <p className="text-xs text-muted-foreground">
          {seconds !== null ? <span dir="ltr">{formatDuration(seconds)}</span> : t("durationPending")}
        </p>
        {isRejected && video.rejection_reason && (
          <p className="text-xs text-rose-700">
            <span className="font-semibold">{t("rejectionReason")}</span> {video.rejection_reason}
          </p>
        )}
        {issues.map((issue) => (
          <p key={issue} className="flex items-start gap-1 text-xs text-amber-800">
            <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
            {issue}
          </p>
        ))}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {canEdit && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button type="button" variant="ghost" size="icon" aria-label={t("edit")} onClick={onEdit} disabled={isBusy}>
                <Pencil className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t("edit")}</TooltipContent>
          </Tooltip>
        )}
        {canDelete && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t("delete")}
                onClick={() => setConfirmDelete(true)}
                disabled={isBusy}
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t("delete")}</TooltipContent>
          </Tooltip>
        )}
      </div>

      <ConfirmationModal
        open={confirmDelete}
        title={t("deleteTitle")}
        description={t("deleteDesc")}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
        isConfirming={isDeleting}
        onConfirm={async () => {
          setIsDeleting(true);
          try {
            await onDelete();
            setConfirmDelete(false);
          } finally {
            setIsDeleting(false);
          }
        }}
        onOpenChange={setConfirmDelete}
      />
    </div>
  );
}

interface UploadRowProps {
  title: string;
  /** The local file being uploaded — used for the thumbnail preview. */
  file?: File;
  /** queued = waiting for the upload before it; failed keeps the File, so retry needs no re-pick. */
  status: UploadStatus;
  percent: number | null;
  onRetry: () => void;
  onDismiss: () => void;
}

/** A video still uploading, or whose upload failed (wireframe 06c). */
export function UploadRow({ title, file, status, percent, onRetry, onDismiss }: UploadRowProps) {
  const t = useTranslations("consultantPrograms.video");
  const failed = status === "failed";
  return (
    <div
      className={cn(
        // Wraps on narrow screens: the retry/dismiss buttons drop to their own line
        // instead of squeezing the message into a one-word-wide column.
        "flex flex-wrap items-center gap-3 rounded-xl border p-3",
        failed ? "border-rose-200 bg-rose-50/60" : "bg-white",
      )}
    >
      <div className="hidden w-7 shrink-0 sm:block" />
      <Thumb file={file} />
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="truncate font-semibold" title={title}>
          {title}
        </p>
        {failed ? (
          <p className="text-xs text-rose-700">{t("uploadFailed")}</p>
        ) : status === "queued" ? (
          // Waiting behind another upload (uploads run one at a time).
          <p className="text-xs text-muted-foreground">{t("uploadQueued")}</p>
        ) : (
          <>
            <Progress value={percent ?? 0} className="h-1.5 max-w-sm" />
            <p className="text-xs text-muted-foreground">{t("uploadingPercent", { percent: percent ?? 0 })}</p>
          </>
        )}
      </div>
      <div
        className={cn(
          "flex shrink-0 items-center gap-1",
          failed && "w-full justify-end sm:w-auto",
        )}
      >
        {failed && (
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            <RotateCcw className="h-4 w-4" />
            {t("retry")}
          </Button>
        )}
        {failed && (
          <Button type="button" variant="ghost" size="icon" aria-label={t("dismiss")} onClick={onDismiss}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
