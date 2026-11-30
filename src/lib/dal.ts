import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getAuth } from "firebase-admin/auth";
import { adminApp, firestore } from "@/lib/firebase-admin";
import { ADMIN_USERS, isCompanyEmail, normalizeEmail, type Role } from "@/lib/access";

/**
 * Data Access Layer: the single place that decides who the visitor is.
 * Every page, server action and route handler calls requireUser()/requireEditor()
 * before touching data, so an auth check can't be forgotten on one screen.
 */

export const SESSION_COOKIE = "__session";
export const SESSION_DAYS = 5;

export type AdminUser = { uid: string; email: string; name: string; picture?: string; role: Role };

/** The signed-in staff member, or null. Memoised per request. */
export const getCurrentUser = cache(async (): Promise<AdminUser | null> => {
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!cookie) return null;
  // Verify only for a real request, never in a background prefetch: verification checks
  // the token against the current time and Firebase's revocation list.
  await connection();
  try {
    // checkRevoked: a disabled/removed Google account loses access immediately.
    const decoded = await getAuth(adminApp()).verifySessionCookie(cookie, true);
    if (!decoded.email_verified || !isCompanyEmail(decoded.email)) return null;
    const email = normalizeEmail(decoded.email);
    const roleDoc = await firestore().collection(ADMIN_USERS).doc(email).get();
    const role: Role = roleDoc.exists && roleDoc.get("role") === "editor" ? "editor" : "viewer";
    return {
      uid: decoded.uid,
      email,
      name: (decoded.name as string | undefined) ?? email.split("@")[0],
      picture: decoded.picture,
      role,
    };
  } catch {
    return null; // expired, revoked or tampered cookie
  }
});

/** For pages: send anyone not signed in to /login. */
export async function requireUser(): Promise<AdminUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** For server actions that change data. Throws instead of redirecting. */
export async function requireEditor(): Promise<AdminUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not signed in.");
  if (user.role !== "editor") throw new Error("Only editors can make changes.");
  return user;
}
