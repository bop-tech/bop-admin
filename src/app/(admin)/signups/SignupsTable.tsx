"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import type { Signup } from "@/lib/signups";
import { deleteSignup, updateSignup } from "@/app/actions/signups";
import { AGE_RANGES, COUNTRY_OPTIONS, INTERESTS, LEGACY_INTERESTS, MAX_BASED_LENGTH, MAX_NAME_LENGTH, MAX_OTHER_LENGTH, MODES, SEXES, countryName, groupsFor, modeLabel, type Mode } from "@/lib/presignup-options";

const PAGE = 100;
const fmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Seoul",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const MODE_DOT: Record<string, string> = { business: "bg-business", pleasure: "bg-pleasure", both: "bg-both" };

export default function SignupsTable({ rows, canEdit }: { rows: Signup[]; canEdit: boolean }) {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState("");
  const [news, setNews] = useState("");
  const [nationality, setNationality] = useState("");
  const [sex, setSex] = useState("");
  const [age, setAge] = useState("");

  // Nationalities that actually appear, for the filter.
  const nationalities = useMemo(
    () => [...new Set(rows.map((r) => r.nationality).filter(Boolean))].map((code) => ({ code, name: countryName(code) })).sort((a, b) => a.name.localeCompare(b.name)),
    [rows],
  );
  const matches = (value: string, filter: string) => !filter || (filter === "none" ? !value : value === filter);
  const [shown, setShown] = useState(PAGE);
  const [editing, setEditing] = useState<Signup | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!q || r.firstName.toLowerCase().includes(q) || r.email.includes(q) || r.otherBusiness.toLowerCase().includes(q) || r.otherPleasure.toLowerCase().includes(q) || r.based.toLowerCase().includes(q) || countryName(r.nationality).toLowerCase().includes(q)) &&
        (!mode || r.mode === mode) &&
        matches(r.nationality, nationality) &&
        matches(r.sex, sex) &&
        matches(r.ageRange, age) &&
        (!news || (news === "yes" ? r.marketingConsent === true : r.marketingConsent !== true)),
    );
  }, [rows, query, mode, nationality, sex, age, news]);

  const select = "h-10 rounded-full border border-line bg-white px-4 text-sm";

  return (
    <div className="space-y-4">
      {/* Filters: one row above the table */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShown(PAGE);
          }}
          placeholder="Search name, email, Other, nationality or based"
          aria-label="Search name or email"
          className="h-10 min-w-0 flex-1 rounded-full border border-line bg-white px-4 text-sm sm:max-w-xs"
        />
        <select aria-label="Filter by mode" className={select} value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="">All modes</option>
          {MODES.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
        <select aria-label="Filter by nationality" className={select} value={nationality} onChange={(e) => setNationality(e.target.value)}>
          <option value="">All nationalities</option>
          {nationalities.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
          <option value="none">Not given</option>
        </select>
        <select aria-label="Filter by sex" className={select} value={sex} onChange={(e) => setSex(e.target.value)}>
          <option value="">All sexes</option>
          {SEXES.map((v) => (
            <option key={v}>{v}</option>
          ))}
          <option value="none">Not given</option>
        </select>
        <select aria-label="Filter by age range" className={select} value={age} onChange={(e) => setAge(e.target.value)}>
          <option value="">All ages</option>
          {AGE_RANGES.map((v) => (
            <option key={v}>{v}</option>
          ))}
          <option value="none">Not given</option>
        </select>
        <select aria-label="Filter by news email consent" className={select} value={news} onChange={(e) => setNews(e.target.value)}>
          <option value="">News emails: all</option>
          <option value="yes">Opted in to news</option>
          <option value="no">Not opted in</option>
        </select>
        <a href="/api/signups-csv" className="ml-auto rounded-full border border-ink px-4 py-2 text-sm font-bold hover:bg-ink hover:text-white">
          Download CSV
        </a>
      </div>

      <p className="text-sm text-muted">
        {filtered.length === rows.length
          ? `${rows.length.toLocaleString()} sign-ups`
          : `${filtered.length.toLocaleString()} of ${rows.length.toLocaleString()} sign-ups`}
      </p>

      <div className="overflow-x-auto rounded-2xl bg-white">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">Signed up (Seoul)</th>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Email</th>
              <th className="px-4 py-3 font-semibold">Mode</th>
              <th className="px-4 py-3 font-semibold">Interests</th>
              <th className="px-4 py-3 font-semibold">About</th>
              <th className="px-4 py-3 font-semibold" title="Opted in to BoP news and event emails">News emails</th>
              {canEdit && <th className="px-4 py-3" />}
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, shown).map((r) => (
              <tr
                key={r.id}
                onClick={canEdit ? () => setEditing(r) : undefined}
                className={`border-b border-line last:border-0 ${canEdit ? "cursor-pointer hover:bg-paper/60" : ""}`}
              >
                <td className="whitespace-nowrap px-4 py-3 tabular-nums text-muted">{r.createdAt ? fmt.format(new Date(r.createdAt)) : "—"}</td>
                <td className="px-4 py-3 font-semibold">{r.firstName}</td>
                <td className="px-4 py-3">{r.email}</td>
                <td className="whitespace-nowrap px-4 py-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className={`h-2.5 w-2.5 rounded-full ${MODE_DOT[r.mode] ?? "bg-muted"}`} />
                    {modeLabel(r.mode)}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted">
                  {r.interests.join(", ")}
                  {[
                    ["Business", r.otherBusiness],
                    ["Pleasure", r.otherPleasure],
                  ].map(([g, v]) =>
                    v ? (
                      <span key={g} className="block text-ink" title={`Typed under “Other” (${g})`}>
                        Other ({g}): {v}
                      </span>
                    ) : null,
                  )}
                </td>
                <td className="px-4 py-3">
                  {r.nationality && <span className="block">{countryName(r.nationality)}</span>}
                  {r.based && <span className="block" title="Where are you mostly based?">Based: {r.based}</span>}
                  {(r.sex || r.ageRange) && <span className="block">{[r.sex, r.ageRange].filter(Boolean).join(" · ")}</span>}
                  {r.area && <span className="block text-muted" title="“Where in Seoul will you mostly meet?” (asked until 6 Dec 2026)">Area (old form): {r.area}</span>}
                </td>
                <td className="whitespace-nowrap px-4 py-3" title={r.marketingConsent === null ? "Signed up before the consent checkboxes (30 Nov 2026)" : undefined}>
                  {r.unsubscribedAt ? <span className="text-[#a8233f]">Unsubscribed</span> : r.marketingConsent === null ? <span className="text-muted">Unknown</span> : r.marketingConsent ? "Yes" : <span className="text-muted">No</span>}
                </td>
                {canEdit && (
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditing(r);
                      }}
                      className="rounded-full px-3 py-1 text-xs font-bold hover:bg-paper"
                    >
                      Edit
                    </button>
                  </td>
                )}
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={canEdit ? 8 : 7} className="px-4 py-12 text-center text-muted">
                  {rows.length ? "No sign-ups match these filters." : "No sign-ups yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {filtered.length > shown && (
        <div className="text-center">
          <button type="button" onClick={() => setShown((n) => n + PAGE)} className="rounded-full border border-line bg-white px-4 py-2 text-sm font-bold">
            Show more ({(filtered.length - shown).toLocaleString()} left)
          </button>
        </div>
      )}

      {editing && <EditDialog key={editing.id} row={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function EditDialog({ row, onClose }: { row: Signup; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [firstName, setFirstName] = useState(row.firstName);
  const [mode, setMode] = useState<Mode>((MODES.some((m) => m.value === row.mode) ? row.mode : "both") as Mode);
  const [interests, setInterests] = useState<string[]>(row.interests);
  const [otherBusiness, setOtherBusiness] = useState(row.otherBusiness);
  const [otherPleasure, setOtherPleasure] = useState(row.otherPleasure);
  const [nationality, setNationality] = useState(row.nationality);
  const [based, setBased] = useState(row.based);
  const [sex, setSex] = useState(row.sex);
  const [ageRange, setAgeRange] = useState(row.ageRange);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const available = groupsFor(mode).flatMap((g) => INTERESTS[g]);
  // Older sign-ups can hold options from the previous list: keep them until someone unticks them.
  const legacy = interests.filter((v) => !available.includes(v) && LEGACY_INTERESTS.includes(v));
  const picked = interests.filter((v) => available.includes(v) || legacy.includes(v));

  function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    setError("");
    startTransition(async () => {
      const result = await action();
      if (result.ok) onClose();
      else setError(result.error ?? "Something went wrong.");
    });
  }

  return (
    <dialog
      ref={(el) => {
        ref.current = el;
        if (el && !el.open) el.showModal();
      }}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto w-[min(560px,calc(100vw-24px))] rounded-3xl p-0 backdrop:bg-black/40"
    >
      <form
        className="space-y-5 p-6 sm:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => updateSignup(row.id, { firstName, mode, interests: picked, otherBusiness, otherPleasure, nationality, based, sex, ageRange }));
        }}
      >
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Edit sign-up</h2>
          <p className="mt-1 text-sm text-muted">{row.email}</p>
        </div>

        <label className="block text-sm font-semibold">
          Name
          <input
            value={firstName}
            maxLength={MAX_NAME_LENGTH}
            onChange={(e) => setFirstName(e.target.value)}
            className="mt-1.5 h-11 w-full rounded-xl border border-line px-3 font-normal"
          />
        </label>

        <fieldset>
          <legend className="text-sm font-semibold">Mode</legend>
          <div className="mt-1.5 flex gap-2">
            {MODES.map((m) => (
              <label key={m.value} className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${mode === m.value ? "border-ink bg-paper" : "border-line"}`}>
                <input type="radio" name="mode" className="sr-only" checked={mode === m.value} onChange={() => setMode(m.value)} />
                <span className={`h-2.5 w-2.5 rounded-full ${MODE_DOT[m.value]}`} />
                {m.label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold">
            Interests <span className="font-normal text-muted">({picked.length} picked)</span>
          </legend>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {[...available, ...legacy].map((v) => {
              const on = picked.includes(v);
              const old = legacy.includes(v);
              return (
                <label
                  key={v}
                  title={old ? "Option from the old list. Untick to remove (it can’t be picked again)." : undefined}
                  className={`${old ? "border-dashed " : ""}cursor-pointer rounded-full border px-3 py-1.5 text-sm ${on ? "border-ink bg-ink text-white" : "border-line"}`}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={on}
                    onChange={(e) => setInterests(e.target.checked ? [...picked, v] : picked.filter((x) => x !== v))}
                  />
                  {v}
                  {old && " (old)"}
                </label>
              );
            })}
          </div>
          {groupsFor(mode).map((g) => (
            <label key={g} className="mt-3 block text-sm font-semibold">
              Other ({g === "b" ? "Business" : "Pleasure"}) <span className="font-normal text-muted">(typed by the person)</span>
              <input
                value={g === "b" ? otherBusiness : otherPleasure}
                maxLength={MAX_OTHER_LENGTH}
                onChange={(e) => (g === "b" ? setOtherBusiness : setOtherPleasure)(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-line px-3 font-normal"
              />
            </label>
          ))}
        </fieldset>

        <label className="block text-sm font-semibold">
          Nationality
          <select value={nationality} onChange={(e) => setNationality(e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-line bg-white px-3 font-normal">
            <option value="">Not given</option>
            {COUNTRY_OPTIONS.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-semibold">
          Based <span className="font-normal text-muted">(“Where are you mostly based?”)</span>
          <input
            value={based}
            maxLength={MAX_BASED_LENGTH}
            onChange={(e) => setBased(e.target.value)}
            className="mt-1.5 h-11 w-full rounded-xl border border-line px-3 font-normal"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-semibold">
            Sex
            <select value={sex} onChange={(e) => setSex(e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-line bg-white px-3 font-normal">
              <option value="">Not given</option>
              {SEXES.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Age range
            <select value={ageRange} onChange={(e) => setAgeRange(e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-line bg-white px-3 font-normal">
              <option value="">Not given</option>
              {AGE_RANGES.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        </div>

        <p role="alert" className="min-h-5 text-sm text-[#a8233f]">
          {error}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (window.confirm(`Delete the sign-up for ${row.email}? This can’t be undone.`)) run(() => deleteSignup(row.id));
            }}
            className="rounded-full px-4 py-2 text-sm font-bold text-[#a8233f] hover:bg-[#a8233f]/10 disabled:opacity-50"
          >
            Delete
          </button>
          <button type="button" onClick={onClose} className="ml-auto rounded-full border border-line px-4 py-2 text-sm font-bold">
            Cancel
          </button>
          <button disabled={pending} className="rounded-full bg-ink px-5 py-2 text-sm font-bold text-white disabled:opacity-50">
            {pending ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
