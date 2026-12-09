"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Check, Clock, Eye, Lock, Play, PlayCircle, UserRound, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { Program } from "@/features/programs/types/program";
import { splitMinutes } from "@/features/programs/utils/programDuration";
import { RatingBadge } from "@/shared/ui/components/RatingBadge";
import { CourseCardShell } from "@/shared/ui/components/CourseCardShell";

interface ProgramCardProps {
  program: Program;
  variant?: "default" | "top-rated";
  showCreator?: boolean;
  showEnrollments?: boolean;
  showStatus?: boolean;
}

// Public catalogue card, on the shared CourseCardShell (same shape as "My programs" and the
// specialist's cards). Whole card clickable through the title link, one full-width action.
export function ProgramCard({
  program,
  variant = "default",
  showCreator = true,
  showEnrollments = true,
  showStatus = true,
}: ProgramCardProps) {
  const t = useTranslations("programs");
  const rating = Number(program.ratings_avg_rating) || 0;
  const reviewsCount = program.ratings_count || 0;
  const price = program.price || 0;
  // is_enrolled from the backend is the only source of truth for access.
  const isEnrolled = program.is_enrolled === true;
  // Size of the program — one of the first things a patient weighs before opening it.
  const videosCount = Number(program.videos_count) || 0;
  const totalMinutes = Math.round(Number(program.total_duration_minutes) || 0);
  const { h, m } = splitMinutes(totalMinutes);
  const durationLabel = h > 0 ? t("detail.durationHM", { h, m }) : t("detail.durationM", { m });

  return (
    <CourseCardShell
      title={program.title}
      coverImage={program.cover_image}
      className="focus-within:ring-2 focus-within:ring-primary"
      coverEnd={
        <span className="pointer-events-none">
          <RatingBadge rating={rating} count={reviewsCount} tone="dark" />
        </span>
      }
      coverStart={
        <>
          {/* One access chip: enrolled / free / paid. */}
          {isEnrolled ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-primary shadow-sm">
              <Check className="h-3 w-3" aria-hidden="true" />
              {t("enrolledBadge")}
            </span>
          ) : program.is_free ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-gray-800 shadow-sm">
              {t("freeBadge")}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-amber-800 shadow-sm">
              <Lock className="h-3 w-3" aria-hidden="true" />
              {t("paidBadge")}
            </span>
          )}

          {variant === "top-rated" ? (
            <Badge className="rounded-full border border-primary/20 bg-white/95 px-3 py-1 text-xs font-medium text-primary">
              {t("topRequested")}
            </Badge>
          ) : (
            showStatus &&
            program.status === "published" &&
            program.is_approved === 1 && (
              <Badge className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-secondary">
                {t("availableNow")}
              </Badge>
            )
          )}
        </>
      }
    >
      <h3 dir="auto" className="line-clamp-2 text-lg font-bold text-gray-900">
        {/* The title link covers the whole card (after:inset-0), so the card is one link. */}
        <Link
          href={isEnrolled ? `/learn/${program.id}` : `/programs/${program.id}`}
          className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
        >
          {program.title}
        </Link>
      </h3>

      <p dir="auto" className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
        {program.description}
      </p>

      {showCreator && program.creator && (
        <p className="inline-flex items-center gap-1.5 text-sm">
          <UserRound className="h-4 w-4 text-primary" aria-hidden="true" />
          <span dir="auto" className="font-medium text-gray-700">{program.creator.name}</span>
        </p>
      )}

      {videosCount > 0 || totalMinutes > 0 || (showEnrollments && program.enrollments_count != null) ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {videosCount > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              {t("cardVideos", { count: videosCount })}
            </span>
          )}
          {totalMinutes > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" aria-hidden="true" />
              {durationLabel}
            </span>
          )}
          {showEnrollments && program.enrollments_count != null && (
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-4 w-4" aria-hidden="true" />
              {t("registeredUsers", { count: program.enrollments_count })}
            </span>
          )}
        </div>
      ) : null}

      <div className="mt-auto space-y-3 border-t border-gray-100 pt-4">
        {!isEnrolled && (
          <div className="flex items-center gap-1 text-xl font-bold text-primary">
            <span>{price}</span>
            <Image width={20} height={20} src="/images/Light22.svg" className="h-5 w-5" alt="" aria-hidden="true" />
          </div>
        )}

        {/* Looks like the primary button; the real link is the title (whole card). */}
        <span aria-hidden="true" className={cn(buttonVariants(), "w-full")}>
          {isEnrolled ? <Play /> : <Eye />}
          {isEnrolled ? t("continueWatching") : t("viewDetails")}
        </span>
      </div>
    </CourseCardShell>
  );
}
