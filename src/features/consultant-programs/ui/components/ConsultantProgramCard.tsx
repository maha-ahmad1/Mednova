"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";

import Image from "next/image";
import { Link } from "@/i18n/navigation";
import {
  AlertTriangle,
  Archive,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  MoreVertical,
  Pencil,
  PlayCircle,
  Send,
  Settings2,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { ConsultantProgram } from "../../types/consultant-program";
import {
  CONTENT_SECTIONS,
  getInitialSection,
  getSectionStates,
  isEditableStatus,
} from "../../utils/readiness";
import { useReadinessMessage } from "../editor/useReadinessMessage";
import { ConsultantProgramStatusBadge } from "./ConsultantProgramStatusBadge";

interface ConsultantProgramCardProps {
  program: ConsultantProgram;
  onSubmitForReview: () => void;
  onArchive: () => void;
  onDelete: () => void;
  isSubmitting?: boolean;
  isArchiving?: boolean;
}

/**
 * The specialist's view of one program. Same card shape as the student's course cards
 * (MyCourseCard): cover on top, title, then the status block and the main action.
 */
export function ConsultantProgramCard({
  program,
  onSubmitForReview,
  onArchive,
  onDelete,
  isSubmitting = false,
  isArchiving = false,
}: ConsultantProgramCardProps) {
  const t = useTranslations("consultantPrograms.card");
  const locale = useLocale();
  const format = useFormatter();

  const title = (locale === "en" && program.title_en) || program.title_ar;
  const editHref = `/profile/programs/${program.id}/edit`;
  const formatDate = (iso?: string | null) =>
    iso ? format.dateTime(new Date(iso), { dateStyle: "medium", numberingSystem: "latn" }) : null;
  const updatedAt = formatDate(program.updated_at);
  const hasMenu = program.can.archive || program.can.delete;
  // Same destination as the main button: an unfinished draft opens on its first missing section.
  const cardHref =
    isEditableStatus(program.status) && !program.can.submit
      ? `${editHref}?section=${getInitialSection(program)}`
      : editHref;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm transition-shadow duration-300 hover:shadow-lg">
      {/* The whole card opens the program. Mouse-only shortcut: keyboard and screen-reader
          users get the same destination from the main button, so this one is skipped. */}
      <Link href={cardHref} aria-hidden tabIndex={-1} className="absolute inset-0 z-[1]" />

      <div className="relative h-44 w-full shrink-0 overflow-hidden bg-muted">
        {program.cover_image ? (
          <Image
            src={program.cover_image}
            alt={title}
            fill
            sizes="(min-width: 1024px) 320px, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            unoptimized
          />
        ) : (
          // Programs created before the cover became required.
          <div className="flex h-full w-full items-center justify-center bg-primary/10">
            <BookOpen className="h-10 w-10 text-primary/60" />
          </div>
        )}

        <ConsultantProgramStatusBadge
          status={program.status}
          className="absolute start-3 top-3 shadow-sm"
        />

        {hasMenu && (
          // Non-modal so the confirm dialog opened from an item doesn't inherit a locked body.
          // The menu renders in a portal, outside the page's dir, so Radix needs its own.
          <DropdownMenu modal={false} dir={locale === "ar" ? "rtl" : "ltr"}>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon-sm"
                    aria-label={t("moreActions")}
                    className="absolute end-3 top-3 z-10 rounded-full bg-white/90 text-foreground shadow-sm hover:bg-white"
                  >
                    {isArchiving ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreVertical className="h-4 w-4" />}
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>{t("moreActions")}</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end">
              {program.can.archive && (
                <DropdownMenuItem onSelect={onArchive} disabled={isArchiving}>
                  {t("archive")}
                  <Archive className="ms-auto" />
                </DropdownMenuItem>
              )}
              {program.can.delete && (
                <DropdownMenuItem variant="destructive" onSelect={onDelete}>
                  {t("delete")}
                  <Trash2 className="ms-auto" />
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="space-y-1.5">
          <h3 dir="auto" className="line-clamp-2 text-lg font-bold text-gray-800">
            {title}
          </h3>
          <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
            <span className="font-semibold text-primary">
              {program.price ? t("price", { price: program.price }) : t("noPrice")}
            </span>
            <span aria-hidden>·</span>
            <span className="inline-flex items-center gap-1">
              <PlayCircle className="h-3.5 w-3.5" />
              {t("videosCount", { count: program.videos.length })}
            </span>
          </p>
          {updatedAt && <p className="text-xs text-muted-foreground">{t("updatedAt", { date: updatedAt })}</p>}
        </div>

        <div className="mt-auto space-y-3">
          <StatusDetails program={program} submittedAt={formatDate(program.submitted_at)} />
          {/* Above the card-wide link so the buttons keep their own action. */}
          <div className="relative z-10">
            <PrimaryAction
              program={program}
              editHref={editHref}
              isSubmitting={isSubmitting}
              onSubmitForReview={onSubmitForReview}
            />
          </div>
        </div>
      </div>
    </article>
  );
}

/** The status block: what's missing, the admin's notes, or the program's results. */
function StatusDetails({ program, submittedAt }: { program: ConsultantProgram; submittedAt: string | null }) {
  const t = useTranslations("consultantPrograms.card");
  const toMessage = useReadinessMessage(program);

  if (program.status === "pending") {
    return (
      <p className="flex items-start gap-2 rounded-xl bg-sky-50 p-3 text-xs leading-5 text-sky-800">
        <Clock className="mt-0.5 h-4 w-4 shrink-0" />
        {submittedAt ? t("pendingNote", { date: submittedAt }) : t("pendingNoteNoDate")}
      </p>
    );
  }

  if (program.status === "approved") {
    return (
      <div className="space-y-0.5 rounded-xl bg-emerald-50 p-3">
        <p className="text-sm font-semibold text-emerald-800">{t("sales", { count: program.sales_count })}</p>
        <p className="text-xs text-muted-foreground">
          {t("earningPerSale", { earning: program.your_earning_per_sale, rate: program.platform_commission_rate })}
        </p>
      </div>
    );
  }

  if (program.status === "archived") {
    return <p className="text-xs leading-5 text-muted-foreground">{t("archivedNote")}</p>;
  }

  // Draft or rejected: how far along it is and the first thing still missing.
  const errors = program.readiness_errors;
  const reason =
    program.status === "rejected" && program.rejection_reason ? (
      <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <span className="line-clamp-3">
          <span className="font-semibold">{t("adminNotes")}</span> {program.rejection_reason}
        </span>
      </p>
    ) : null;

  // Older backend without readiness data: say nothing rather than guess.
  if (!errors) return reason;

  if (errors.length === 0) {
    return (
      <>
        {reason}
        <p className="flex items-center gap-2 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {t("ready")}
        </p>
      </>
    );
  }

  const { states } = getSectionStates(program);
  const done = CONTENT_SECTIONS.filter((section) => states[section] === "done").length;
  const total = CONTENT_SECTIONS.length;

  return (
    <>
      {reason}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>{t("progress", { done, total })}</span>
          <span className="font-semibold text-primary">{Math.round((done / total) * 100)}%</span>
        </div>
        <Progress value={(done / total) * 100} className="h-1.5" />
        <p className="line-clamp-2 text-xs leading-5">
          <span className="font-semibold">{t("nextStep")}</span> {toMessage(errors[0])}
          {errors.length > 1 && (
            <span className="text-muted-foreground"> {t("moreIssues", { count: errors.length - 1 })}</span>
          )}
        </p>
      </div>
    </>
  );
}

function PrimaryAction({
  program,
  editHref,
  isSubmitting,
  onSubmitForReview,
}: {
  program: ConsultantProgram;
  editHref: string;
  isSubmitting: boolean;
  onSubmitForReview: () => void;
}) {
  const t = useTranslations("consultantPrograms.card");

  // Same button style as "برنامج جديد" in the page header: same corners, icon + label, full width.
  if (isEditableStatus(program.status)) {
    if (program.can.submit) {
      return (
        <div className="flex gap-2">
          <Button className="flex-1" onClick={onSubmitForReview} disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin" /> : <Send />}
            {isSubmitting ? t("submitting") : t("submitForReview")}
          </Button>
          <Button asChild variant="outline">
            <Link href={editHref}>
              <Pencil />
              {t("edit")}
            </Link>
          </Button>
        </div>
      );
    }
    // Open the editor on the first section that still needs work.
    const section = getInitialSection(program);
    return (
      <Button asChild className="w-full">
        <Link href={`${editHref}?section=${section}`}>
          <Pencil />
          {program.status === "rejected" ? t("fixRequired") : t("continueSetup")}
        </Link>
      </Button>
    );
  }

  return (
    <Button asChild variant="outline" className="w-full">
      <Link href={editHref}>
        {program.status === "approved" ? <Settings2 /> : <Eye />}
        {program.status === "approved" ? t("manage") : t("view")}
      </Link>
    </Button>
  );
}
