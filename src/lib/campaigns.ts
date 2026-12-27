import "server-only";

import { requireUser } from "@/lib/dal";
import { database } from "@/lib/supabase-database-for-server-only";
import { listSignups, type Signup } from "@/lib/signups";
import type { CampaignType } from "@/lib/email-template";

export const CAMPAIGNS = "email_campaigns";

/**
 * Emails to the waitlist may only go out once the privacy policy that names Resend is in effect
 * (published 2026-11-30, effective 2026-12-07 00:00 Seoul time; 7 days' notice).
 */
export const SENDING_STARTS = new Date("2026-12-07T00:00:00+09:00");

export function sendingIsOpen(now = new Date()) {
  return now.getTime() >= SENDING_STARTS.getTime();
}

/** Who may receive each kind of email. The database is the source of truth for consent and unsubscribes. */
export function isRecipient(r: Signup, type: CampaignType) {
  if (r.unsubscribedAt || !r.email) return false;
  return type === "news" ? r.marketingConsent === true : r.launchEmailAllowed;
}

export async function recipientsFor(type: CampaignType) {
  return (await listSignups()).filter((r) => isRecipient(r, type));
}

/** Promotional email may not be sent 21:00–08:00 Korea time without separate consent (정보통신망법 제50조). */
export function inQuietHours(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Seoul", hour: "2-digit", hourCycle: "h23" }).format(now));
  return hour >= 21 || hour < 8;
}

export type Campaign = {
  id: string;
  type: CampaignType;
  subject: string;
  status: "sending" | "sent" | "partial" | "failed";
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  createdBy: string;
  createdAt: string | null;
  finishedAt: string | null;
};

/** The 200 most recent campaigns, newest first. */
export async function listCampaigns(): Promise<Campaign[]> {
  await requireUser();
  const { data, error } = await database()
    .from(CAMPAIGNS)
    .select("id, type, subject, status, recipient_count, sent_count, failed_count, created_by, created_at, finished_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error("Couldn't read the sent emails.", { cause: error });
  return data.map((d) => ({
    id: d.id,
    type: d.type,
    subject: d.subject,
    status: d.status,
    recipientCount: d.recipient_count,
    sentCount: d.sent_count,
    failedCount: d.failed_count,
    createdBy: d.created_by,
    createdAt: d.created_at,
    finishedAt: d.finished_at,
  }));
}
