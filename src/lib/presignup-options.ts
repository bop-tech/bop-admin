/**
 * The pre-sign-up form's options. Mirrors bop-web/src/lib/presignup.ts — keep the two in
 * sync if the form's choices change (they are the values stored in Firestore).
 */

export type Mode = "business" | "pleasure" | "both";
export type Group = "b" | "p";

export const MODES: { value: Mode; label: string }[] = [
  { value: "business", label: "Business" },
  { value: "pleasure", label: "Pleasure" },
  { value: "both", label: "Both" },
];

export const INTERESTS: Record<Group, string[]> = {
  b: ["Startups", "Product & design", "Investing", "Marketing", "Tech & AI", "Career moves", "Freelancing", "Language exchange"],
  p: ["Running", "Cafés", "Food spots", "Live music", "Art & exhibitions", "Hiking", "Board games", "Photography"],
};

export const AREAS = [
  "Gangnam / Yeoksam",
  "Seongsu",
  "Hongdae / Hapjeong / Yeonnam",
  "Itaewon / Hannam",
  "Jongno / Euljiro",
  "Yeouido",
  "Jamsil / Songpa",
  "Somewhere else in Seoul",
  "Not in Seoul yet",
];

export const MAX_PICKS = 5;
export const MAX_NAME_LENGTH = 50;

export function modeLabel(mode: string) {
  return MODES.find((m) => m.value === mode)?.label ?? mode;
}

export function groupsFor(mode: Mode): Group[] {
  return mode === "both" ? ["b", "p"] : [mode === "business" ? "b" : "p"];
}
