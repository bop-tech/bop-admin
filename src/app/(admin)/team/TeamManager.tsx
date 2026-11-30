"use client";

import { useState, useTransition } from "react";
import { addEditor, removeEditor } from "@/app/actions/team";

type Editor = { email: string; addedBy: string; addedAt: string | null };

export default function TeamManager({ editors, me, canEdit }: { editors: Editor[]; me: string; canEdit: boolean }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) {
    setError("");
    startTransition(async () => {
      const result = await action();
      if (result.ok) after?.();
      else setError(result.error ?? "Something went wrong.");
    });
  }

  return (
    <section className="max-w-2xl rounded-2xl bg-white p-5 sm:p-6">
      <h2 className="font-bold">Editors ({editors.length})</h2>
      <ul className="mt-3 divide-y divide-line">
        {editors.map((e) => (
          <li key={e.email} className="flex items-center gap-3 py-3 text-sm">
            <span className="font-semibold">{e.email}</span>
            {e.email === me && <span className="rounded-full bg-paper px-2 py-0.5 text-xs text-muted">You</span>}
            {canEdit && e.email !== me && (
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  if (window.confirm(`Remove ${e.email} as an editor? They’ll still be able to view.`)) run(() => removeEditor(e.email));
                }}
                className="ml-auto rounded-full px-3 py-1 text-xs font-bold text-[#a8233f] hover:bg-[#a8233f]/10 disabled:opacity-50"
              >
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>

      {canEdit ? (
        <form
          className="mt-4 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => addEditor(email), () => setEmail(""));
          }}
        >
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@bop.global"
            aria-label="New editor email"
            className="h-10 min-w-0 flex-1 rounded-full border border-line px-4 text-sm"
          />
          <button disabled={pending || !email} className="rounded-full bg-ink px-4 text-sm font-bold text-white disabled:opacity-50">
            Add editor
          </button>
        </form>
      ) : (
        <p className="mt-4 text-sm text-muted">Only editors can change this list.</p>
      )}
      <p role="alert" className="mt-3 min-h-5 text-sm text-[#a8233f]">
        {error}
      </p>
    </section>
  );
}
