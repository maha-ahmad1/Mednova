"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import type { ProgramDetail } from "@/features/programs/types/program";
import { useProgramDetailQuery } from "@/features/programs/hooks";
import { ProgramDetailHeader } from "./components/ProgramDetailHeader";
import { ProgramDetailContent } from "./components/ProgramDetailContent";
import { ProgramVideos } from "./components/ProgramVideos";
import { ProgramEnrollment } from "./components/ProgramEnrollment";
import { CourseReviews } from "./components/CourseReviews";
import { RelatedCourses } from "./components/RelatedCourses";
import { classifyApiError } from "@/lib/classifyApiError";
import { ErrorState } from "@/shared/ui/components/states/ErrorState";
import { ProgramDetailSkeleton } from "./components/ProgramDetailSkeleton";

interface ProgramDetailViewProps {
  programId: number;
}

export function ProgramDetailView({
  programId,
}: ProgramDetailViewProps): React.ReactNode {
  const { data, isPending: isLoading, error, refetch } = useProgramDetailQuery(programId);
  const searchParams = useSearchParams();
  // "Continue watching" from My Courses links here with ?video={last_video_id} — jump straight
  // to that video instead of always defaulting to the first one.
  const videoParam = searchParams.get("video");
  const initialVideoId = videoParam ? Number(videoParam) : undefined;

  // "Rate the program" from My programs links to #program-reviews. The section only exists
  // once the program has loaded, so the browser's own hash jump misses it — scroll here.
  const hasProgram = Boolean(data);
  useEffect(() => {
    if (!hasProgram || window.location.hash !== "#program-reviews") return;
    document.getElementById("program-reviews")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hasProgram]);

  if (isLoading) {
    return <ProgramDetailSkeleton />;
  }

  if (error) {
    const { title, message } = classifyApiError(error);
    return (
      <ErrorState
        title={title}
        description={message}
        onRetry={() => refetch()}
      />
    );
  }

  if (!data?.success || !data?.data) {
    return <ErrorState onRetry={() => refetch()} />;
  }

  const program: ProgramDetail = data.data;

  // Defensive until backend confirms GET /api/programs/{id} already excludes
  // non-approved videos — if it ever returns everything, this keeps a patient
  // from seeing content that's still pending review or was rejected.
  const approvedVideos = program.videos.filter(
    (video) => video.review_status !== "pending" && video.review_status !== "rejected",
  );

  const introVideo =
    approvedVideos.find((video) => video.is_program_intro && !video.is_locked) ?? null;
  const isEnrolled = program.is_enrolled === true;

  return (
    // pb on mobile leaves room for the purchase card's sticky bottom bar.
    <div className="min-h-screen bg-gray-50/60 pb-28 lg:pb-16">
      <ProgramDetailHeader program={program} />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Purchase card: right after the hero on mobile; on desktop it sits in the side column
              and overlaps the hero (Udemy-style), then sticks while scrolling. */}
          <aside className="relative z-10 order-first mt-6 lg:order-none lg:col-start-3 lg:row-start-1 lg:-mt-64">
            <ProgramEnrollment program={program} introVideo={introVideo} />
          </aside>

          <div className="space-y-8 lg:col-span-2 lg:col-start-1 lg:row-start-1 lg:pt-8">
            <ProgramDetailContent program={program} />
            <ProgramVideos
              programId={program.id}
              coverImage={program.cover_image}
              videos={approvedVideos}
              initialVideoId={initialVideoId}
              isEnrolled={isEnrolled}
              progressPercent={program.progress_percent}
              lastVideoId={program.last_video_id}
            />

            <div id="program-reviews" className="scroll-mt-24">
              <CourseReviews
                programId={program.id}
                programTitle={program.title}
                rating={program.ratings_avg_rating ?? 0}
                reviewCount={program.ratings_count ?? 0}
                isEnrolled={isEnrolled}
                starRatings={{
                  "5_stars": program["5_stars"] ?? 0,
                  "4_stars": program["4_stars"] ?? 0,
                  "3_stars": program["3_stars"] ?? 0,
                  "2_stars": program["2_stars"] ?? 0,
                  "1_stars": program["1_stars"] ?? 0,
                }}
              />
            </div>
          </div>
        </div>

        <div className="mt-12">
          <RelatedCourses programId={programId} />
        </div>
      </div>
    </div>
  );
}
