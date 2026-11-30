"use client";

import { useState } from "react";

type Day = { day: string; count: number };

/**
 * Round the axis top up to a clean 1/2/5 × 10ⁿ step, ~4 gridlines.
 * Counts are whole numbers, so the step is never below 1 (fractional steps would round
 * to duplicate ticks like 0, 1, 1, 2 on small days).
 */
export function niceTicks(max: number) {
  if (max <= 0) return [0, 1];
  const rough = max / 4;
  const mag = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= rough) ?? mag * 10);
  const ticks: number[] = [];
  for (let v = 0; v < max + step; v += step) ticks.push(v);
  return ticks;
}

const fmtShort = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const fmtLong = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
// `day` is a Seoul calendar date (YYYY-MM-DD); format it as a plain date.
const asDate = (day: string) => new Date(`${day}T00:00:00Z`);

/** Sign-ups per day: one series, columns from a shared baseline, per-column hover/focus tooltip. */
export default function DailyColumns({ data }: { data: Day[] }) {
  const [active, setActive] = useState<number | null>(null);
  const ticks = niceTicks(Math.max(...data.map((d) => d.count)));
  const top = ticks[ticks.length - 1];
  const a = active === null ? null : data[active];

  return (
    <div className="relative">
      <div className="flex h-56">
        {/* y-axis labels */}
        <div className="relative w-8 shrink-0 text-right text-xs tabular-nums text-muted">
          {ticks.map((t) => (
            <span key={t} className="absolute right-2" style={{ bottom: `${(t / top) * 100}%`, transform: "translateY(50%)" }}>
              {t.toLocaleString()}
            </span>
          ))}
        </div>
        {/* plot */}
        <div className="relative flex-1" onPointerLeave={() => setActive(null)}>
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 h-px bg-grid" style={{ bottom: `${(t / top) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {data.map((d, i) => (
              <button
                key={d.day}
                type="button"
                aria-label={`${fmtLong.format(asDate(d.day))}: ${d.count} sign-up${d.count === 1 ? "" : "s"}`}
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                className="group flex h-full flex-1 cursor-default items-end justify-center outline-offset-0"
              >
                <span
                  className="block w-full max-w-6 rounded-t-[4px] bg-business transition-opacity group-hover:opacity-80"
                  style={{ height: d.count ? `max(${(d.count / top) * 100}%, 3px)` : 0, opacity: active !== null && active !== i ? 0.45 : 1 }}
                />
              </button>
            ))}
          </div>
          {a && active !== null && (
            <div
              role="status"
              className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-xl bg-ink px-3 py-2 text-white shadow-lg"
              style={{ left: `${((active + 0.5) / data.length) * 100}%` }}
            >
              <div className="text-base font-bold tabular-nums">{a.count.toLocaleString()}</div>
              <div className="text-xs text-white/70">{fmtLong.format(asDate(a.day))}</div>
            </div>
          )}
        </div>
      </div>
      {/* x-axis: first, middle, last day */}
      <div className="ml-8 mt-2 flex justify-between text-xs text-muted">
        {[0, Math.floor((data.length - 1) / 2), data.length - 1].map((i) => (
          <span key={i}>{fmtShort.format(asDate(data[i].day))}</span>
        ))}
      </div>
    </div>
  );
}
