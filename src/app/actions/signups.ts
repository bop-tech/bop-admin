"use server";

import { revalidatePath } from "next/cache";
import { FieldValue } from "firebase-admin/firestore";
import { firestore } from "@/lib/firebase-admin";
import { requireEditor } from "@/lib/dal";
import { PRESIGNUPS } from "@/lib/signups";
import { AREAS, INTERESTS, MAX_NAME_LENGTH, MAX_PICKS, MODES, groupsFor, type Mode } from "@/lib/presignup-options";

export type ActionResult = { ok: true } | { ok: false; error: string };

/** Document IDs are SHA-256 hashes of the email (see bop-web's presignup action). */
const ID_RE = /^[a-f0-9]{64}$/;

type EditInput = { firstName: string; mode: Mode; interests: string[]; area: string };

function validate(raw: unknown): EditInput | string {
  if (!raw || typeof raw !== "object") return "Invalid data.";
  const r = raw as Record<string, unknown>;
  const firstName = typeof r.firstName === "string" ? r.firstName.trim() : "";
  if (!firstName) return "First name is required.";
  if (firstName.length > MAX_NAME_LENGTH) return `First name must be ${MAX_NAME_LENGTH} characters or fewer.`;
  const mode = r.mode as Mode;
  if (!MODES.some((m) => m.value === mode)) return "Choose Business, Pleasure or Both.";
  const allowed = new Set(groupsFor(mode).flatMap((g) => INTERESTS[g]));
  const interests = Array.isArray(r.interests) ? r.interests : [];
  if (
    interests.length < 1 ||
    interests.length > MAX_PICKS ||
    new Set(interests).size !== interests.length ||
    !interests.every((v): v is string => typeof v === "string" && allowed.has(v))
  )
    return `Pick 1–${MAX_PICKS} interests that match the chosen mode.`;
  if (typeof r.area !== "string" || !AREAS.includes(r.area)) return "Choose an area from the list.";
  return { firstName, mode, interests: interests as string[], area: r.area };
}

export async function updateSignup(id: unknown, raw: unknown): Promise<ActionResult> {
  try {
    const user = await requireEditor();
    if (typeof id !== "string" || !ID_RE.test(id)) return { ok: false, error: "Unknown sign-up." };
    const input = validate(raw);
    if (typeof input === "string") return { ok: false, error: input };
    await firestore()
      .collection(PRESIGNUPS)
      .doc(id)
      .update({ ...input, updatedAt: FieldValue.serverTimestamp(), lastEditedBy: user.email });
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
    await firestore().collection(PRESIGNUPS).doc(id).delete();
    console.info(`[admin] ${user.email} deleted presignup ${id}`);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    console.error("[admin] deleteSignup failed", err);
    return { ok: false, error: err instanceof Error && /editor|signed in/i.test(err.message) ? err.message : "Couldn’t delete. Please try again." };
  }
}
