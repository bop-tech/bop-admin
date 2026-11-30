import { getCurrentUser } from "@/lib/dal";
import { listSignups } from "@/lib/signups";
import { TIME_ZONE } from "@/lib/stats";

/** GET /api/signups-csv — download all pre-sign-ups as a CSV (any signed-in staff member). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Not signed in.", { status: 401 });

  const rows = await listSignups();
  const fmt = new Intl.DateTimeFormat("sv-SE", { timeZone: TIME_ZONE, dateStyle: "short", timeStyle: "short" });
  const header = ["Signed up (Seoul)", "First name", "Email", "Mode", "Interests", "Area", "City", "Source", "Language", "Last updated (Seoul)"];
  const lines = rows.map((r) =>
    [
      r.createdAt ? fmt.format(new Date(r.createdAt)) : "",
      r.firstName,
      r.email,
      r.mode,
      r.interests.join("; "),
      r.area,
      r.city,
      r.source,
      r.locale,
      r.updatedAt ? fmt.format(new Date(r.updatedAt)) : "",
    ]
      .map(cell)
      .join(","),
  );

  const date = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());
  // Leading BOM so Excel opens UTF-8 (Korean names, "Cafés") correctly.
  return new Response("﻿" + [header.map(cell).join(","), ...lines].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="bop-presignups-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

/** Quote a CSV cell, and neutralise values a spreadsheet would run as a formula. */
function cell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}
