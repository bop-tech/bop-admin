import type { Metadata } from "next";
import { Suspense } from "react";
import Skeleton from "@/components/Skeleton";
import { requireUser } from "@/lib/dal";
import { listSignups } from "@/lib/signups";
import SignupsTable from "./SignupsTable";

export const metadata: Metadata = { title: "Sign-ups" };

export default function SignupsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Sign-ups</h1>
        <p className="mt-1 text-muted">Everyone who pre-signed up on bop.global, newest first.</p>
      </div>
      <Suspense fallback={<Skeleton rows={2} />}>
        <SignupsData />
      </Suspense>
    </div>
  );
}

async function SignupsData() {
  const user = await requireUser();
  const rows = await listSignups();
  const canEdit = user.role === "editor";
  return (
    <>
      <p className="-mt-3 text-sm text-muted">{canEdit ? "Click a row to edit or delete it." : "You have view-only access."}</p>
      <SignupsTable rows={rows} canEdit={canEdit} />
    </>
  );
}
