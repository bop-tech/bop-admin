import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/dal";
import { listSignups } from "@/lib/signups";
import { computeStats, type Stats } from "@/lib/stats";
import DailyColumns from "@/components/charts/DailyColumns";
import BarList from "@/components/charts/BarList";
import Skeleton from "@/components/Skeleton";

export const metadata: Metadata = { title: "Dashboard" };

const MODE_COLOR: Record<string, string> = { business: "var(--business)", pleasure: "var(--pleasure)", both: "var(--both)" };

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Pre-sign-ups</h1>
          <p className="mt-1 text-muted">Seoul launch waitlist from bop.global. Days are counted in Seoul time.</p>
        </div>
        <Link href="/signups" className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-white hover:bg-[#2a2c33]">
          View all sign-ups
        </Link>
      </div>
      <Suspense fallback={<Skeleton rows={4} />}>
        <DashboardData />
      </Suspense>
    </div>
  );
}

async function DashboardData() {
  await requireUser();
  const stats = computeStats(await listSignups());

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-3">
        <Tile label="Total sign-ups" value={stats.total} />
        <Tile label="Last 7 days" value={stats.last7} />
        <Tile label="Today" value={stats.today} />
      </section>

      <Card title="Sign-ups per day" subtitle="Last 30 days">
        {stats.total ? <DailyColumns data={stats.daily} /> : <Empty />}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="What people are here for">
          <BarList total={stats.total} items={stats.modes.map((m) => ({ ...m, color: MODE_COLOR[m.key] }))} />
        </Card>
        <Card title="Sex" subtitle={profileNote(stats)}>
          {stats.withProfile ? <BarList total={stats.withProfile} items={stats.sexes.map((a) => ({ ...a, color: "var(--ink)" }))} /> : <Empty />}
        </Card>
        <Card title="Age range" subtitle={profileNote(stats)}>
          {stats.withProfile ? <BarList total={stats.withProfile} items={stats.ages.map((a) => ({ ...a, color: "var(--ink)" }))} /> : <Empty />}
        </Card>
        <Card title="Nationality" subtitle={`Top 10. ${profileNote(stats)}`}>
          {stats.withProfile ? <BarList total={stats.withProfile} items={stats.nationalities.map((a) => ({ ...a, color: "var(--ink)" }))} /> : <Empty />}
        </Card>
      </div>

      <Card
        title="Interests"
        subtitle="People can pick as many as they like, so these add up to more than the number of sign-ups."
        legend={
          <div className="flex gap-4 text-xs text-muted">
            <Key color="var(--business)" label="Business interest" />
            <Key color="var(--pleasure)" label="Pleasure interest" />
          </div>
        }
      >
        <BarList
          total={stats.total}
          items={stats.interests.map((i) => ({ ...i, color: i.group === "b" ? "var(--business)" : "var(--pleasure)" }))}
        />
      </Card>
    </div>
  );
}

/** Sex, age and nationality were added to the form on 6 Dec 2026. */
function profileNote(stats: Stats) {
  const missing = stats.total - stats.withProfile;
  return missing ? `Out of ${stats.withProfile} sign-ups that answered; ${missing} signed up before this was asked.` : "";
}

function Tile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-white p-5">
      <div className="text-sm text-muted">{label}</div>
      <div className="mt-1 text-4xl font-semibold tabular-nums tracking-tight">{value.toLocaleString()}</div>
    </div>
  );
}

function Card({ title, subtitle, legend, children }: { title: string; subtitle?: string; legend?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-bold">{title}</h2>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>
        {legend}
      </div>
      {children}
    </section>
  );
}

function Key({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} />
      {label}
    </span>
  );
}

function Empty() {
  return <p className="py-10 text-center text-sm text-muted">No sign-ups yet. They’ll appear here as soon as people pre-sign up on bop.global.</p>;
}
