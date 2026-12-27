/** Who may use the admin console. Shared by server code only (no secrets here). */

export const ALLOWED_DOMAIN = "bop.global";

/** Table of people who may change data (lowercase emails). */
export const ADMIN_EDITORS = "admin_editors";

export type Role = "viewer" | "editor";

export function isCompanyEmail(email: string | undefined | null): email is string {
  return !!email && email.toLowerCase().endsWith(`@${ALLOWED_DOMAIN}`);
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}
