import "server-only";

import { applicationDefault, cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

/**
 * Server-side Firebase (Admin SDK). It bypasses Firestore security rules, so the
 * database can stay closed to browsers entirely. Never import this from client code.
 *
 * Credentials, in order:
 *  1. FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY (a service account key; local dev, Vercel, …)
 *  2. Application Default Credentials, but only when running on Google Cloud (Firebase App
 *     Hosting / Cloud Run). Locally we refuse to fall back to them: a developer machine's
 *     gcloud login may belong to a different Google account or project.
 */
export function adminApp(): App {
  const existing = getApps()[0];
  if (existing) return existing;

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  // Env files store the key on one line with literal "\n"s. Hosting dashboards (e.g. Vercel) keep
  // any quotes pasted around the value, so strip those too; .env.local strips them on its own.
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.trim()
    .replace(/^(['"])([\s\S]*)\1$/, "$2")
    .replace(/\\n/g, "\n");
  const onGoogleCloud = Boolean(process.env.K_SERVICE || process.env.FIREBASE_CONFIG);

  if (clientEmail && privateKey) {
    return initializeApp({ projectId, credential: cert({ projectId, clientEmail, privateKey }) });
  }
  if (onGoogleCloud) {
    return initializeApp({ projectId, credential: applicationDefault() });
  }
  throw new Error(
    "Firebase Admin is not configured: set FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY (see .env.example).",
  );
}

let db: Firestore | undefined;

export function firestore(): Firestore {
  if (!db) {
    const databaseId = process.env.FIREBASE_DATABASE_ID;
    db = databaseId ? getFirestore(adminApp(), databaseId) : getFirestore(adminApp());
  }
  return db;
}
