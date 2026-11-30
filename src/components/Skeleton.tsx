/** Placeholder shown while a page's data streams in. */
export default function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-32 animate-pulse rounded-2xl bg-white/70" />
      ))}
    </div>
  );
}
