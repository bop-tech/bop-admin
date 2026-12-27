import "server-only";

import { requireUser } from "@/lib/dal";
import { database } from "@/lib/supabase-database-for-server-only";

export const PRESIGNUPS = "presignups";

/** A pre-sign-up as shown in the console (timestamps as ISO strings so they can go to the browser). */
export type Signup = {
  id: string;
  email: string;
  firstName: string;
  mode: string;
  interests: string[];
  /** Free-text "Other" interests typed under Business / Pleasure ("" if none). */
  otherBusiness: string;
  otherPleasure: string;
  /** "Where in Seoul will you mostly meet?" — asked until 6 Dec 2026 only ("" for newer sign-ups). */
  area: string;
  /** ISO country code ("KR"); "" for sign-ups before 6 Dec 2026. Same for the three below. */
  nationality: string;
  based: string;
  sex: string;
  ageRange: string;
  city: string;
  source: string;
  locale: string;
  /** Opted in to BoP news/event emails. null = signed up before the consent checkboxes existed (2026-11-30). */
  marketingConsent: boolean | null;
  marketingConsentAt: string | null;
  privacyConsentAt: string | null;
  privacyPolicyVersion: string;
  /** Agreed to the privacy notice (new form) or the older combined "launch emails" checkbox. */
  launchEmailAllowed: boolean;
  /** Clicked an unsubscribe link: no BoP emails of any kind. */
  unsubscribedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

/** A row of the presignups table (only the columns the console shows). */
type PresignupRow = {
  id: string;
  email: string;
  first_name: string;
  mode: string;
  interests: string[];
  interest_other_business: string;
  interest_other_pleasure: string;
  area: string;
  nationality: string;
  based: string;
  sex: string;
  age_range: string;
  city: string;
  source: string;
  locale: string;
  marketing_consent_agreed: boolean | null;
  marketing_consent_at: string | null;
  privacy_consent_agreed: boolean;
  privacy_consent_at: string | null;
  privacy_policy_version: string;
  old_launch_emails_consent: boolean;
  unsubscribed_at: string | null;
  created_at: string;
  updated_at: string;
};

const COLUMNS =
  "id, email, first_name, mode, interests, interest_other_business, interest_other_pleasure, area, nationality, based, sex, age_range, city, source, locale, marketing_consent_agreed, marketing_consent_at, privacy_consent_agreed, privacy_consent_at, privacy_policy_version, old_launch_emails_consent, unsubscribed_at, created_at, updated_at";

/** One form for all times, so they also sort correctly as text. */
const iso = (time: string | null) => (time ? new Date(time).toISOString() : null);

/**
 * Every row. Supabase returns at most 1,000 rows per request, so this asks again, starting after
 * the last ID received, until nothing is left. Without it, emails would skip people past 1,000.
 */
async function readAllPresignups(): Promise<PresignupRow[]> {
  const all: PresignupRow[] = [];
  for (let lastId = ""; ; ) {
    const { data, error } = await database().from(PRESIGNUPS).select(COLUMNS).gt("id", lastId).order("id").limit(1000);
    if (error) throw new Error("Couldn't read the sign-ups.", { cause: error });
    if (data.length === 0) return all;
    all.push(...(data as PresignupRow[]));
    lastId = data[data.length - 1].id;
  }
}

/** All pre-sign-ups, newest first. Requires a signed-in staff member. */
export async function listSignups(): Promise<Signup[]> {
  await requireUser();
  const rows = (await readAllPresignups()).map(
    (d): Signup => ({
      id: d.id,
      email: d.email,
      firstName: d.first_name,
      mode: d.mode,
      interests: d.interests,
      otherBusiness: d.interest_other_business,
      otherPleasure: d.interest_other_pleasure,
      area: d.area,
      nationality: d.nationality,
      based: d.based,
      sex: d.sex,
      ageRange: d.age_range,
      city: d.city,
      source: d.source,
      locale: d.locale || "en",
      marketingConsent: d.marketing_consent_agreed,
      marketingConsentAt: iso(d.marketing_consent_at),
      privacyConsentAt: iso(d.privacy_consent_at),
      privacyPolicyVersion: d.privacy_policy_version,
      launchEmailAllowed: d.privacy_consent_agreed || d.old_launch_emails_consent,
      unsubscribedAt: iso(d.unsubscribed_at),
      createdAt: iso(d.created_at),
      updatedAt: iso(d.updated_at),
    }),
  );
  return rows.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}
