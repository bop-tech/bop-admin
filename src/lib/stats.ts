import { AREAS, INTERESTS, MODES } from "@/lib/presignup-options";

/** Dashboard numbers, computed from the list of sign-ups. Days are counted in Seoul time. */

export const TIME_ZONE = "Asia/Seoul";
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }); // → YYYY-MM-DD

export function seoulDay(date: Date) {
  return dayKey.format(date);
}

export type Count = { key: string; label: string; count: number };

type Row = { mode: string; interests: string[]; area: string; createdAt: string | null };

export function computeStats(rows: Row[], now = new Date(), days = 30) {
  const today = seoulDay(now);

  // The last `days` calendar days in Seoul, oldest first.
  const daily: { day: string; count: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    daily.push({ day: seoulDay(new Date(now.getTime() - i * 86_400_000)), count: 0 });
  }
  const dailyIndex = new Map(daily.map((d, i) => [d.day, i]));
  const last7 = new Set(daily.slice(-7).map((d) => d.day));

  let todayCount = 0;
  let weekCount = 0;
  const byMode = new Map<string, number>();
  const byInterest = new Map<string, number>();
  const byArea = new Map<string, number>();

  for (const r of rows) {
    if (r.createdAt) {
      const day = seoulDay(new Date(r.createdAt));
      const i = dailyIndex.get(day);
      if (i !== undefined) daily[i].count++;
      if (day === today) todayCount++;
      if (last7.has(day)) weekCount++;
    }
    byMode.set(r.mode, (byMode.get(r.mode) ?? 0) + 1);
    for (const v of r.interests) byInterest.set(v, (byInterest.get(v) ?? 0) + 1);
    if (r.area) byArea.set(r.area, (byArea.get(r.area) ?? 0) + 1);
  }

  // Modes keep a fixed order (colour follows the mode, never its rank).
  const modes: Count[] = MODES.map((m) => ({ key: m.value, label: m.label, count: byMode.get(m.value) ?? 0 }));
  const sortDesc = (a: Count, b: Count) => b.count - a.count || a.label.localeCompare(b.label);
  const interests: (Count & { group: "b" | "p" })[] = [...INTERESTS.b, ...INTERESTS.p]
    .map((v) => ({ key: v, label: v, count: byInterest.get(v) ?? 0, group: INTERESTS.b.includes(v) ? ("b" as const) : ("p" as const) }))
    .sort(sortDesc);
  const areas: Count[] = AREAS.map((v) => ({ key: v, label: v, count: byArea.get(v) ?? 0 })).sort(sortDesc);

  return { total: rows.length, today: todayCount, last7: weekCount, daily, modes, interests, areas };
}

export type Stats = ReturnType<typeof computeStats>;
