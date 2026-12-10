"use client";

import { useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Search, X } from "lucide-react";
import { useProgramsQuery } from "../../hooks";
import type { Program } from "../../types/program";
import { ProgramsPageSkeleton } from "./components/ProgramsPageSkeleton";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProgramCard } from "@/shared/ui/components/ProgramCard";
import { EmptyState } from "@/shared/ui/components/EmptyState";
import { ErrorState } from "@/shared/ui/components/states/ErrorState";

type SortBy = "newest" | "mostEnrolled" | "topRated" | "lowestPrice" | "highestPrice";
const SORTS: SortBy[] = ["newest", "mostEnrolled", "topRated", "lowestPrice", "highestPrice"];

/**
 * Public programs catalogue: title + lead, one search/sort bar, the card grid.
 * Same container and heading style as "My programs" so the course journey reads as one product.
 */
export function ProgramsList(): React.ReactNode {
  const t = useTranslations("programs");
  // Radix renders the list in a portal outside the page's dir, so it needs its own.
  const dir = useLocale() === "ar" ? "rtl" : "ltr";
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { data, isPending, error, refetch } = useProgramsQuery();

  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("newest");

  const programs = useMemo<Program[]>(() => {
    const query = searchQuery.trim().toLowerCase();
    const matches = (data?.data ?? []).filter(
      (program) =>
        !query ||
        program.title.toLowerCase().includes(query) ||
        (program.description ?? "").toLowerCase().includes(query),
    );

    return [...matches].sort((a, b) => {
      switch (sortBy) {
        case "mostEnrolled":
          return (b.enrollments_count || 0) - (a.enrollments_count || 0);
        case "topRated":
          return (Number(b.ratings_avg_rating) || 0) - (Number(a.ratings_avg_rating) || 0);
        case "lowestPrice":
          return Number(a.price) - Number(b.price);
        case "highestPrice":
          return Number(b.price) - Number(a.price);
        case "newest":
        default:
          return b.id - a.id;
      }
    });
  }, [data?.data, searchQuery, sortBy]);

  const clearSearch = (): void => {
    setSearchQuery("");
    searchInputRef.current?.focus();
  };

  if (isPending) return <ProgramsPageSkeleton />;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-foreground">{t("programsTitle")}</h1>
        <p className="text-sm text-muted-foreground">{t("listLead")}</p>
      </header>

      {error ? (
        <ErrorState title={t("errorTitle")} description={t("errorDesc")} onRetry={() => refetch()} />
      ) : (
        <>
          {/* One bar: search takes the space, sort sits beside it. */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400"
                aria-hidden="true"
              />
              <Input
                ref={searchInputRef}
                aria-label={t("searchLabel")}
                placeholder={t("searchPlaceholder")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && searchQuery) {
                    e.preventDefault();
                    clearSearch();
                  }
                }}
                type="search"
                enterKeyHint="search"
                className="h-11 w-full rounded-xl border-gray-200 bg-white ps-12 pe-12 focus-visible:border-primary focus-visible:ring-primary/15 [&::-webkit-search-cancel-button]:hidden"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label={t("clearSearch")}
                  onClick={clearSearch}
                  className="absolute end-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <Select dir={dir} value={sortBy} onValueChange={(value) => setSortBy(value as SortBy)}>
              <SelectTrigger
                aria-label={t("sort")}
                className="h-11 w-full rounded-xl border-gray-200 bg-white sm:w-56"
              >
                <SelectValue placeholder={t("sort")} />
              </SelectTrigger>
              <SelectContent>
                {SORTS.map((value) => (
                  <SelectItem key={value} value={value}>
                    {t(`sortOptions.${value}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <p className="text-sm text-muted-foreground" aria-live="polite">
            {t("showingResults", { count: programs.length })}
          </p>

          {programs.length > 0 ? (
            // 4 columns on wide screens so a card is about the same size as in "My programs".
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {programs.map((program) => (
                <ProgramCard key={program.id} program={program} showCreator showEnrollments showStatus />
              ))}
            </div>
          ) : !data?.data?.length ? (
            // Nothing published yet — not a search miss.
            <EmptyState
              type="no-data"
              className="py-4"
              title={t("noProgramsAvailable")}
              description={t("comingSoon")}
            />
          ) : (
            <EmptyState
              type="no-results"
              className="py-4"
              title={t("noResultsTitle")}
              description={
                searchQuery.trim() ? t("noResultsQuery", { query: searchQuery.trim() }) : t("noResultsDesc")
              }
              actionText={searchQuery.trim() ? t("showAllPrograms") : undefined}
              onAction={searchQuery.trim() ? clearSearch : undefined}
            />
          )}
        </>
      )}
    </div>
  );
}
