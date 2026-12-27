"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { database } from "@/lib/supabase-database-for-server-only";
import { requireEditor } from "@/lib/dal";
import { CAMPAIGNS, inQuietHours, recipientsFor, sendingIsOpen } from "@/lib/campaigns";
import { BODY_MAX, HEADLINE_MAX, SUBJECT_MAX, finalSubject, renderEmail, validImageUrl, type CampaignType, type Draft } from "@/lib/email-template";
import { BATCH_SIZE, sendBatch, type OutgoingEmail } from "@/lib/resend";
import { unsubscribeOneClickUrl, unsubscribePageUrl } from "@/lib/unsubscribe-token";

export type SendResult = { ok: true; sent: number; failed: number } | { ok: false; error: string };

/** A pre-sign-up ID that never exists, so test emails carry a real-looking but harmless unsubscribe link. */
const TEST_ID = "0".repeat(64);
const PAUSE_MS = 600; // stay under Resend's API rate limit between batches

function parseDraft(raw: unknown): Draft | string {
  if (!raw || typeof raw !== "object") return "Invalid email.";
  const r = raw as Record<string, unknown>;
  const type = r.type as CampaignType;
  if (type !== "launch" && type !== "news") return "Choose the kind of email.";
  const subject = typeof r.subject === "string" ? r.subject.trim() : "";
  const headline = typeof r.headline === "string" ? r.headline.trim() : "";
  const body = typeof r.body === "string" ? r.body.trim() : "";
  const imageUrl = typeof r.imageUrl === "string" ? r.imageUrl.trim() : "";
  if (!subject) return "Add a subject.";
  if (subject.length > SUBJECT_MAX) return `Keep the subject under ${SUBJECT_MAX} characters.`;
  if (!headline) return "Add a headline.";
  if (headline.length > HEADLINE_MAX) return `Keep the headline under ${HEADLINE_MAX} characters.`;
  if (!body) return "Write a message.";
  if (body.length > BODY_MAX) return "The message is too long.";
  if (!validImageUrl(imageUrl)) return "The image must be a link starting with https:// (embedded images don’t show in Gmail).";
  return { type, subject, headline, body, imageUrl };
}

const failure = (err: unknown, fallback: string): SendResult => {
  console.error("[admin] email action failed", err);
  const msg = err instanceof Error ? err.message : "";
  return { ok: false, error: /editor|signed in|RESEND_API_KEY|EMAIL_UNSUBSCRIBE_SECRET/.test(msg) ? msg : fallback };
};

/** Send the draft only to the signed-in editor, marked [TEST]. Allowed any time. */
export async function sendTestEmail(raw: unknown): Promise<SendResult> {
  try {
    const user = await requireEditor();
    const draft = parseDraft(raw);
    if (typeof draft === "string") return { ok: false, error: draft };
    const email = renderEmail({ ...draft, firstName: user.name.split(" ")[0], unsubscribeUrl: unsubscribePageUrl(TEST_ID) });
    const result = await sendBatch([{ to: user.email, ...email, subject: `[TEST] ${email.subject}` }], `test-${randomUUID()}`);
    if (!result.ok) return { ok: false, error: `Resend refused the email: ${result.error}` };
    return { ok: true, sent: 1, failed: 0 };
  } catch (err) {
    return failure(err, "Couldn’t send the test email.");
  }
}

async function updateCampaign(id: string, changes: Record<string, unknown>) {
  const { error } = await database().from(CAMPAIGNS).update(changes).eq("id", id);
  if (error) throw error;
}

/**
 * Send the draft to everyone eligible for its type. `confirmCount` must equal the recipient count
 * the editor saw and typed, so a send can't go to a different-sized list than they approved.
 */
export async function sendCampaign(raw: unknown, confirmCount: unknown): Promise<SendResult> {
  try {
    const user = await requireEditor();
    const draft = parseDraft(raw);
    if (typeof draft === "string") return { ok: false, error: draft };
    if (!sendingIsOpen())
      return { ok: false, error: "Sending to the waitlist opens on 7 Dec 2026 (00:00 Seoul), when the updated privacy policy takes effect. Test emails work now." };
    if (draft.type === "news" && inQuietHours())
      return { ok: false, error: "Promotional emails can’t be sent between 21:00 and 08:00 Seoul time. Please send after 08:00." };

    const recipients = await recipientsFor(draft.type);
    if (recipients.length === 0) return { ok: false, error: "There’s nobody to send this to yet." };
    if (confirmCount !== recipients.length)
      return { ok: false, error: `The list changed: it now has ${recipients.length} recipients. Check the number and confirm again.` };

    const campaignId = randomUUID();
    const { error: insertError } = await database().from(CAMPAIGNS).insert({
      id: campaignId,
      type: draft.type,
      subject: finalSubject(draft.type, draft.subject),
      headline: draft.headline,
      body: draft.body,
      image_url: draft.imageUrl,
      status: "sending",
      recipient_count: recipients.length,
      created_by: user.email,
    });
    if (insertError) throw insertError;

    let sent = 0;
    let failed = 0;
    const errors: string[] = [];
    for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
      const batch: OutgoingEmail[] = recipients.slice(i, i + BATCH_SIZE).map((r) => {
        const email = renderEmail({ ...draft, firstName: r.firstName, unsubscribeUrl: unsubscribePageUrl(r.id) });
        return {
          to: r.email,
          ...email,
          headers: {
            "List-Unsubscribe": `<${unsubscribeOneClickUrl(r.id)}>, <mailto:tech@bop.global?subject=unsubscribe>`,
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
        };
      });
      const result = await sendBatch(batch, `${campaignId}-${i / BATCH_SIZE}`).catch((err: Error) => ({ ok: false as const, error: err.message }));
      if (result.ok) sent += batch.length;
      else {
        failed += batch.length;
        if (errors.length < 5) errors.push(result.error);
      }
      await updateCampaign(campaignId, { sent_count: sent, failed_count: failed });
      if (i + BATCH_SIZE < recipients.length) await new Promise((r) => setTimeout(r, PAUSE_MS));
    }

    await updateCampaign(campaignId, {
      status: failed === 0 ? "sent" : sent === 0 ? "failed" : "partial",
      errors,
      finished_at: new Date().toISOString(),
    });
    revalidatePath("/emails");
    return failed === 0 ? { ok: true, sent, failed } : { ok: false, error: `Sent ${sent}, failed ${failed}. ${errors[0] ?? ""}` };
  } catch (err) {
    return failure(err, "Sending failed. Check the history below before trying again.");
  }
}
