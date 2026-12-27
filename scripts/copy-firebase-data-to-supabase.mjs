/**
 * One-time move of BoP's data from Firebase to Supabase. Firebase is only read, never changed.
 *
 *   node --env-file=.env.local scripts/copy-firebase-data-to-supabase.mjs                  counts only, saves nothing
 *   node --env-file=.env.local scripts/copy-firebase-data-to-supabase.mjs --editors --save  only who the editors are
 *   node --env-file=.env.local scripts/copy-firebase-data-to-supabase.mjs --presignups --save  only the sign-ups
 *   node --env-file=.env.local scripts/copy-firebase-data-to-supabase.mjs --all --save      everything
 *
 * Safe to run again: a sign-up is only overwritten when the Firebase version is newer. Don't run
 * --all or --presignups once the new sites have been live for a while: people deleted since then would come back.
 * Prints counts and IDs, never names or emails. Delete this file and firebase-admin afterwards.
 */
import { createHash } from "node:crypto";
import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { createClient } from "@supabase/supabase-js";

const save = process.argv.includes("--save");
const chosen = (what) => process.argv.includes("--all") || process.argv.includes(`--${what}`);
const nothingChosen = !["editors", "campaigns", "presignups"].some(chosen);
if (save && nothingChosen) throw new Error("With --save, also say what to copy: --editors, --campaigns, --presignups or --all.");
const includes = (what) => nothingChosen || chosen(what);

const env = (name) => process.env[name] || fail(`${name} is missing from .env.local`);
function fail(message) {
  throw new Error(message);
}

const app = initializeApp({
  credential: cert({
    projectId: env("FIREBASE_PROJECT_ID"),
    clientEmail: env("FIREBASE_CLIENT_EMAIL"),
    privateKey: env("FIREBASE_PRIVATE_KEY").trim().replace(/^["']|["']$/g, "").replace(/\\n/g, "\n"),
  }),
});
const firestore = getFirestore(app, env("FIREBASE_DATABASE_ID"));
const supabase = createClient(env("SUPABASE_URL"), env("SUPABASE_SECRET_KEY"), { auth: { persistSession: false } });

const text = (v) => (typeof v === "string" ? v : "");
const time = (v) => (typeof v?.toDate === "function" ? v.toDate().toISOString() : null);
const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);

function presignupRow(doc) {
  const d = doc.data();
  const email = text(d.email).trim().toLowerCase();
  if (createHash("sha256").update(email).digest("hex") !== doc.id) throw new Error(`Sign-up ${doc.id}: its ID doesn't match its email.`);
  const createdAt = time(d.createdAt) ?? doc.createTime.toDate().toISOString();
  return {
    id: doc.id,
    email,
    first_name: text(d.firstName),
    mode: d.mode,
    interests: list(d.interests),
    // interestOther (one box for both groups) existed on 1–2 Dec 2026 only; kept under the person's mode.
    interest_other_business: text(d.interestOtherBusiness) || (d.mode === "business" ? text(d.interestOther) : ""),
    interest_other_pleasure: text(d.interestOtherPleasure) || (d.mode !== "business" ? text(d.interestOther) : ""),
    nationality: text(d.nationality),
    based: text(d.based),
    sex: text(d.sex),
    age_range: text(d.ageRange),
    area: text(d.area),
    city: text(d.city),
    source: text(d.source),
    locale: text(d.locale) || "en",
    // The old combined checkbox also said "I'm 19 or older".
    age_confirmed_19_plus: d.ageConfirmed19Plus === true || d.launchEmailsConsent === true,
    privacy_consent_agreed: d.privacyConsent?.agreed === true,
    privacy_consent_at: time(d.privacyConsent?.at),
    privacy_policy_version: text(d.privacyConsent?.policyVersion),
    marketing_consent_agreed: typeof d.marketingConsent?.agreed === "boolean" ? d.marketingConsent.agreed : null,
    marketing_consent_at: time(d.marketingConsent?.at),
    old_launch_emails_consent: d.launchEmailsConsent === true,
    unsubscribed_at: time(d.unsubscribedAt),
    welcome_email_sent_at: time(d.welcomeEmailSentAt),
    last_edited_by: text(d.lastEditedBy) || null,
    created_at: createdAt,
    updated_at: time(d.updatedAt) ?? createdAt,
  };
}

const editorRow = (doc) => ({ email: doc.id, added_by: text(doc.get("addedBy")), added_at: time(doc.get("addedAt")) ?? doc.createTime.toDate().toISOString() });

function campaignRow(doc) {
  const d = doc.data();
  return {
    id: doc.id,
    type: d.type,
    subject: text(d.subject),
    headline: text(d.headline),
    body: text(d.body),
    image_url: text(d.imageUrl),
    status: d.status,
    recipient_count: d.recipientCount ?? 0,
    sent_count: d.sentCount ?? 0,
    failed_count: d.failedCount ?? 0,
    errors: list(d.errors),
    created_by: text(d.createdBy),
    created_at: time(d.createdAt) ?? doc.createTime.toDate().toISOString(),
    finished_at: time(d.finishedAt),
  };
}

/** --check: compares every field of every sign-up in both databases. Prints column names, not values. */
async function checkCopies(expected) {
  const isTime = (column) => column.endsWith("_at");
  const same = (column, a, b) => (isTime(column) && a && b ? Date.parse(a) === Date.parse(b) : JSON.stringify(a) === JSON.stringify(b));
  const copies = new Map((await readAll("presignups", "*")).map((r) => [r.id, r]));
  for (const row of expected) {
    const copy = copies.get(row.id);
    const different = copy ? Object.keys(row).filter((column) => !same(column, row[column], copy[column])) : ["not copied yet"];
    console.log(`  ${row.id.slice(0, 8)}…: ${different.length ? different.join(", ") : "identical"}`);
  }
}

/** Every row of a table, 1,000 at a time (Supabase's limit per request). */
async function readAll(table, columns) {
  const rows = [];
  for (let lastId = ""; ; ) {
    const { data, error } = await supabase.from(table).select(columns).gt("id", lastId).order("id").limit(1000);
    if (error) throw new Error(`Reading ${table}: ${error.message}`);
    if (data.length === 0) return rows;
    rows.push(...data);
    lastId = data.at(-1).id;
  }
}

async function write(table, rows) {
  if (!save) return console.log(`  ${table}: would save ${rows.length}`);
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await supabase.from(table).upsert(rows.slice(i, i + 500));
    if (error) throw new Error(`Saving ${table}: ${error.message}`);
  }
  console.log(`  ${table}: saved ${rows.length}`);
}

if (includes("editors")) {
  const editors = (await firestore.collection("adminUsers").where("role", "==", "editor").get()).docs.map(editorRow);
  console.log(`Editors in Firebase: ${editors.length}`);
  await write("admin_editors", editors);
}

if (includes("campaigns")) {
  const campaigns = (await firestore.collection("emailCampaigns").get()).docs.map(campaignRow);
  console.log(`Email campaigns in Firebase: ${campaigns.length}`);
  await write("email_campaigns", campaigns);
}

if (includes("presignups")) {
  const presignups = (await firestore.collection("presignups").get()).docs.map(presignupRow);
  const alreadyThere = new Map((await readAll("presignups", "id, updated_at")).map((r) => [r.id, Date.parse(r.updated_at)]));
  const newOrNewer = presignups.filter((r) => !alreadyThere.has(r.id) || Date.parse(r.updated_at) > alreadyThere.get(r.id));
  if (process.argv.includes("--check")) await checkCopies(presignups);
  console.log(`Sign-ups in Firebase: ${presignups.length}; already up to date in Supabase: ${presignups.length - newOrNewer.length}`);
  await write("presignups", newOrNewer);

  // Either signed up on the new site, or deleted in Firebase since the last copy. Check the second kind by hand.
  const inFirebase = new Set(presignups.map((r) => r.id));
  const onlyInSupabase = [...alreadyThere.keys()].filter((id) => !inFirebase.has(id));
  if (onlyInSupabase.length) console.log(`Only in Supabase (${onlyInSupabase.length}):\n  ${onlyInSupabase.join("\n  ")}`);
}
console.log(save ? "Done." : "Nothing was saved. Add --save and what to copy: --editors, --campaigns, --presignups or --all.");
