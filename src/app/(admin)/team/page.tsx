import type { Metadata } from "next";
import { Suspense } from "react";
import Skeleton from "@/components/Skeleton";
import type { Timestamp } from "firebase-admin/firestore";
import { requireUser } from "@/lib/dal";
import { firestore } from "@/lib/firebase-admin";
import { ADMIN_USERS } from "@/lib/access";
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
  const snap = await firestore().collection(ADMIN_USERS).where("role", "==", "editor").get();
  const editors = snap.docs
    .map((d) => ({
      email: d.id,
      addedBy: (d.get("addedBy") as string | undefined) ?? "",
      addedAt: (d.get("addedAt") as Timestamp | undefined)?.toDate().toISOString() ?? null,
    }))
    .sort((a, b) => a.email.localeCompare(b.email));

  return <TeamManager editors={editors} me={user.email} canEdit={user.role === "editor"} />;
}
