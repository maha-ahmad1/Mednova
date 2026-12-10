"use client"

import { useTranslations } from "next-intl"
import { BadgeCheck, Star } from "lucide-react"
import type { ProgramDetail } from "@/features/programs/types/program"
import { getProgramTotalMinutes, splitMinutes } from "@/features/programs/utils/programDuration"

interface ProgramDetailHeaderProps {
  program: ProgramDetail
}

// Full-width hero in the brand's dark teal (secondary), the course-page pattern used by
// Udemy/Coursera. The purchase card overlaps it from the side (see ProgramDetailView).
export function ProgramDetailHeader({ program }: ProgramDetailHeaderProps) {
  const t = useTranslations("programs.detail")
  const rating = Number(program.ratings_avg_rating) || 0
  const ratingsCount = program.ratings_count ?? 0
  const enrollments = program.enrollments_count ?? 0
  const videosCount = program.videos_count ?? program.videos?.length ?? 0
  const { h, m } = splitMinutes(getProgramTotalMinutes(program))
  const duration = h > 0 ? t("durationHM", { h, m }) : t("durationM", { m })
  const role =
    program.creator?.type === "rehabilitation_center" ? t("instructorCenter") : t("instructorTherapist")

  return (
    <section className="bg-secondary text-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="space-y-4 lg:w-2/3 lg:pe-10">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            {/* Every published program passed the admin review — that's the only claim we make. */}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-semibold">
              <BadgeCheck className="h-4 w-4" />
              {t("reviewedBadge")}
            </span>
            {ratingsCount > 0 && (
              <span className="inline-flex items-center gap-1">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span className="font-bold text-amber-300">{rating.toFixed(1)}</span>
                <span className="text-white/75">({ratingsCount})</span>
              </span>
            )}
            <span className="text-white/75">{t("enrolledCount", { count: enrollments })}</span>
          </div>

          <h1 dir="auto" className="text-3xl font-bold leading-tight sm:text-4xl">
            {program.title}
          </h1>
          <p dir="auto" className="line-clamp-3 text-base leading-relaxed text-white/85 sm:text-lg">
            {program.description}
          </p>

          <p className="text-sm text-white/85">
            <span dir="auto" className="font-semibold text-white">
              {program.creator?.name || t("creatorFallback")}
            </span>
            {" · "}
            {role}
          </p>
          <p className="text-sm text-white/70">
            {t("videosCount", { count: videosCount })} · {duration}
          </p>
        </div>
      </div>
    </section>
  )
}
