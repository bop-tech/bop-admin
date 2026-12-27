"use server";

import { revalidatePath } from "next/cache";
import { database } from "@/lib/supabase-database-for-server-only";
import { requireEditor } from "@/lib/dal";
import { PRESIGNUPS } from "@/lib/signups";
import { COUNTRIES } from "@/lib/countries";
import { AGE_RANGES, INTERESTS, LEGACY_INTERESTS, MAX_BASED_LENGTH, MAX_NAME_LENGTH, MAX_OTHER_LENGTH, SEXES, MODES, groupsFor, type Mode } from "@/lib/presignup-options";

export type ActionResult = { ok: true } | { ok: false; error: string };

/** IDs are SHA-256 hashes of the email (see bop-web's presignup action). */
const ID_RE = /^[a-f0-9]{64}$/;

type EditInput = {
  firstName: string;
  mode: Mode;
  interests: string[];
  interestOtherBusiness: string;
  interestOtherPleasure: string;
  nationality: string;
  based: string;
  sex: string;
  ageRange: string;
};

const cleanOther = (v: unknown) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim() : "");

function validate(raw: unknown): EditInput | string {
  if (!raw || typeof raw !== "object") return "Invalid data.";
  const r = raw as Record<string, unknown>;
  const firstName = typeof r.firstName === "string" ? r.firstName.trim() : "";
  if (!firstName) return "Name is required.";
  if (firstName.length > MAX_NAME_LENGTH) return `Name must be ${MAX_NAME_LENGTH} characters or fewer.`;
  const mode = r.mode as Mode;
  if (!MODES.some((m) => m.value === mode)) return "Choose Business, Pleasure or Both.";
  const allowed = new Set([...groupsFor(mode).flatMap((g) => INTERESTS[g]), ...LEGACY_INTERESTS]);
  const interests = Array.isArray(r.interests) ? r.interests : [];
  const groups = groupsFor(mode);
  // "Other" only for the groups that match the mode.
  const interestOtherBusiness = groups.includes("b") ? cleanOther(r.otherBusiness) : "";
  const interestOtherPleasure = groups.includes("p") ? cleanOther(r.otherPleasure) : "";
  if (interestOtherBusiness.length > MAX_OTHER_LENGTH || interestOtherPleasure.length > MAX_OTHER_LENGTH)
    return `“Other” must be ${MAX_OTHER_LENGTH} characters or fewer.`;
  if (interests.length < 1 && !interestOtherBusiness && !interestOtherPleasure) return "Pick at least one interest or fill in “Other”.";
  if (new Set(interests).size !== interests.length || !interests.every((v): v is string => typeof v === "string" && allowed.has(v)))
    return "Pick interests that match the chosen mode.";
  // Nationality, based, sex and age range can stay blank: sign-ups before 6 Dec 2026 don't have them.
  const pick = (v: unknown) => (typeof v === "string" ? v : "");
  const nationality = pick(r.nationality), sex = pick(r.sex), ageRange = pick(r.ageRange);
  if (nationality && !Object.hasOwn(COUNTRIES, nationality)) return "Choose a nationality from the list.";
  const based = cleanOther(r.based);
  if (based.length > MAX_BASED_LENGTH) return `“Based” must be ${MAX_BASED_LENGTH} characters or fewer.`;
  if (sex && !SEXES.includes(sex)) return "Choose a sex from the list.";
  if (ageRange && !AGE_RANGES.includes(ageRange)) return "Choose an age range from the list.";
  return { firstName, mode, interests: interests as string[], interestOtherBusiness, interestOtherPleasure, nationality, based, sex, ageRange };
}

export async function updateSignup(id: unknown, raw: unknown): Promise<ActionResult> {
  try {
    const user = await requireEditor();
    if (typeof id !== "string" || !ID_RE.test(id)) return { ok: false, error: "Unknown sign-up." };
    const input = validate(raw);
    if (typeof input === "string") return { ok: false, error: input };
    const { data, error } = await database()
      .from(PRESIGNUPS)
      .update({
        first_name: input.firstName,
        mode: input.mode,
        interests: input.interests,
        interest_other_business: input.interestOtherBusiness,
        interest_other_pleasure: input.interestOtherPleasure,
        nationality: input.nationality,
        based: input.based,
        sex: input.sex,
        age_range: input.ageRange,
        updated_at: new Date().toISOString(),
        last_edited_by: user.email,
      })
      .eq("id", id)
      .select("id");
    if (error) throw error;
    if (data.length === 0) return { ok: false, error: "This sign-up no longer exists." };
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    console.error("[admin] updateSignup failed", err);
    return { ok: false, error: err instanceof Error && /editor|signed in/i.test(err.message) ? err.message : "Couldn’t save. Please try again." };
  }
}

export async function deleteSignup(id: unknown): Promise<ActionResult> {
  try {
    const user = await requireEditor();
    if (typeof id !== "string" || !ID_RE.test(id)) return { ok: false, error: "Unknown sign-up." };
    const { error } = await database().from(PRESIGNUPS).delete().eq("id", id);
    if (error) throw error;
    console.info(`[admin] ${user.email} deleted presignup ${id}`);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    console.error("[admin] deleteSignup failed", err);
    return { ok: false, error: err instanceof Error && /editor|signed in/i.test(err.message) ? err.message : "Couldn’t delete. Please try again." };
  }
}
