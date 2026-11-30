import "server-only";

import { createHmac } from "node:crypto";

/**
 * Signs unsubscribe links: `<presignup id>.<signature>`. bop-web verifies them with the same
 * EMAIL_UNSUBSCRIBE_SECRET (see bop-web/src/lib/unsubscribe.ts), so links can't be forged.
 */

export const SITE_URL = "https://www.bop.global";

export function unsubscribeToken(id: string) {
  const secret = process.env.EMAIL_UNSUBSCRIBE_SECRET;
  if (!secret) throw new Error("EMAIL_UNSUBSCRIBE_SECRET is not set.");
  return `${id}.${createHmac("sha256", secret).update(`unsubscribe:${id}`).digest("base64url")}`;
}

/** Page where a person confirms with a button (linked in the email footer). */
export function unsubscribePageUrl(id: string) {
  return `${SITE_URL}/unsubscribe?t=${unsubscribeToken(id)}`;
}

/** One-click endpoint for mail apps' own "Unsubscribe" button (List-Unsubscribe header, RFC 8058). */
export function unsubscribeOneClickUrl(id: string) {
  return `${SITE_URL}/api/unsubscribe?t=${unsubscribeToken(id)}`;
}
