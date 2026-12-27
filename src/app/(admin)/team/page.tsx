import type { Metadata } from "next";
import { Suspense } from "react";
import Skeleton from "@/components/Skeleton";
import { requireUser } from "@/lib/dal";
import { database } from "@/lib/supabase-database-for-server-only";
import { ADMIN_EDITORS } from "@/lib/access";
import TeamManager from "./TeamManager";

export const metadata: Metadata = { title: "Team" };

export default function TeamPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Team</h1>
        <p className="mt-1 max-w-2xl text-muted">
          Anyone with an <b className="text-ink">@bop.global</b> Google account can sign in and view. <b className="text-ink">Editors</b> can also
          edit and delete sign-ups, and manage this list.
        </p>
      </div>
      <Suspense fallback={<Skeleton rows={1} />}>
        <TeamData />
      </Suspense>
    </div>
  );
}

async function TeamData() {
  const user = await requireUser();
  const { data, error } = await database().from(ADMIN_EDITORS).select("email, added_by, added_at").order("email");
  if (error) throw new Error("Couldn't read the editor list.", { cause: error });
  const editors = data.map((d) => ({ email: d.email, addedBy: d.added_by, addedAt: d.added_at }));

  return <TeamManager editors={editors} me={user.email} canEdit={user.role === "editor"} />;
}
