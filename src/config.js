// =====================================================================
//  FIREBASE CONFIG — set once (repo Variables, or type them below).
//  Firebase console → Project settings → Your apps → Web app → "SDK setup".
//  These web keys are not secrets; the security comes from firestore.rules.
//  Leave apiKey empty to run in local DEMO mode (works between tabs on one
//  device only — it is clearly labelled in the app and is NOT live sharing).
// =====================================================================
// In the GitHub Pages deploy these come from repo "Variables" (Settings → Secrets and
// variables → Actions → Variables), so nobody has to edit this file. You can also just
// type the values between the quotes below.
const env = import.meta.env;
const projectId = env.VITE_FIREBASE_PROJECT_ID || '';
export const FIREBASE_CONFIG = {
  apiKey: env.VITE_FIREBASE_API_KEY || '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || (projectId ? `${projectId}.firebaseapp.com` : ''),
  projectId,
  appId: env.VITE_FIREBASE_APP_ID || '',
};

// Used by the automated tests only (talks to the local Firebase emulator).
export const USE_EMULATOR = import.meta.env.VITE_USE_EMULATOR === '1';
export const EMULATOR_PROJECT = 'demo-spices';

// Rooms (and every pick inside) auto-delete this many days after creation
// when you enable the Firestore TTL policy (see README).
export const ROOM_TTL_DAYS = 7;
