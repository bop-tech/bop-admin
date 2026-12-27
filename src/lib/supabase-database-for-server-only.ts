import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * The database, opened with the secret key. It can read and change everything, so the
 * access checks in dal.ts are what protect the data: call requireUser()/requireEditor() first.
 * It has nothing to do with who is signed in (see supabase-staff-sign-in.ts for that).
 */

let client: SupabaseClient | undefined;

export function database(): SupabaseClient {
  if (!client) {
    const url = process.env.SUPABASE_URL;
    const secretKey = process.env.SUPABASE_SECRET_KEY;
    if (!url || !secretKey) throw new Error("Supabase is not configured: set SUPABASE_URL and SUPABASE_SECRET_KEY (see .env.example).");
    client = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  }
  return client;
}
