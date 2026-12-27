import { NextResponse, type NextRequest } from "next/server";
import { staffSignInClient } from "@/lib/supabase-staff-sign-in";

/**
 * Keeps staff signed in: Supabase sessions need renewing about every hour, and pages can't save
 * the renewed cookies themselves. This is not the access check; that's src/lib/dal.ts.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = staffSignInClient({
    getAll: () => request.cookies.getAll(),
    setAll: (cookiesToSet, headers) => {
      // To the page being rendered now…
      cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
      response = NextResponse.next({ request });
      // …and to the browser, with headers that stop anyone else being served this session.
      cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
    },
  });
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|auth/callback|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
