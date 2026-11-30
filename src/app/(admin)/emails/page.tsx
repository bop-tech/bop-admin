import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/dal";
import { listSignups } from "@/lib/signups";
import { isRecipient, listCampaigns, sendingIsOpen } from "@/lib/campaigns";
import Skeleton from "@/components/Skeleton";
import EmailComposer from "./EmailComposer";

export const metadata: Metadata = { title: "Emails" };

/** Sending to a large list happens inside one request; give it up to 5 minutes. */
export const maxDuration = 300;

export default function EmailsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Emails</h1>
        <p className="mt-1 max-w-2xl text-muted">
          Email the waitlist through Resend from hello@mail.bop.global. Recipients are picked automatically from each person’s consent, and
          everyone who unsubscribed is left out.
        </p>
      </div>
      <Suspense fallback={<Skeleton rows={2} />}>
        <EmailsData />
      </Suspense>
    </div>
  );
}

const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Seoul", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const STATUS: Record<string, string> = { sending: "Sending…", sent: "Sent", partial: "Partly sent", failed: "Failed" };

async function EmailsData() {
  const user = await requireUser();
  const [signups, campaigns] = await Promise.all([listSignups(), listCampaigns()]);
  const counts = {
    launch: signups.filter((r) => isRecipient(r, "launch")).length,
    news: signups.filter((r) => isRecipient(r, "news")).length,
  };
  const sendingOpen = sendingIsOpen();

  return (
    <div className="space-y-6">
      {user.role === "editor" ? (
        <EmailComposer counts={counts} myEmail={user.email} sendingOpen={sendingOpen} />
      ) : (
        <p className="rounded-2xl bg-white p-5 text-sm text-muted">Only editors can send emails. You can see what’s been sent below.</p>
      )}

      <section className="rounded-2xl bg-white p-5 sm:p-6">
        <h2 className="font-bold">Sent emails</h2>
        {campaigns.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Nothing has been sent to the waitlist yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="py-2 pr-4 font-semibold">Sent (Seoul)</th>
                  <th className="py-2 pr-4 font-semibold">Kind</th>
                  <th className="py-2 pr-4 font-semibold">Subject</th>
                  <th className="py-2 pr-4 font-semibold">Result</th>
                  <th className="py-2 font-semibold">By</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => (
                  <tr key={c.id} className="border-b border-line last:border-0">
                    <td className="whitespace-nowrap py-3 pr-4 tabular-nums text-muted">{c.createdAt ? fmt.format(new Date(c.createdAt)) : "—"}</td>
                    <td className="whitespace-nowrap py-3 pr-4">{c.type === "news" ? "News" : "Launch"}</td>
                    <td className="py-3 pr-4 font-semibold">{c.subject}</td>
                    <td className="whitespace-nowrap py-3 pr-4 tabular-nums">
                      {STATUS[c.status] ?? c.status} · {c.sentCount}/{c.recipientCount}
                      {c.failedCount > 0 && <span className="text-[#a8233f]"> ({c.failedCount} failed)</span>}
                    </td>
                    <td className="py-3 text-muted">{c.createdBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
