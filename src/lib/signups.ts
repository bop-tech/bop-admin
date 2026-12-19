import "server-only";

import type { Timestamp } from "firebase-admin/firestore";
import { firestore } from "@/lib/firebase-admin";
import { requireUser } from "@/lib/dal";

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

const iso = (t: unknown) => (t && typeof (t as Timestamp).toDate === "function" ? (t as Timestamp).toDate().toISOString() : null);
const str = (v: unknown) => (typeof v === "string" ? v : "");

/** All pre-sign-ups, newest first. Requires a signed-in staff member. */
export async function listSignups(): Promise<Signup[]> {
  await requireUser();
  const snap = await firestore().collection(PRESIGNUPS).get();
  const rows = snap.docs.map((doc): Signup => {
    const d = doc.data();
    return {
      id: doc.id,
      email: str(d.email),
      firstName: str(d.firstName),
      mode: str(d.mode),
      interests: Array.isArray(d.interests) ? d.interests.filter((v): v is string => typeof v === "string") : [],
      // interestOther (one box for both groups) existed on 1–2 Dec 2026 only; shown under the person's mode.
      otherBusiness: str(d.interestOtherBusiness) || (d.mode === "business" ? str(d.interestOther) : ""),
      otherPleasure: str(d.interestOtherPleasure) || (d.mode !== "business" ? str(d.interestOther) : ""),
      area: str(d.area),
      nationality: str(d.nationality),
      based: str(d.based),
      sex: str(d.sex),
      ageRange: str(d.ageRange),
      city: str(d.city),
      source: str(d.source),
      locale: str(d.locale) || "en",
      marketingConsent: typeof d.marketingConsent?.agreed === "boolean" ? d.marketingConsent.agreed : null,
      marketingConsentAt: iso(d.marketingConsent?.at),
      privacyConsentAt: iso(d.privacyConsent?.at),
      privacyPolicyVersion: str(d.privacyConsent?.policyVersion),
      launchEmailAllowed: d.privacyConsent?.agreed === true || d.launchEmailsConsent === true,
      unsubscribedAt: iso(d.unsubscribedAt),
      createdAt: iso(d.createdAt),
      updatedAt: iso(d.updatedAt),
    };
  });
  // Sorted here rather than in the query, so no Firestore index is needed.
  return rows.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}
