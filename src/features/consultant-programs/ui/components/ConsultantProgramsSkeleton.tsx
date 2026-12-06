import { Skeleton } from "@/components/ui/skeleton";

// The cards-only skeleton, shown inside the list page's own isLoading state (below its
// already-rendered header). ConsultantProgramsPageSkeleton wraps this with a full-page
// shell for the route-level loading.tsx, so the two never drift apart.
export function ConsultantProgramsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={`consultant-program-skeleton-${index}`}
          className="overflow-hidden rounded-3xl border border-gray-100 bg-white"
        >
          <Skeleton className="h-44 w-full rounded-none" />
          <div className="space-y-3 p-5">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-1.5 w-full" />
            <Skeleton className="h-9 w-full rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ConsultantProgramsPageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-full max-w-72" />
        </div>
        <Skeleton className="h-9 w-32" />
      </div>

      <ConsultantProgramsSkeleton />
    </div>
  );
}
