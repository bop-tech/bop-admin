"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

/**
 * Browser-side Firebase, used only for the "Sign in with Google" popup.
 * These values are public identifiers (not secrets): access to data is enforced on the
 * server, and Firestore rules deny all direct browser access.
 */
const firebaseConfig = {
  apiKey: "AIzaSyCrJiFewHWrSzq6yvbjTZ400j-MGlvJs3E",
  authDomain: "bopglobal-8969e.firebaseapp.com",
  projectId: "bopglobal-8969e",
  storageBucket: "bopglobal-8969e.firebasestorage.app",
  messagingSenderId: "295027090745",
  appId: "1:295027090745:web:2fb52be0c1371ff57f74e8",
};

export function clientAuth() {
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  return getAuth(app);
}

export function googleProvider() {
  const provider = new GoogleAuthProvider();
  // Show only bop.global accounts in Google's picker (a hint; the server enforces it).
  provider.setCustomParameters({ hd: "bop.global", prompt: "select_account" });
  return provider;
}
