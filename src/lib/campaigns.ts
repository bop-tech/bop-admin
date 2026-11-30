import "server-only";

import type { Timestamp } from "firebase-admin/firestore";
import { firestore } from "@/lib/firebase-admin";
import { requireUser } from "@/lib/dal";
import { listSignups, type Signup } from "@/lib/signups";
import type { CampaignType } from "@/lib/email-template";

export const CAMPAIGNS = "emailCampaigns";

/**
 * Emails to the waitlist may only go out once the privacy policy that names Resend is in effect
 * (published 2026-11-30, effective 2026-12-07 00:00 Seoul time; 7 days' notice).
 */
export const SENDING_STARTS = new Date("2026-12-07T00:00:00+09:00");

export function sendingIsOpen(now = new Date()) {
  return now.getTime() >= SENDING_STARTS.getTime();
}

/** Who may receive each kind of email. Firestore is the source of truth for consent and unsubscribes. */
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

const iso = (t: unknown) => (t && typeof (t as Timestamp).toDate === "function" ? (t as Timestamp).toDate().toISOString() : null);

export async function listCampaigns(): Promise<Campaign[]> {
  await requireUser();
  const snap = await firestore().collection(CAMPAIGNS).get();
  return snap.docs
    .map((d) => {
      const x = d.data();
      return {
        id: d.id,
        type: x.type,
        subject: x.subject ?? "",
        status: x.status,
        recipientCount: x.recipientCount ?? 0,
        sentCount: x.sentCount ?? 0,
        failedCount: x.failedCount ?? 0,
        createdBy: x.createdBy ?? "",
        createdAt: iso(x.createdAt),
        finishedAt: iso(x.finishedAt),
      } satisfies Campaign;
    })
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}
