// ═══════════════════════════════════════════════════════
// utils/firebase.ts — Firebase Configuration
// ═══════════════════════════════════════════════════════

import Constants from "expo-constants";
import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

/**
 * Firebase Configuration
 * 
 * Uses environment values from Expo runtime extra or process.env.
 */
const extra = (Constants.expoConfig?.extra || {}) as Record<string, string>;
const env = typeof process !== "undefined" ? process.env : ({} as NodeJS.ProcessEnv);

const firebaseConfig = {
  apiKey: "AIzaSyAfpC0bshA3Ej0Gwvxjap4LkN2cB2cA0_0",
  authDomain: "lamahu-tour.firebaseapp.com",
  projectId: "lamahu-tour",
  storageBucket: "lamahu-tour.firebasestorage.app",
  messagingSenderId: "966463703060",
  appId: "1:966463703060:web:a87e97aa3122bb90707f01",
};

// ── Initialize Firebase ──────────────────────────────────
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// ── Export Firebase Services ─────────────────────────────
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const storageBucket = firebaseConfig.storageBucket;

export default app;
