import "server-only";

/** Minimal client for Resend's HTTP API (https://resend.com/docs/api-reference). */

const API = "https://api.resend.com";
export const BATCH_SIZE = 100; // Resend's maximum per batch request

export type OutgoingEmail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
};

function config() {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is not set.");
  return {
    key,
    from: process.env.EMAIL_FROM || "BoP <hello@mail.bop.global>",
    replyTo: process.env.EMAIL_REPLY_TO || "tech@bop.global",
  };
}

/**
 * Send up to 100 emails in one request. The idempotency key makes a retried request for the same
 * batch a no-op on Resend's side, so a retry can't double-send.
 */
export async function sendBatch(emails: OutgoingEmail[], idempotencyKey: string): Promise<{ ok: true; ids: string[] } | { ok: false; error: string }> {
  const { key, from, replyTo } = config();
  const res = await fetch(`${API}/emails/batch`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
    body: JSON.stringify(
      emails.map((e) => ({ from, reply_to: replyTo, to: [e.to], subject: e.subject, html: e.html, text: e.text, headers: e.headers })),
    ),
  });
  const json = (await res.json().catch(() => ({}))) as { data?: { id: string }[]; message?: string; name?: string };
  if (!res.ok) return { ok: false, error: `${res.status} ${json.name ?? ""} ${json.message ?? ""}`.trim() };
  return { ok: true, ids: (json.data ?? []).map((d) => d.id) };
}
