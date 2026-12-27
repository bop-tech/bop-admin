"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ALLOWED_DOMAIN } from "@/lib/access";
import { currentVisitorSignIn } from "@/lib/dal";

/** Send the visitor to Google. They come back to /auth/callback, which checks who they are. */
export async function signInWithGoogle() {
  const origin = (await headers()).get("origin");
  const supabase = await currentVisitorSignIn();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback`,
      // Show only bop.global accounts in Google's picker (a hint; the callback enforces it).
      queryParams: { hd: ALLOWED_DOMAIN, prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    console.error("[admin] couldn't start Google sign-in", error);
    redirect("/login?error=failed");
  }
  redirect(data.url);
}

export async function signOut() {
  const supabase = await currentVisitorSignIn();
  // "local": only this browser, not the person's other devices.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
