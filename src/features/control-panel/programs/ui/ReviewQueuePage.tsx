"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { BookOpen, Clock3, Hourglass, PlayCircle, Video } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { PaginationControls } from "@/shared/ui/components/PaginationControls";
import { useReviewQueue } from "../hooks/useReviewQueue";

const SKELETON_ROWS_COUNT = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

const relativeTime = new Intl.RelativeTimeFormat("ar-u-nu-latn", { numeric: "auto" });

const daysSince = (iso: string): number | null => {
  const time = new Date(iso).getTime();
  return Number.isNaN(time) ? null : Math.max(0, Math.floor((Date.now() - time) / DAY_MS));
};

/** "Waiting since" chip: neutral, then amber after 3 days, red after 7 (the specialist is waiting). */
function WaitingChip({ iso, verb }: { iso: string; verb: string }) {
  const days = daysSince(iso);
  if (days === null) return null;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
        days >= 7
          ? "bg-rose-50 text-rose-700"
          : days >= 3
            ? "bg-amber-50 text-amber-700"
            : "bg-gray-100 text-gray-600",
      )}
    >
      <Clock3 className="h-3.5 w-3.5" />
      {verb} {relativeTime.format(-days, "day")}
    </span>
  );
}

const oldestFirst = <T,>(items: T[], dateOf: (item: T) => string) =>
  [...items].sort((a, b) => new Date(dateOf(a)).getTime() - new Date(dateOf(b)).getTime());

function RowsSkeleton() {
  return (
    <ul className="divide-y divide-gray-100">
      {Array.from({ length: SKELETON_ROWS_COUNT }).map((_, index) => (
        <li key={index} className="flex items-center gap-4 p-4">
          <Skeleton className="h-12 w-16 shrink-0 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-48 max-w-full" />
            <Skeleton className="h-3 w-64 max-w-full" />
          </div>
          <Skeleton className="hidden h-6 w-24 rounded-full sm:block" />
          <Skeleton className="h-9 w-20 rounded-md" />
        </li>
      ))}
    </ul>
  );
}

/**
 * "maha ahmad · 3 فيديو · 22.000 OMR": each part is isolated (<bdi>) so a Latin name or a
 * number doesn't flip the order of the whole Arabic line.
 */
function MetaLine({ items }: { items: (string | null | undefined | false)[] }) {
  const parts = items.filter((item): item is string => Boolean(item));
  return (
    <p className="text-sm text-muted-foreground">
      {parts.map((part, index) => (
        <span key={index}>
          {index > 0 && " · "}
          <bdi>{part}</bdi>
        </span>
      ))}
    </p>
  );
}

function ListMessage({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "error" }) {
  return (
    <p className={cn("px-4 py-12 text-center text-sm", tone === "error" ? "text-destructive" : "text-muted-foreground")}>
      {children}
    </p>
  );
}

/**
 * Admin review queue as a work list: what is waiting, for how long (oldest first), and one
 * clear "review" action per item. Courses and new videos on published courses page separately.
 */
export function ReviewQueuePage() {
  // Each list has its own page (the API pages them separately).
  const [programsPage, setProgramsPage] = useState(1);
  const [videosPage, setVideosPage] = useState(1);
  const { data, isLoading, isFetching, isPlaceholderData, isError, refetch } = useReviewQueue({
    programsPage,
    videosPage,
  });

  // Oldest first: whoever sent first is reviewed first. (Sorted per page until the API
  // sorts server-side — requested in ClickUp z8tj1j7vpu.)
  const programs = useMemo(() => oldestFirst(data?.programs ?? [], (p) => p.submitted_at), [data?.programs]);
  const videos = useMemo(() => oldestFirst(data?.videos ?? [], (v) => v.created_at), [data?.videos]);
  const programsPagination = data?.programsPagination;
  const videosPagination = data?.videosPagination;

  // After approving/rejecting the last item of a page, step back to the last page that exists.
  useEffect(() => {
    if (programsPagination && programsPage > programsPagination.last_page) {
      setProgramsPage(programsPagination.last_page);
    }
  }, [programsPagination, programsPage]);
  useEffect(() => {
    if (videosPagination && videosPage > videosPagination.last_page) {
      setVideosPage(videosPagination.last_page);
    }
  }, [videosPagination, videosPage]);

  const showSkeleton = isLoading || isPlaceholderData;
  const oldestDate = [programs[0]?.submitted_at, videos[0]?.created_at]
    .filter((iso): iso is string => Boolean(iso) && daysSince(iso as string) !== null)
    .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0];
  const oldestDays = oldestDate ? daysSince(oldestDate) : null;

  const stats = [
    { label: "كورسات بانتظار المراجعة", value: programsPagination?.total ?? 0, icon: BookOpen },
    { label: "فيديوهات جديدة", value: videosPagination?.total ?? 0, icon: Video },
    {
      label: "أقدم طلب",
      value: oldestDays === null ? "—" : relativeTime.format(-oldestDays, "day"),
      icon: Hourglass,
      warn: oldestDays !== null && oldestDays >= 3,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6" dir="rtl">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-foreground">قائمة المراجعة</h1>
        <p className="text-sm text-muted-foreground">
          مراجعة الكورسات المرسلة حديثًا والفيديوهات الجديدة المضافة إلى كورسات منشورة، بدءًا من الأقدم.
        </p>
      </header>

      {/* Summary: how much is waiting and how long the oldest request has waited. */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon, warn }) => (
          <div key={label} className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
            <span
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                warn ? "bg-amber-50 text-amber-600" : "bg-primary/10 text-primary",
              )}
            >
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{label}</p>
              {showSkeleton ? (
                <Skeleton className="mt-1 h-6 w-16" />
              ) : (
                <p className={cn("text-xl font-bold", warn ? "text-amber-700" : "text-gray-900")}>{value}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      <Tabs defaultValue="programs" dir="rtl" className="space-y-3">
        <div className="overflow-x-auto">
          <TabsList>
            <TabsTrigger value="programs">
              كورسات مرسلة للمراجعة
              {programsPagination ? ` (${programsPagination.total})` : ""}
            </TabsTrigger>
            <TabsTrigger value="videos">
              فيديوهات جديدة على كورسات منشورة
              {videosPagination ? ` (${videosPagination.total})` : ""}
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="programs" className="space-y-3">
          <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            {showSkeleton ? (
              <RowsSkeleton />
            ) : isError ? (
              <div className="space-y-3 py-10 text-center">
                <ListMessage tone="error">تعذر تحميل قائمة المراجعة.</ListMessage>
                <Button variant="outline" onClick={() => refetch()}>
                  إعادة المحاولة
                </Button>
              </div>
            ) : programs.length === 0 ? (
              <ListMessage>لا توجد كورسات بانتظار المراجعة.</ListMessage>
            ) : (
              <ul className="divide-y divide-gray-100">
                {programs.map((program) => {
                  const meta = [
                    program.creator_name,
                    `${program.videos_count} فيديو`,
                    program.total_duration_minutes ? `${program.total_duration_minutes} د` : null,
                  ].filter(Boolean);
                  return (
                    <li key={program.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:flex-nowrap">
                      <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-primary/10">
                        {program.cover_image ? (
                          <Image src={program.cover_image} alt="" fill className="object-cover" unoptimized />
                        ) : (
                          <BookOpen className="absolute inset-0 m-auto h-5 w-5 text-primary/60" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 dir="auto" className="font-semibold text-gray-900">{program.title}</h2>
                          {program.submission_number > 1 && (
                            <Badge variant="outline" className="rounded-full border-amber-200 bg-amber-100 text-amber-700">
                              أُعيد إرساله · المرة {program.submission_number}
                            </Badge>
                          )}
                        </div>
                        <MetaLine
                          items={[
                            ...meta,
                            program.price ? `${program.price}${program.currency ? ` ${program.currency}` : ""}` : null,
                          ]}
                        />
                      </div>
                      <WaitingChip iso={program.submitted_at} verb="أُرسل" />
                      <Button asChild className="shrink-0">
                        <Link href={`/control-panel/programs/${program.id}`}>مراجعة</Link>
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
          {programsPagination && (
            <PaginationControls
              currentPage={programsPagination.current_page}
              lastPage={programsPagination.last_page}
              total={programsPagination.total}
              onPageChange={setProgramsPage}
              isLoading={isFetching}
            />
          )}
        </TabsContent>

        <TabsContent value="videos" className="space-y-3">
          <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            {showSkeleton ? (
              <RowsSkeleton />
            ) : isError ? (
              <div className="space-y-3 py-10 text-center">
                <ListMessage tone="error">تعذر تحميل قائمة المراجعة.</ListMessage>
                <Button variant="outline" onClick={() => refetch()}>
                  إعادة المحاولة
                </Button>
              </div>
            ) : videos.length === 0 ? (
              <ListMessage>لا توجد فيديوهات جديدة بانتظار المراجعة.</ListMessage>
            ) : (
              <ul className="divide-y divide-gray-100">
                {videos.map((video) => {
                  const meta = [
                    video.program_title,
                    video.creator_name,
                    video.duration_minutes ? `${video.duration_minutes} د` : null,
                  ].filter(Boolean);
                  return (
                    <li key={video.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:flex-nowrap">
                      <span className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-white">
                        <PlayCircle className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <h2 dir="auto" className="font-semibold text-gray-900">{video.title}</h2>
                        <MetaLine items={meta} />
                      </div>
                      <WaitingChip iso={video.created_at} verb="أُضيف" />
                      <Button asChild variant="outline" className="shrink-0">
                        <Link href={`/control-panel/programs/${video.program_id}?video=${video.id}`}>معاينة</Link>
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
          {videosPagination && (
            <PaginationControls
              currentPage={videosPagination.current_page}
              lastPage={videosPagination.last_page}
              total={videosPagination.total}
              onPageChange={setVideosPage}
              isLoading={isFetching}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
