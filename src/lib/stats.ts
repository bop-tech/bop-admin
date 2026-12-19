import { AGE_RANGES, INTERESTS, MODES, SEXES, countryName } from "@/lib/presignup-options";

/** Dashboard numbers, computed from the list of sign-ups. Days are counted in Seoul time. */

export const TIME_ZONE = "Asia/Seoul";
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }); // → YYYY-MM-DD

export function seoulDay(date: Date) {
  return dayKey.format(date);
}

export type Count = { key: string; label: string; count: number };

type Row = { mode: string; interests: string[]; nationality: string; sex: string; ageRange: string; createdAt: string | null };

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
  const bySex = new Map<string, number>();
  const byAge = new Map<string, number>();
  const byNationality = new Map<string, number>();
  const add = (m: Map<string, number>, k: string) => k && m.set(k, (m.get(k) ?? 0) + 1);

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
    add(bySex, r.sex);
    add(byAge, r.ageRange);
    add(byNationality, r.nationality);
  }

  // Modes keep a fixed order (colour follows the mode, never its rank).
  const modes: Count[] = MODES.map((m) => ({ key: m.value, label: m.label, count: byMode.get(m.value) ?? 0 }));
  const sortDesc = (a: Count, b: Count) => b.count - a.count || a.label.localeCompare(b.label);
  const interests: (Count & { group: "b" | "p" })[] = [...INTERESTS.b, ...INTERESTS.p]
    .map((v) => ({ key: v, label: v, count: byInterest.get(v) ?? 0, group: INTERESTS.b.includes(v) ? ("b" as const) : ("p" as const) }))
    .sort(sortDesc);
  // Sex and age keep their natural order; nationalities are ranked (top 10).
  const sexes: Count[] = SEXES.map((v) => ({ key: v, label: v, count: bySex.get(v) ?? 0 }));
  const ages: Count[] = AGE_RANGES.map((v) => ({ key: v, label: v, count: byAge.get(v) ?? 0 }));
  const nationalities: Count[] = [...byNationality]
    .map(([k, count]) => ({ key: k, label: countryName(k), count }))
    .sort(sortDesc)
    .slice(0, 10);
  // These were added on 6 Dec 2026; earlier sign-ups don't have them.
  const withProfile = rows.filter((r) => r.sex).length;

  return { total: rows.length, today: todayCount, last7: weekCount, daily, modes, interests, sexes, ages, nationalities, withProfile };
}

export type Stats = ReturnType<typeof computeStats>;
