"use client";

import { useTranslations } from "next-intl";
import { CheckCircle2, Play, RotateCcw, Star } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { MyCourseItem } from "@/features/programs/types/myCourses";
import { CourseCardShell } from "@/shared/ui/components/CourseCardShell";

interface MyCourseCardProps {
  course: MyCourseItem;
}

// Patient's "My programs" card, on the shared CourseCardShell (same shape as the catalogue and
// the specialist's cards): progress instead of price, one full-width action.
export function MyCourseCard({ course }: MyCourseCardProps) {
  const t = useTranslations("programs.my");
  // Straight to the learning page, on the last watched lesson.
  const href = course.last_video_id
    ? (`/learn/${course.program_id}?video=${course.last_video_id}` as const)
    : (`/learn/${course.program_id}` as const);

  const percent = Math.round(course.progress_percent ?? 0);
  const isCompleted = percent >= 100;
  const notStarted = !isCompleted && percent === 0 && course.videos_completed === 0;

  const action = isCompleted
    ? { label: t("rewatch"), icon: RotateCcw }
    : notStarted
      ? { label: t("start"), icon: Play }
      : { label: t("continue"), icon: Play };
  const ActionIcon = action.icon;

  return (
    <CourseCardShell
      title={course.title}
      coverImage={course.cover_image}
      overlayHref={href}
      coverStart={
        isCompleted ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-primary shadow-sm">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {t("completed")}
          </span>
        ) : null
      }
    >
      <div className="space-y-1">
        <h3 dir="auto" className="line-clamp-2 text-lg font-bold text-gray-900">
          {course.title}
        </h3>
        <p dir="auto" className="text-sm text-muted-foreground">
          {course.creator_name}
        </p>
      </div>

      <div className="mt-auto space-y-2">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {t("progress", { done: course.videos_completed, total: course.videos_count })}
            {(notStarted || isCompleted) && ` · ${notStarted ? t("notStarted") : t("completedShort")}`}
          </span>
          <span className="font-semibold text-primary">{percent}%</span>
        </div>
        <Progress value={percent} aria-label={t("progressLabel", { percent })} />
      </div>

      <div className="relative z-10 space-y-2">
        <Button asChild variant={isCompleted ? "outline" : "default"} className="w-full">
          <Link href={href}>
            <ActionIcon />
            {action.label}
          </Link>
        </Button>
        {isCompleted && (
          <Button asChild variant="ghost" className="w-full text-primary hover:text-primary">
            <Link href={`/programs/${course.program_id}#program-reviews`}>
              <Star />
              {t("rate")}
            </Link>
          </Button>
        )}
      </div>
    </CourseCardShell>
  );
}
