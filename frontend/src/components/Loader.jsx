/** Skeleton loading card grid — clean loading state for the dashboard. */
export function SkeletonCard() {
  return (
    <div className="card relative overflow-hidden p-5">
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-black/5 to-transparent" />
      <div className="mb-4 h-5 w-2/3 rounded bg-black/5" />
      <div className="mb-2 h-3 w-1/3 rounded bg-black/5" />
      <div className="mb-5 h-2.5 w-full rounded-full bg-black/5" />
      <div className="flex gap-3">
        <div className="h-12 flex-1 rounded-lg bg-black/5" />
        <div className="h-12 flex-1 rounded-lg bg-black/5" />
      </div>
    </div>
  );
}

export function Spinner({ label = "Loading" }) {
  return (
    <div className="flex items-center gap-3 text-sm text-brand-navy/60">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-orange/30 border-t-brand-orange" />
      {label}…
    </div>
  );
}
