/**
 * Firebase Web SDK configuration for the PWA.
 *
 * HOW TO GET YOUR WEB APP CONFIG:
 *  1. Go to Firebase Console → https://console.firebase.google.com
 *  2. Select project "ambrits-attendance"
 *  3. Project Settings (gear icon) → "Your apps" section
 *  4. Click "Add app" → Web (</>)
 *  5. Register app name (e.g. "Attendance PWA")
 *  6. Copy the firebaseConfig object and replace the values below
 *
 * HOW TO GET YOUR VAPID KEY (for Web Push Notifications):
 *  1. Firebase Console → Project Settings → Cloud Messaging tab
 *  2. Scroll to "Web configuration" section
 *  3. Under "Web Push certificates" click "Generate key pair"
 *  4. Copy the Key pair value and set it as VITE_VAPID_KEY in your .env file
 *
 * ENVIRONMENT VARIABLES:
 *  Create web/.env file (never commit this file) with:
 *
 *  VITE_FIREBASE_API_KEY=<your-web-api-key>
 *  VITE_FIREBASE_AUTH_DOMAIN=ambrits-attendance.firebaseapp.com
 *  VITE_FIREBASE_PROJECT_ID=ambrits-attendance
 *  VITE_FIREBASE_STORAGE_BUCKET=ambrits-attendance.firebasestorage.app
 *  VITE_FIREBASE_MESSAGING_SENDER_ID=847313092876
 *  VITE_FIREBASE_APP_ID=<your-web-app-id-from-firebase-console>
 *  VITE_FIREBASE_DATABASE_URL=https://ambrits-attendance-default-rtdb.firebaseio.com
 *  VITE_VAPID_KEY=<your-vapid-key-from-firebase-console>
 */

import { initializeApp } from 'firebase/app';
import { initializeAuth, browserLocalPersistence, connectAuthEmulator } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
import { getDatabase, connectDatabaseEmulator } from 'firebase/database';
import { getMessaging, isSupported } from 'firebase/messaging';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';
import { getStorage, connectStorageEmulator } from 'firebase/storage';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';

function requiredEnv(name) { const v = import.meta.env[name]; if (!v) { throw new Error(`Missing environment variable ${name}`); } return v; }

const firebaseConfig = {
  apiKey:            requiredEnv('VITE_FIREBASE_API_KEY'),
  authDomain:        requiredEnv('VITE_FIREBASE_AUTH_DOMAIN'),
  projectId:         requiredEnv('VITE_FIREBASE_PROJECT_ID'),
  storageBucket:     requiredEnv('VITE_FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: requiredEnv('VITE_FIREBASE_MESSAGING_SENDER_ID'),
  appId:             requiredEnv('VITE_FIREBASE_APP_ID'),
  databaseURL:       import.meta.env.VITE_FIREBASE_DATABASE_URL || 'https://ambrits-attendance-default-rtdb.firebaseio.com',
};

export const VAPID_KEY = import.meta.env.VITE_VAPID_KEY || '';

const app = initializeApp(firebaseConfig);

// App Check temporarily disabled for debugging auth issues
// const appCheckSiteKey = import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY;

// Enable debug token for localhost development
// if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
//   self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
// }

// if (appCheckSiteKey) {
//   try {
//     const appCheck = initializeAppCheck(app, {
//       provider: new ReCaptchaEnterpriseProvider(appCheckSiteKey),
//       isTokenAutoRefreshEnabled: true,
//     });
//     console.log('Firebase App Check initialized.');
//   } catch (err) {
//     console.error('Firebase App Check initialization failed:', err);
//   }
// } else {
//   console.warn('Firebase App Check skipped: VITE_FIREBASE_APPCHECK_SITE_KEY is not defined.');
// }

// ── Local emulator mode ──────────────────────────────────────────────────
// VITE_USE_EMULATOR=true points this app at a throwaway Firestore/Auth running
// on localhost, so tests can write, delete and corrupt data freely without any
// possibility of touching the client's live records.
//
// This is the single choke point: every adapter imports `firestore`/`auth`
// from this file, so redirecting here redirects the whole app. AIMS is NOT
// affected — AimsAdapter builds its own named app ('aimsApp') and stays
// pointed at the real read-only AIMS project either way.
const USE_EMULATOR = import.meta.env.VITE_USE_EMULATOR === 'true';

export const auth      = initializeAuth(app, { persistence: browserLocalPersistence });
export const firestore = initializeFirestore(app, USE_EMULATOR
  // The emulator speaks plaintext HTTP, so SSL must be off and long-polling
  // forced — the default WebChannel handshake fails against it. The persistent
  // multi-tab cache is also skipped: it is what produced "INTERNAL ASSERTION
  // FAILED: Unexpected state" on dev-server restarts, and tests need a cold,
  // predictable read every time.
  ? { host: 'localhost:8080', ssl: false, experimentalForceLongPolling: true, experimentalAutoDetectLongPolling: false }
  : { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }
);
export const database  = getDatabase(app);
export const functions = getFunctions(app);
export const storage   = getStorage(app);

if (USE_EMULATOR) {
  // Firestore is already pointed at the emulator via host/ssl above — calling
  // connectFirestoreEmulator() as well would re-configure a live instance and
  // throw. Auth has no such initialize-time option, so it connects here.
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  // Realtime Database too — live presence/chat (AttendanceManagement,
  // ChatService) would otherwise keep talking to the client's real RTDB even
  // with Firestore emulated.
  connectDatabaseEmulator(database, '127.0.0.1', 9000);
  // Storage ALWAYS points at the emulator port in emulator mode, even when the
  // emulator itself is not running. Without this, an upload falls through to
  // the client's real Storage bucket — a grey-box run caught exactly that.
  // Connection then fails locally, which is the honest outcome anyway: Storage
  // is not enabled on the live project, so uploads must fail loudly rather
  // than half-succeed.
  connectStorageEmulator(storage, '127.0.0.1', 9199);
  // Cloud Functions too: otherwise a callable (e.g. resetEmployeePassword) made during a test goes to the real project. Nothing
  // listens on 5001 in the test setup, so such a call fails locally, which is the honest outcome.
  connectFunctionsEmulator(functions, '127.0.0.1', 5001);
  console.info('[firebase] EMULATOR MODE — Firestore :8080, Auth :9099, RTDB :9000. Production data is not reachable.');
}

// Messaging is not supported in all browsers (e.g. Safari < 16.4, Firefox)
// Always use this helper instead of calling getMessaging() directly
let _messaging = null;
export const getMessagingInstance = async () => {
  if (_messaging) return _messaging;
  const supported = await isSupported();
  if (supported) {
    _messaging = getMessaging(app);
  }
  return _messaging;
};

export default app;
