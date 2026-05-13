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
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';
import { getMessaging, isSupported } from 'firebase/messaging';
import { getFunctions } from 'firebase/functions';

const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY            || 'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY',
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN        || 'ambrits-attendance.firebaseapp.com',
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID         || 'ambrits-attendance',
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET     || 'ambrits-attendance.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '847313092876',
  appId:             import.meta.env.VITE_FIREBASE_APP_ID             || '1:847313092876:web:3108606c923cce6adf8929',
  databaseURL:       import.meta.env.VITE_FIREBASE_DATABASE_URL       || 'https://ambrits-attendance-default-rtdb.firebaseio.com',
};

export const VAPID_KEY = import.meta.env.VITE_VAPID_KEY || 'BNW8Qu4lblBFO3Kv_gNDHj7sX_nzXNUuLEjnWCKlGWlD5u31X4W0jUMx8-LSL74roHvO-kfdlOj3VwL-gZif8l4';

const app = initializeApp(firebaseConfig);

export const auth      = getAuth(app);
export const firestore = getFirestore(app);
export const database  = getDatabase(app);
export const functions = getFunctions(app);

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
