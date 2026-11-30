"use server";

import { revalidatePath } from "next/cache";
import { FieldValue } from "firebase-admin/firestore";
import { firestore } from "@/lib/firebase-admin";
import { requireEditor } from "@/lib/dal";
import { ADMIN_USERS, isCompanyEmail, normalizeEmail } from "@/lib/access";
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
    await firestore()
      .collection(ADMIN_USERS)
      .doc(email)
      .set({ role: "editor", addedBy: user.email, addedAt: FieldValue.serverTimestamp() });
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
    const db = firestore();
    await db.runTransaction(async (tx) => {
      const editors = await tx.get(db.collection(ADMIN_USERS).where("role", "==", "editor"));
      if (editors.size <= 1) throw new Error("keep-one");
      tx.delete(db.collection(ADMIN_USERS).doc(email));
    });
    revalidatePath("/team");
    return { ok: true };
  } catch (err) {
    if (err instanceof Error && err.message === "keep-one") return { ok: false, error: "There must always be at least one editor." };
    return failure(err, "Couldn’t remove the editor. Please try again.");
  }
}
