"use server";

import { revalidatePath } from "next/cache";
import { database } from "@/lib/supabase-database-for-server-only";
import { requireEditor } from "@/lib/dal";
import { ADMIN_EDITORS, isCompanyEmail, normalizeEmail } from "@/lib/access";
import type { ActionResult } from "@/app/actions/signups";

const EMAIL_RE = /^[^\s@]+@[^\s@]+$/;

function failure(err: unknown, fallback: string): ActionResult {
  console.error("[admin] team action failed", err);
  return { ok: false, error: err instanceof Error && /editor|signed in/i.test(err.message) ? err.message : fallback };
}

export async function addEditor(rawEmail: unknown): Promise<ActionResult> {
  try {
    const user = await requireEditor();
    if (typeof rawEmail !== "string") return { ok: false, error: "Enter an email address." };
    const email = normalizeEmail(rawEmail);
    if (!EMAIL_RE.test(email) || !isCompanyEmail(email)) return { ok: false, error: "Editors must have an @bop.global email." };
    const { error } = await database().from(ADMIN_EDITORS).upsert({ email, added_by: user.email, added_at: new Date().toISOString() });
    if (error) throw error;
    revalidatePath("/team");
    return { ok: true };
  } catch (err) {
    return failure(err, "Couldn’t add the editor. Please try again.");
  }
}

export async function removeEditor(rawEmail: unknown): Promise<ActionResult> {
  try {
    const user = await requireEditor();
    if (typeof rawEmail !== "string") return { ok: false, error: "Unknown editor." };
    const email = normalizeEmail(rawEmail);
    if (email === user.email) return { ok: false, error: "You can’t remove yourself. Ask another editor to do it." };
    // Counting and removing happen together in the database, so two people can't remove each other at once.
    const { data: removed, error } = await database().rpc("remove_admin_editor_unless_last", { editor_email: email });
    if (error) throw error;
    if (!removed) return { ok: false, error: "There must always be at least one editor." };
    revalidatePath("/team");
    return { ok: true };
  } catch (err) {
    return failure(err, "Couldn’t remove the editor. Please try again.");
  }
}
