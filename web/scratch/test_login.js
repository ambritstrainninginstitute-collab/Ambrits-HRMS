import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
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

async function testLogin(email, password) {
  try {
    console.log(`Attempting login for: ${email}...`);
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    console.log(`Success! Logged in as: ${userCredential.user.email} (UID: ${userCredential.user.uid})`);
  } catch (error) {
    console.error(`Failed to log in for ${email}:`, error.code, error.message);
  }
}

async function run() {
  await testLogin('ambritstrainninginstitute@gmail.com', 'REDACTED****');
  await testLogin('alhannan@ambrits.com', 'REDACTED****');
  await testLogin('alhannan_test@ambrits.com', 'REDACTED****');
  process.exit(0);
}

run();
