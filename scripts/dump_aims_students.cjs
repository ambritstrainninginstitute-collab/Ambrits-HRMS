/**
 * Read-only: dumps AIMS `students` collection (raw) so we can see if
 * AL Hannan (or anyone) actually has enrollments, and what field names
 * they use for counselorId/counselorName/counselorEmail — needed to debug
 * why the HRMS incentive modal shows 0 students despite AL Hannan being
 * an active counselor.
 *
 * Reads AIMS credentials from hrms-web/.env (same vars the app itself uses).
 * Usage: node scripts/dump_aims_students.cjs
 */
'use strict';
require('dotenv').config({ path: require('path').join(__dirname, '../hrms-web/.env') });

const { initializeApp } = require('firebase/app');
const { getAuth, signInWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, collection, getDocs } = require('firebase/firestore');

const config = {
  apiKey: process.env.VITE_AIMS_FIREBASE_API_KEY,
  authDomain: process.env.VITE_AIMS_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_AIMS_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_AIMS_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_AIMS_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_AIMS_FIREBASE_APP_ID,
};

if (!config.apiKey || !config.projectId) {
  console.error('AIMS env vars not found — run from repo root with hrms-web/.env populated.');
  process.exit(1);
}

(async () => {
  const app = initializeApp(config);
  const auth = getAuth(app);
  await signInWithEmailAndPassword(auth, process.env.VITE_AIMS_AUTH_EMAIL, process.env.VITE_AIMS_AUTH_PASSWORD);
  console.log('Authenticated to AIMS as', process.env.VITE_AIMS_AUTH_EMAIL, '\n');

  const db = getFirestore(app);

  const studentsSnap = await getDocs(collection(db, 'students'));
  console.log(`students collection: ${studentsSnap.size} docs\n`);
  studentsSnap.forEach((d) => {
    const s = d.data();
    console.log(`docId=${d.id}`);
    console.log(`  fullName/name: ${s.fullName || s.name || '—'}`);
    console.log(`  counselorId: ${s.counselorId || s.counsellorId || s.trainerId || '—'}`);
    console.log(`  counselorEmail: ${s.counselorEmail || '—'}`);
    console.log(`  counselorName: ${s.counselorName || '—'}`);
    console.log(`  track: ${s.track || '—'}, course: ${s.course || '—'}`);
    console.log(`  startDate/admissionDate: ${s.startDate || s.admissionDate || '—'}`);
    console.log('---');
  });

  const usersSnap = await getDocs(collection(db, 'users'));
  console.log(`\nusers collection (AIMS staff): ${usersSnap.size} docs\n`);
  usersSnap.forEach((d) => {
    const u = d.data();
    console.log(`docId=${d.id} | name=${u.name || u.displayName || '—'} | email=${u.email || '—'}`);
  });

  process.exit(0);
})().catch((err) => { console.error('Failed:', err.message); process.exit(1); });
