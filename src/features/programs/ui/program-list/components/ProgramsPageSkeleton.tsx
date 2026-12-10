import { Skeleton } from "@/components/ui/skeleton";
import { ProgramSkeleton } from "./ProgramSkeleton";

// Mirrors ProgramsList (heading, search/sort bar, card grid); shared with the route's loading.tsx.
export function ProgramsPageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Skeleton className="h-11 flex-1 rounded-xl" />
        <Skeleton className="h-11 w-full rounded-xl sm:w-56" />
      </div>
      <ProgramSkeleton count={8} columnsClassName="lg:grid-cols-3 xl:grid-cols-4" />
    </div>
  );
}
