export default function AppLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading content…</span>

      {/* Header skeleton */}
      <div className="flex items-end justify-between">
        <div className="space-y-2">
          <div className="skeleton h-8 w-64" />
          <div className="skeleton h-4 w-96 max-w-full" />
        </div>
        <div className="skeleton h-10 w-28" />
      </div>

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="panel p-5">
            <div className="skeleton h-3 w-24" />
            <div className="skeleton mt-3 h-9 w-16" />
            <div className="skeleton mt-2 h-3 w-20" />
          </div>
        ))}
      </div>

      {/* Content panels */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="panel p-6 lg:col-span-2">
          <div className="skeleton h-4 w-40" />
          <div className="mt-5 space-y-4">
            <div className="skeleton h-3 w-full" />
            <div className="skeleton h-3 w-4/5" />
            <div className="skeleton h-3 w-3/5" />
          </div>
        </div>
        <div className="panel p-6">
          <div className="skeleton h-4 w-36" />
          <div className="mt-4 space-y-3">
            <div className="skeleton h-10 w-full" />
            <div className="skeleton h-10 w-full" />
            <div className="skeleton h-10 w-2/3" />
          </div>
        </div>
      </div>
    </div>
  );
}
