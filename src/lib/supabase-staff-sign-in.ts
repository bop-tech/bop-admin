import { createServerClient, type SetAllCookies } from "@supabase/ssr";

type CookieToRead = { name: string; value: string };

/**
 * Supabase client for the staff member's own session, kept in cookies. Used only for signing in
 * and checking who someone is. Make a new one for every request, never share one.
 */
export function staffSignInClient(cookies: { getAll: () => CookieToRead[]; setAll: SetAllCookies }) {
  const url = process.env.SUPABASE_URL;
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) throw new Error("Supabase is not configured: set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (see .env.example).");
  return createServerClient(url, publishableKey, {
    cookies,
    // Only the server uses the session, so page scripts don't get to read it.
    cookieOptions: { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/" },
  });
}
