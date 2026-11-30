"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "firebase-admin/auth";
import { adminApp } from "@/lib/firebase-admin";
import { isCompanyEmail } from "@/lib/access";
import { SESSION_COOKIE, SESSION_DAYS } from "@/lib/dal";

export type SignInResult = { ok: true } | { ok: false; error: string };

/**
 * Exchange a fresh Google sign-in (Firebase ID token) for an httpOnly session cookie.
 * Only verified @bop.global Google accounts are accepted.
 */
export async function signIn(idToken: unknown): Promise<SignInResult> {
  if (typeof idToken !== "string" || idToken.length > 8192) return { ok: false, error: "Sign-in failed. Please try again." };
  const auth = getAuth(adminApp());
  try {
    const decoded = await auth.verifyIdToken(idToken, true);
    if (decoded.firebase.sign_in_provider !== "google.com") {
      return { ok: false, error: "Please sign in with your Google account." };
    }
    if (!decoded.email_verified || !isCompanyEmail(decoded.email)) {
      return { ok: false, error: "Only @bop.global Google accounts can use the admin console." };
    }
    // Session cookies may only be minted from a recent sign-in.
    if (Date.now() / 1000 - decoded.auth_time > 5 * 60) {
      return { ok: false, error: "Your sign-in took too long. Please try again." };
    }
    const expiresIn = SESSION_DAYS * 24 * 60 * 60 * 1000;
    const sessionCookie = await auth.createSessionCookie(idToken, { expiresIn });
    (await cookies()).set(SESSION_COOKIE, sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: expiresIn / 1000,
    });
    return { ok: true };
  } catch (err) {
    console.error("[admin] sign-in failed", err);
    return { ok: false, error: "Sign-in failed. Please try again." };
  }
}

export async function signOut() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
