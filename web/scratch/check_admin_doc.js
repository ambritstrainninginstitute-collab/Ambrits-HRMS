import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import fs from 'fs';
import path from 'path';

// Parse .env manually
const envPath = path.resolve('.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
  const parts = line.split('=');
  if (parts.length >= 2) {
    const key = parts[0].trim();
    const val = parts.slice(1).join('=').trim();
    env[key] = val;
  }
});

const firebaseConfig = {
  apiKey:            env.VITE_FIREBASE_API_KEY,
  authDomain:        env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             env.VITE_FIREBASE_APP_ID,
  databaseURL:       env.VITE_FIREBASE_DATABASE_URL,
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function checkAdminDoc() {
  try {
    await signInWithEmailAndPassword(auth, 'ambritstrainninginstitute@gmail.com', 'REDACTED****');
    
    // Fetch admin doc
    const userDocRef = doc(db, 'users', 'hVQmxGvDlLSX6QkVJ9zvlcxdqez2');
    const userDoc = await getDoc(userDocRef);
    if (userDoc.exists()) {
      console.log('Admin document data:', userDoc.data());
    } else {
      console.log('No user document found for UID hVQmxGvDlLSX6QkVJ9zvlcxdqez2');
    }
  } catch (err) {
    console.error(err);
  }
  process.exit(0);
}

checkAdminDoc();
