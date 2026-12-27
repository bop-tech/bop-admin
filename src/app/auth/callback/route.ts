import { redirect } from "next/navigation";
import { companyGoogleAccount, currentVisitorSignIn } from "@/lib/dal";

/** Google sends people back here. Only verified @bop.global Google accounts stay signed in. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  if (params.get("error") === "access_denied") redirect("/login"); // pressed Cancel at Google
  const code = params.get("code");
  if (!code) redirect("/login?error=failed");

  const supabase = await currentVisitorSignIn();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error("[admin] sign-in failed", error);
    redirect("/login?error=failed");
  }
  if (!companyGoogleAccount(data.user)) {
    await supabase.auth.signOut({ scope: "local" });
    redirect("/login?error=not-company-account");
  }
  redirect("/");
}
