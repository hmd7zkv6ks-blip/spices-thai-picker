// =====================================================================
//  FIREBASE CONFIG — paste your keys here (and ONLY here).
//  Firebase console → Project settings → Your apps → Web app → "SDK setup".
//  These web keys are not secrets; the security comes from firestore.rules.
//  Leave apiKey empty to run in local DEMO mode (works between tabs on one
//  device only — it is clearly labelled in the app and is NOT live sharing).
// =====================================================================
export const FIREBASE_CONFIG = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  appId: '',
};

// Used by the automated tests only (talks to the local Firebase emulator).
export const USE_EMULATOR = import.meta.env.VITE_USE_EMULATOR === '1';
export const EMULATOR_PROJECT = 'demo-spices';

// Rooms (and every pick inside) auto-delete this many days after creation
// when you enable the Firestore TTL policy (see README).
export const ROOM_TTL_DAYS = 7;
