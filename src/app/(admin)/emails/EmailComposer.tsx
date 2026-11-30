"use client";

import { useMemo, useState, useTransition } from "react";
import { sendCampaign, sendTestEmail, type SendResult } from "@/app/actions/emails";
import EmailPreview from "@/components/EmailPreview";
import { CAMPAIGN_TYPES, HEADLINE_MAX, SUBJECT_MAX, finalSubject, renderEmail, validImageUrl, type CampaignType } from "@/lib/email-template";

type Props = { counts: Record<CampaignType, number>; myEmail: string; sendingOpen: boolean };

export default function EmailComposer({ counts, myEmail, sendingOpen }: Props) {
  const [type, setType] = useState<CampaignType>("launch");
  const [subject, setSubject] = useState("");
  const [headline, setHeadline] = useState("");
  const [body, setBody] = useState("Hi {{firstName}},\n\n");
  const [imageUrl, setImageUrl] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const count = counts[type];
  const draft = { type, subject, headline, body, imageUrl };
  const imageOk = validImageUrl(imageUrl.trim());
  const ready = subject.trim() !== "" && headline.trim() !== "" && body.trim() !== "" && imageOk;

  const preview = useMemo(
    () =>
      renderEmail({
        type,
        subject: subject || "(no subject)",
        headline: headline || "Your headline",
        body,
        imageUrl: imageOk ? imageUrl.trim() : "",
        firstName: "Ji-won",
        unsubscribeUrl: "https://www.bop.global/unsubscribe",
      }),
    [type, subject, headline, body, imageUrl, imageOk],
  );

  function run(action: () => Promise<SendResult>, success: (r: { sent: number }) => string) {
    setMessage(null);
    startTransition(async () => {
      const result = await action().catch(() => ({ ok: false as const, error: "Couldn’t reach the server. Check the history before retrying." }));
      setMessage(result.ok ? { ok: true, text: success(result) } : { ok: false, text: result.error });
      if (result.ok) setConfirming(false);
      setTyped("");
    });
  }

  return (
    <section className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-5 rounded-2xl bg-white p-5 sm:p-6">
        <fieldset>
          <legend className="text-sm font-semibold">Kind of email</legend>
          <div className="mt-2 grid gap-2">
            {(Object.keys(CAMPAIGN_TYPES) as CampaignType[]).map((t) => (
              <label
                key={t}
                className={`cursor-pointer rounded-xl border p-3 text-sm ${type === t ? "border-ink bg-paper" : "border-line"}`}
              >
                <input
                  type="radio"
                  name="type"
                  className="sr-only"
                  checked={type === t}
                  onChange={() => {
                    setType(t);
                    setConfirming(false);
                  }}
                />
                <span className="flex items-baseline justify-between gap-2">
                  <b>{CAMPAIGN_TYPES[t].label}</b>
                  <span className="whitespace-nowrap tabular-nums text-muted">{counts[t].toLocaleString()} {counts[t] === 1 ? "recipient" : "recipients"}</span>
                </span>
                <span className="mt-1 block text-muted">{CAMPAIGN_TYPES[t].description}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block text-sm font-semibold">
          Subject
          <input
            value={subject}
            maxLength={SUBJECT_MAX}
            onChange={(e) => setSubject(e.target.value)}
            placeholder={type === "news" ? "Your first BoP meet-ups are here" : "BoP is live in Seoul"}
            className="mt-1.5 h-11 w-full rounded-xl border border-line px-3 font-normal"
          />
          {type === "news" && subject.trim() && (
            <span className="mt-1 block text-xs font-normal text-muted">
              Sent as: <b className="text-ink">{finalSubject("news", subject)}</b>
            </span>
          )}
        </label>

        <label className="block text-sm font-semibold">
          Headline
          <input
            value={headline}
            maxLength={HEADLINE_MAX}
            onChange={(e) => setHeadline(e.target.value)}
            placeholder="BoP is open."
            className="mt-1.5 h-11 w-full rounded-xl border border-line px-3 font-normal"
          />
          <span className="mt-1 block text-xs font-normal text-muted">The big line at the top of the email.</span>
        </label>

        <label className="block text-sm font-semibold">
          Message
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={10}
            className="mt-1.5 w-full rounded-xl border border-line p-3 font-normal leading-relaxed"
          />
          <span className="mt-1 block text-xs font-normal text-muted">
            Plain text. A blank line starts a new paragraph, and links become clickable. <code className="rounded bg-paper px-1">{"{{firstName}}"}</code> becomes each
            person’s first name. The signature (“Let’s get BoP’d. / The BoP team”), unsubscribe link and company details are added automatically.
          </span>
        </label>

        <label className="block text-sm font-semibold">
          Image <span className="font-normal text-muted">(optional)</span>
          <input
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://www.bop.global/email/pleasure.gif"
            inputMode="url"
            aria-invalid={!imageOk || undefined}
            className={`mt-1.5 h-11 w-full rounded-xl border px-3 font-normal ${imageOk ? "border-line" : "border-[#a8233f]"}`}
          />
          <span className={`mt-1 block text-xs font-normal ${imageOk ? "text-muted" : "text-[#a8233f]"}`}>
            {imageOk
              ? "A link to a hosted image or GIF, shown under the headline. Embedded images don’t show in Gmail, so use a link."
              : "Use a link that starts with https://"}
          </span>
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!ready || pending}
            onClick={() => run(() => sendTestEmail(draft), () => `Test sent to ${myEmail}. Check your inbox (and spam folder).`)}
            className="rounded-full border border-ink px-4 py-2 text-sm font-bold hover:bg-ink hover:text-white disabled:opacity-40"
          >
            Send test to me
          </button>
          <button
            type="button"
            disabled={!ready || pending || !sendingOpen || count === 0}
            onClick={() => setConfirming(true)}
            className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-white hover:bg-[#2a2c33] disabled:opacity-40"
          >
            Send to {count.toLocaleString()} {count === 1 ? "person" : "people"}…
          </button>
        </div>
        {!sendingOpen && (
          <p className="text-xs text-muted">
            Sending to the waitlist opens on <b className="text-ink">7 Dec 2026, 00:00 Seoul time</b>, when the updated privacy policy (which names Resend) takes effect.
            Test emails work now.
          </p>
        )}

        {confirming && (
          <form
            className="space-y-3 rounded-xl border border-ink bg-paper p-4"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => sendCampaign(draft, Number(typed)), (r) => `Sent to ${r.sent.toLocaleString()} people.`);
            }}
          >
            <p className="text-sm">
              This sends <b>“{finalSubject(type, subject)}”</b> to <b>{count.toLocaleString()}</b> people and can’t be undone. Type{" "}
              <b>{count}</b> to confirm.
            </p>
            <div className="flex gap-2">
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value.replace(/\D/g, ""))}
                inputMode="numeric"
                aria-label="Type the number of recipients to confirm"
                className="h-10 w-28 rounded-full border border-line bg-white px-4 text-sm tabular-nums"
                autoFocus
              />
              <button disabled={pending || Number(typed) !== count} className="rounded-full bg-ink px-4 text-sm font-bold text-white disabled:opacity-40">
                {pending ? "Sending…" : "Send now"}
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="rounded-full px-3 text-sm font-bold text-muted">
                Cancel
              </button>
            </div>
          </form>
        )}

        {message && (
          <p role="status" className={`text-sm ${message.ok ? "text-[#1d7a3e]" : "text-[#a8233f]"}`}>
            {message.text}
          </p>
        )}
      </div>

      <div className="rounded-2xl bg-white p-3">
        <p className="px-2 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-muted">
          Preview · {preview.subject}
        </p>
        <EmailPreview html={preview.html} className="h-[620px] w-full rounded-xl border border-line" />
      </div>
    </section>
  );
}
