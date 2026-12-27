/**
 * The pre-sign-up form's options. Mirrors bop-web/src/lib/presignup.ts — keep the two in
 * sync if the form's choices change (they are the values stored in the database).
 */

import { COUNTRIES } from "@/lib/countries";

export type Mode = "business" | "pleasure" | "both";
export type Group = "b" | "p";

export const MODES: { value: Mode; label: string }[] = [
  { value: "business", label: "Business" },
  { value: "pleasure", label: "Pleasure" },
  { value: "both", label: "Both" },
];

export const INTERESTS: Record<Group, string[]> = {
  b: ["Startup", "Product & Design", "Investment", "Creative", "Engineering & AI", "Career", "Side projects", "Networking", "Medical", "Entertainment"],
  p: ["Running", "Cafe & Food", "Live Sports", "Music", "Arts & Exhibition", "Gaming", "Sports & Wellness", "Photography", "Language exchange", "Volunteer"],
};


export const MAX_NAME_LENGTH = 50;
/** Free-text "Other" interest under each group (same limit as the website form). */
export const MAX_OTHER_LENGTH = 60;
/** "Where are you mostly based?" (same limit as the website form). */
export const MAX_BASED_LENGTH = 60;

/**
 * Interest options used before the 6 Dec 2026 list. Older sign-ups may still have them;
 * the Edit dialog keeps them (and lets you untick them) but doesn't offer them for new picks.
 */
export const LEGACY_INTERESTS = [
  "Startups", "Product & design", "Investing", "Marketing", "Tech & AI", "Career moves", "Freelancing",
  "Cafés", "Food spots", "Live music", "Art & exhibitions", "Hiking", "Board games",
];

/** Sex and age range on the website form (stored as shown). Older sign-ups have none. */
export const SEXES = ["Male", "Female"];
export const AGE_RANGES = ["19~24", "25~29", "30~34", "35~39", "40~44", "45~49", "50~54", "55~59", "60 and above"];

/** English country name for a stored nationality code ("KR" → "South Korea"). */
export function countryName(code: string) {
  return COUNTRIES[code]?.[0] ?? code;
}

/** All countries in English, A→Z, for dropdowns. */
export const COUNTRY_OPTIONS = Object.entries(COUNTRIES)
  .map(([code, [en]]) => ({ code, name: en }))
  .sort((a, b) => a.name.localeCompare(b.name, "en"));

export function modeLabel(mode: string) {
  return MODES.find((m) => m.value === mode)?.label ?? mode;
}

export function groupsFor(mode: Mode): Group[] {
  return mode === "both" ? ["b", "p"] : [mode === "business" ? "b" : "p"];
}
