import { Skeleton } from "@/components/ui/skeleton"

interface ProgramSkeletonProps {
  count?: number
  /** Column classes; the catalogue adds a 4th column on wide screens. */
  columnsClassName?: string
}

// Same shape as ProgramCard / MyCourseCard: full-bleed cover, then title, text, meta, action.
export function ProgramSkeleton({ count = 6, columnsClassName = "lg:grid-cols-3" }: ProgramSkeletonProps) {
  return (
    <div className={`grid grid-cols-1 gap-6 sm:grid-cols-2 ${columnsClassName}`}>
      {[...Array(count)].map((_, index) => (
        <div key={index} className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
          <Skeleton className="h-44 w-full rounded-none" />
          <div className="space-y-3 p-5">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-1/2" />
            <div className="space-y-3 border-t border-gray-100 pt-4">
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-9 w-full rounded-md" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
