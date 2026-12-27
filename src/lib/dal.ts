import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { User } from "@supabase/supabase-js";
import { ADMIN_EDITORS, isCompanyEmail, normalizeEmail, type Role } from "@/lib/access";
import { database } from "@/lib/supabase-database-for-server-only";
import { staffSignInClient } from "@/lib/supabase-staff-sign-in";

/**
 * Data Access Layer: the single place that decides who the visitor is.
 * Every page, server action and route handler calls requireUser()/requireEditor()
 * before touching data, so an auth check can't be forgotten on one screen.
 */

/** Staff sign in again after this many days, however active they are. */
const SESSION_DAYS = 5;

export type AdminUser = { uid: string; email: string; name: string; picture?: string; role: Role };

/** Supabase client for the current visitor's session, in pages, server actions and route handlers. */
export async function currentVisitorSignIn() {
  const cookieStore = await cookies();
  return staffSignInClient({
    getAll: () => cookieStore.getAll(),
    setAll: (cookiesToSet) => {
      try {
        cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
      } catch {
        // Pages can't save cookies while rendering; src/proxy.ts already saved the renewed ones.
      }
    },
  });
}

/**
 * The verified @bop.global Google account behind this user, or null.
 * BoP app users live in the same Supabase project, so being signed in is not enough. This reads
 * what Google confirmed, not the profile fields, which users can edit themselves.
 */
export function companyGoogleAccount(user: User) {
  const google = user.identities?.find((i) => i.provider === "google" && i.identity_data?.email_verified === true && isCompanyEmail(i.identity_data.email));
  if (!google?.identity_data) return null;
  const { email, full_name, avatar_url } = google.identity_data;
  const normalized = normalizeEmail(email);
  return {
    email: normalized,
    name: typeof full_name === "string" && full_name ? full_name : normalized.split("@")[0],
    picture: typeof avatar_url === "string" ? avatar_url : undefined,
  };
}

/** The signed-in staff member, or null. Memoised per request. */
export const getCurrentUser = cache(async (): Promise<AdminUser | null> => {
  const hasSession = (await cookies()).getAll().some((c) => c.name.startsWith("sb-"));
  if (!hasSession) return null;
  // Verify only for a real request, never in a background prefetch: verification checks
  // the session against the current time and Supabase's user list.
  await connection();
  const supabase = await currentVisitorSignIn();

  // When and how this session was started. "oauth" = Google; a password or phone session is refused.
  const { data: session } = await supabase.auth.getClaims();
  const googleSignIn = session?.claims.amr?.find((m) => typeof m === "object" && m.method === "oauth");
  if (!googleSignIn || typeof googleSignIn !== "object") return null;
  if (Date.now() / 1000 - googleSignIn.timestamp > SESSION_DAYS * 24 * 60 * 60) return null;

  // Asks Supabase itself, so a removed or banned user loses access immediately.
  const { data } = await supabase.auth.getUser();
  const account = data.user && companyGoogleAccount(data.user);
  if (!data.user || !account) return null;

  const { data: editor, error } = await database().from(ADMIN_EDITORS).select("email").eq("email", account.email).maybeSingle();
  if (error) console.error("[admin] couldn't read the editor list; treating as viewer", error);
  return { uid: data.user.id, ...account, role: editor ? "editor" : "viewer" };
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
