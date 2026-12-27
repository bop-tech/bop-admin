import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/dal";
import GoogleSignIn from "./GoogleSignIn";

export const metadata: Metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  failed: "Sign-in failed. Please try again.",
  "not-company-account": "Only @bop.global Google accounts can use the admin console.",
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <div className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-[0_20px_60px_-30px_rgba(0,0,0,.35)]">
        <div className="mb-6 flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-[linear-gradient(90deg,var(--business)_50%,var(--pleasure)_50%)]" />
          <span className="text-sm font-semibold text-muted">BoP Admin</span>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-2 text-[15px] text-muted">Use your @bop.global Google account.</p>
        <GoogleSignIn />
        <p role="alert" className="mt-4 min-h-5 text-sm text-[#a8233f]">
          <Suspense fallback={null}>
            <SignInError searchParams={searchParams} />
          </Suspense>
        </p>
      </div>
    </main>
  );
}

/** Why the last try didn't work; /auth/callback adds ?error=… to the address. */
async function SignInError({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { error } = await searchParams;
  return typeof error === "string" && Object.hasOwn(ERRORS, error) ? ERRORS[error] : null;
}

/** Already signed in? Go straight to the dashboard. */
async function RedirectIfSignedIn() {
  if (await getCurrentUser()) redirect("/");
  return null;
}
