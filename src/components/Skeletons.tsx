export function CatalogSkeleton() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Hero Skeleton */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 dark:border-white/10 dark:bg-neutral-950 sm:p-9">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1 space-y-3">
            <div className="shimmer h-6 w-44 rounded-full" />
            <div className="shimmer h-10 w-3/4 rounded-xl" />
            <div className="shimmer h-5 w-2/3 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:w-[440px]">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="shimmer h-20 rounded-2xl" />
            ))}
          </div>
        </div>
      </div>

      {/* Filter Bar Skeleton */}
      <div className="mt-9 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="shimmer h-9 w-24 rounded-xl" />
          ))}
        </div>
        <div className="flex gap-2">
          <div className="shimmer h-9 w-40 rounded-xl" />
          <div className="shimmer h-9 w-32 rounded-xl" />
        </div>
      </div>

      {/* Course Cards Grid Skeleton */}
      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-white/10 dark:bg-neutral-950"
          >
            <div className="shimmer aspect-video w-full" />
            <div className="space-y-2.5 p-4">
              <div className="shimmer h-3 w-24 rounded" />
              <div className="shimmer h-4 w-5/6 rounded" />
              <div className="shimmer h-4 w-2/3 rounded" />
              <div className="flex gap-3 pt-2">
                <div className="shimmer h-3 w-14 rounded" />
                <div className="shimmer h-3 w-12 rounded" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

export function StudioSkeleton() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col bg-slate-50 dark:bg-black">
      {/* Sub-header Skeleton */}
      <div className="border-b border-slate-200/80 bg-white px-4 py-3 dark:border-white/10 dark:bg-black sm:px-6">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="shimmer h-8 w-24 rounded-xl" />
            <div className="space-y-1.5">
              <div className="shimmer h-4 w-48 rounded" />
              <div className="shimmer h-3 w-32 rounded" />
            </div>
          </div>
          <div className="shimmer h-8 w-32 rounded-xl" />
        </div>
      </div>

      {/* Main Split Skeleton */}
      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col lg:flex-row">
        <div className="flex-1 space-y-4 p-4 sm:p-6">
          <div className="shimmer aspect-video w-full rounded-2xl" />
          <div className="shimmer h-12 w-full rounded-xl" />
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-white/10 dark:bg-neutral-950">
            <div className="space-y-2.5">
              <div className="shimmer h-4 w-40 rounded" />
              <div className="shimmer h-7 w-2/3 rounded-lg" />
              <div className="flex justify-between pt-3">
                <div className="shimmer h-8 w-36 rounded-xl" />
                <div className="shimmer h-8 w-44 rounded-xl" />
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar Skeleton */}
        <aside className="w-full shrink-0 border-t border-slate-200 bg-white p-3.5 dark:border-white/10 dark:bg-black lg:w-[376px] lg:border-l lg:border-t-0">
          <div className="shimmer h-9 w-full rounded-xl" />
          <div className="mt-2.5 flex gap-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="shimmer h-7 flex-1 rounded-lg" />
            ))}
          </div>
          <div className="mt-4 space-y-2.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="shimmer h-14 w-full rounded-xl" />
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

export function SearchResultsSkeleton() {
  return (
    <div className="space-y-2 py-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-xl px-3 py-2">
          <div className="shimmer h-5 w-5 shrink-0 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <div className="shimmer h-3.5 w-3/4 rounded" />
            <div className="shimmer h-2.5 w-1/3 rounded" />
          </div>
          <div className="shimmer h-5 w-12 rounded-md" />
        </div>
      ))}
    </div>
  );
}
