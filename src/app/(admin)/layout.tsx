import { Suspense } from "react";
import { getCurrentUser } from "@/lib/dal";
import { signOut } from "@/app/actions/auth";
import NavLinks from "@/components/NavLinks";

/**
 * Shell for the signed-in pages. The header frame is static; the user menu reads the
 * session, so it streams in behind <Suspense>. Each page and action does its own access
 * check through the DAL (layouts don't re-run on navigation).
 */
export default function AdminLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-[linear-gradient(90deg,var(--business)_50%,var(--pleasure)_50%)]" />
            <span className="font-bold tracking-tight">BoP Admin</span>
          </div>
          <NavLinks />
          <Suspense fallback={null}>
            <UserMenu />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}

async function UserMenu() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <div className="ml-auto flex items-center gap-3">
      <div className="hidden text-right leading-tight sm:block">
        <div className="text-sm font-semibold">{user.name}</div>
        <div className="text-xs text-muted">{user.role === "editor" ? "Editor" : "Viewer"}</div>
      </div>
      <form action={signOut}>
        <button className="rounded-full border border-line px-3 py-1.5 text-sm font-semibold hover:bg-paper">Sign out</button>
      </form>
    </div>
  );
}
