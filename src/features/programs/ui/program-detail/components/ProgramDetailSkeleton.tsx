// Loading state for the program page. Mirrors ProgramDetailView block for block — dark hero,
// purchase card overlapping it on desktop (first on phones), then "what you'll learn",
// "about", the curriculum and reviews — so nothing jumps when the real page arrives.

const Bar = ({ className }: { className: string }) => <div className={`rounded-full bg-gray-200 ${className}`} />;
const HeroBar = ({ className }: { className: string }) => <div className={`rounded-full bg-white/15 ${className}`} />;

export function ProgramDetailSkeleton() {
  return (
    <div className="min-h-screen animate-pulse bg-gray-50/60 pb-28 lg:pb-16" aria-busy="true">
      {/* Hero (ProgramDetailHeader) */}
      <section className="bg-secondary">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <div className="space-y-4 lg:w-2/3 lg:pe-10">
            <div className="flex flex-wrap gap-3">
              <HeroBar className="h-7 w-36" />
              <HeroBar className="h-7 w-20" />
              <HeroBar className="h-7 w-24" />
            </div>
            <HeroBar className="h-9 w-3/4 rounded-xl sm:h-10" />
            <div className="space-y-2.5">
              <HeroBar className="h-4 w-full" />
              <HeroBar className="h-4 w-11/12" />
              <HeroBar className="h-4 w-2/3" />
            </div>
            <HeroBar className="h-4 w-56" />
            <HeroBar className="h-4 w-40" />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Purchase card (ProgramEnrollment) — same place and overlap as the real one */}
          <aside className="relative z-10 order-first mt-6 lg:order-none lg:col-start-3 lg:row-start-1 lg:-mt-64">
            <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-lg">
              <div className="aspect-video w-full bg-gray-200" />
              <div className="space-y-4 p-6">
                <Bar className="h-8 w-28 rounded-lg" />
                <Bar className="h-4 w-3/4" />
                <div className="h-11 w-full rounded-md bg-gray-200" />
                <div className="space-y-3 border-t border-gray-100 pt-4">
                  <Bar className="h-4 w-24" />
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="h-4 w-4 shrink-0 rounded-full bg-gray-200" />
                      <Bar className="h-3.5 w-2/3" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* Main column (ProgramDetailContent + ProgramVideos + reviews) */}
          <div className="space-y-8 lg:col-span-2 lg:col-start-1 lg:row-start-1 lg:pt-8">
            {/* What you'll learn */}
            <section className="space-y-4 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <Bar className="h-6 w-36 rounded-lg" />
              <div className="grid gap-3 sm:grid-cols-2">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="h-4 w-4 shrink-0 rounded-full bg-gray-200" />
                    <Bar className="h-3.5 w-4/5" />
                  </div>
                ))}
              </div>
            </section>

            {/* About the program */}
            <section className="space-y-3 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <Bar className="h-6 w-32 rounded-lg" />
              <Bar className="h-4 w-full" />
              <Bar className="h-4 w-11/12" />
              <Bar className="h-4 w-3/5" />
            </section>

            {/* Curriculum */}
            <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
              <div className="space-y-2 p-6">
                <Bar className="h-6 w-36 rounded-lg" />
                <Bar className="h-3.5 w-28" />
              </div>
              <div className="divide-y divide-gray-100 border-t border-gray-100">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-center gap-3 px-6 py-4">
                    <div className="h-8 w-8 shrink-0 rounded-full bg-gray-200" />
                    <div className="flex-1 space-y-2">
                      <Bar className="h-4 w-1/2" />
                      <Bar className="h-3 w-16" />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Reviews */}
            <section className="space-y-4 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <Bar className="h-6 w-28 rounded-lg" />
              <div className="flex gap-6">
                <div className="h-20 w-24 rounded-xl bg-gray-200" />
                <div className="flex-1 space-y-2.5">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Bar key={i} className="h-2.5 w-full" />
                  ))}
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
