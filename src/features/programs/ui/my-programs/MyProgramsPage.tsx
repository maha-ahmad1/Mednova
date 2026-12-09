"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Compass } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigationLoader } from "@/hooks/useNavigationLoader";
import { EmptyState } from "@/shared/ui/components/EmptyState";
import { ErrorState } from "@/shared/ui/components/states/ErrorState";
import { PaginationControls } from "@/shared/ui/components/PaginationControls";
import { ProgramSkeleton } from "@/features/programs/ui/program-list/components/ProgramSkeleton";
import { useMyCoursesQuery } from "@/features/programs/hooks";
import type { MyCourseItem } from "@/features/programs/types/myCourses";
import { MyCourseCard } from "./components/MyCourseCard";

const COURSES_PER_PAGE = 15;

type CourseFilter = "inProgress" | "completed" | "all";
// "All" first (rightmost in RTL), same as the specialist's tabs.
const FILTERS: CourseFilter[] = ["all", "inProgress", "completed"];

const isCompleted = (course: MyCourseItem) => (course.progress_percent ?? 0) >= 100;

export function MyProgramsPage() {
  const t = useTranslations("programs.my");
  const locale = useLocale();
  const { push } = useNavigationLoader();
  const [page, setPage] = useState(1);
  const [activeFilter, setActiveFilter] = useState<CourseFilter>("all");

  // isPending: true only while this page has no data yet. A background refetch keeps the cards
  // on screen instead of flashing the skeleton.
  const { data, isPending, isError, isFetching, refetch } = useMyCoursesQuery(page, COURSES_PER_PAGE);
  const courses = useMemo(() => data?.data.items ?? [], [data]);
  const pagination = data?.pagination;

  // Counted on the loaded page only: the API has no status filter yet. Fine while patients
  // have fewer courses than one page; switch to a server-side filter once it exists.
  const counts = useMemo(() => {
    const completed = courses.filter(isCompleted).length;
    return { inProgress: courses.length - completed, completed, all: courses.length };
  }, [courses]);

  const visibleCourses = courses.filter((course) =>
    activeFilter === "all" ? true : activeFilter === "completed" ? isCompleted(course) : !isCompleted(course),
  );

  return (
    // Same container as the specialist's programs page: no own background, so it sits on the
    // dashboard's page colour next to the sidebar instead of looking like a separate panel.
    <div className="mx-auto w-full max-w-5xl space-y-5 p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold text-foreground">{t("title")}</h1>
            <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
          </div>
          {courses.length > 0 && (
            <Button asChild>
              <Link href="/programs">
                <Compass />
                {t("browse")}
              </Link>
            </Button>
          )}
        </div>

        {isPending && <ProgramSkeleton count={6} />}

        {!isPending && isError && (
          <ErrorState title={t("errorTitle")} description={t("errorDesc")} onRetry={() => refetch()} />
        )}

        {!isPending && !isError && courses.length === 0 && (
          <EmptyState
            type="empty"
            title={t("emptyTitle")}
            description={t("emptyDesc")}
            actionText={t("browse")}
            onAction={() => push("/programs")}
          />
        )}

        {!isPending && !isError && courses.length > 0 && (
          <>
            {/* Same tabs as the specialist's programs list. Radix needs `dir` for RTL. */}
            <Tabs
              dir={locale === "ar" ? "rtl" : "ltr"}
              value={activeFilter}
              onValueChange={(value) => setActiveFilter(value as CourseFilter)}
            >
              <div className="-mx-1 overflow-x-auto px-1 pb-1">
                <TabsList className="h-auto rounded-xl bg-gray-100">
                  {FILTERS.map((filter) => (
                    <TabsTrigger
                      key={filter}
                      value={filter}
                      className="h-8 flex-none rounded-lg px-3 text-xs data-[state=active]:bg-primary data-[state=active]:text-white"
                    >
                      {t(`tabs.${filter}`)}
                      <span className="tabular-nums opacity-70">{counts[filter]}</span>
                    </TabsTrigger>
                  ))}
                </TabsList>
              </div>
            </Tabs>

            {visibleCourses.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {visibleCourses.map((course) => (
                  <MyCourseCard key={course.program_id} course={course} />
                ))}
              </div>
            ) : (
              <EmptyState
                type="no-data"
                title={t(`filteredEmpty.${activeFilter}.title`)}
                description={t(`filteredEmpty.${activeFilter}.desc`)}
                actionText={t("showAll")}
                onAction={() => setActiveFilter("all")}
              />
            )}
          </>
        )}

        {pagination && pagination.last_page > 1 && (
          <PaginationControls
            currentPage={pagination.current_page}
            lastPage={pagination.last_page}
            total={pagination.total}
            isLoading={isFetching}
            onPageChange={(nextPage) => {
              if (nextPage < 1 || nextPage > pagination.last_page) return;
              setPage(nextPage);
            }}
          />
        )}
    </div>
  );
}
