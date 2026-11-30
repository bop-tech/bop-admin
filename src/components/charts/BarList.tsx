type Item = { key: string; label: string; count: number; color: string };

/**
 * Horizontal bars, one per category, each directly labelled with its name and value
 * (so colour is never the only cue). Bars grow from a shared left baseline.
 */
export default function BarList({ items, total }: { items: Item[]; total: number }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <ul className="space-y-2.5">
      {items.map((i) => {
        const pct = total ? Math.round((i.count / total) * 100) : 0;
        return (
          <li
            key={i.key}
            className="group grid grid-cols-[minmax(0,11rem)_1fr] items-center gap-3 rounded-md text-sm"
            title={`${i.label}: ${i.count.toLocaleString()} (${pct}% of sign-ups)`}
          >
            <span className="truncate text-ink">{i.label}</span>
            <span className="flex items-center gap-2">
              <span
                className="block h-4 max-w-full rounded-r-[4px] transition-opacity group-hover:opacity-80"
                style={{ width: i.count ? `max(${(i.count / max) * 85}%, 3px)` : 0, background: i.color }}
              />
              <span className="shrink-0 tabular-nums text-muted">
                <b className="font-semibold text-ink">{i.count.toLocaleString()}</b> · {pct}%
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
