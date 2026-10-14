/**
 * Simulates matchAimsIncentives() for AL Hannan exactly as the app does,
 * to find out why the payroll UI shows 0 incentives despite 247 real
 * AIMS students under his counselorId.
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

const KNOWN_STAFF_ALIASES = {
  'bl8mmkoiocapzn40zcjcjvj61ii2': ['alhannan@ambrits.com', 'alhannan2327@gmail.com', 'al hannan', 'hannan', 'amb-002', 'amb-02', 'amb-2'],
};

(async () => {
  const app = initializeApp(config);
  const auth = getAuth(app);
  await signInWithEmailAndPassword(auth, process.env.VITE_AIMS_AUTH_EMAIL, process.env.VITE_AIMS_AUTH_PASSWORD);
  const db = getFirestore(app);

  const incentiveMap = {};
  const addRecord = (key, item) => {
    if (!key) return;
    const k = String(key).toLowerCase().trim();
    if (!incentiveMap[k]) incentiveMap[k] = { total: 0, count: 0, items: [] };
    if (!incentiveMap[k].items.some(x => x.id === item.id)) {
      incentiveMap[k].total += item.amount;
      incentiveMap[k].count += 1;
      incentiveMap[k].items.push(item);
    }
  };
  const addRecordWithAliases = (key, item) => {
    if (!key) return;
    addRecord(key, item);
    const k = String(key).toLowerCase().trim();
    (KNOWN_STAFF_ALIASES[k] || []).forEach(a => addRecord(a, item));
  };

  const [studentsSnap, usersSnap] = await Promise.all([
    getDocs(collection(db, 'students')),
    getDocs(collection(db, 'users')).catch(() => ({ docs: [] })),
  ]);

  const staffLookup = {};
  usersSnap.docs.forEach(uDoc => {
    const u = uDoc.data();
    const uid = uDoc.id;
    const email = (u.email || '').toLowerCase().trim();
    const name = (u.name || u.displayName || '').toLowerCase().trim();
    const record = { uid, email, name };
    if (uid) staffLookup[uid] = record;
    if (email) staffLookup[email] = record;
    if (name) staffLookup[name] = record;
  });

  studentsSnap.docs.forEach(d => {
    const s = d.data();
    const counselorId = s.counselorId || s.counsellorId || s.trainerId;
    const counselorEmail = (s.counselorEmail || '').toLowerCase().trim();
    const counselorName = (s.counselorName || '').toLowerCase().trim();
    const track = s.track || 'Regular';
    const course = s.course || (Array.isArray(s.courses) ? s.courses.join(', ') : '');
    const isFast = track === 'Fast' || track === 'Fast Track' || course.toLowerCase().includes('fast track') || course.toLowerCase().includes('fast-track');
    const baseAmount = isFast ? 500 : 200;
    const reviewBonus = s.googleReviewDone ? 25 : 0;
    const amount = baseAmount + reviewBonus;
    let date = s.startDate || null;
    if (!date && s.createdAt?.toDate) { try { date = s.createdAt.toDate().toISOString().split('T')[0]; } catch (_) {} }
    if (!date && typeof s.createdAt === 'string') date = s.createdAt.split('T')[0];
    if (!date && s.admissionDate) date = s.admissionDate;

    const item = { id: d.id, studentName: s.fullName || s.name || 'Student', course: course || 'PTE', track: isFast ? 'Fast Track' : 'Regular Track', amount, baseAmount, reviewBonus, date, status: s.status || 'Active', rawDate: s.createdAt || s.startDate || null };

    if (counselorId) {
      addRecordWithAliases(counselorId, item);
      const staffMeta = staffLookup[counselorId];
      if (staffMeta?.email) addRecordWithAliases(staffMeta.email, item);
      if (staffMeta?.name) addRecordWithAliases(staffMeta.name, item);
    }
    if (counselorEmail) addRecordWithAliases(counselorEmail, item);
    if (counselorName) addRecordWithAliases(counselorName, item);
  });

  console.log('Total distinct incentiveMap keys:', Object.keys(incentiveMap).length);
  console.log('Keys containing "hannan" or "amb-002":');
  Object.keys(incentiveMap).filter(k => k.includes('hannan') || k.includes('amb-002')).forEach(k => {
    console.log(`  "${k}" -> count=${incentiveMap[k].count}, total=${incentiveMap[k].total}`);
  });

  // Now simulate matchAimsIncentives() exactly as called from the doc-based
  // branch: { id: data.empDocId || d.id, employeeId: data.employeeId, email: data.email, name: data.name }
  const simulatedEmp = { id: 'AMB-002', employeeId: 'AMB-002', email: undefined, name: 'AL HANNAN' };
  const candidateKeys = [
    simulatedEmp.aimsUid,
    simulatedEmp.id,
    simulatedEmp.employeeId,
    (simulatedEmp.email || '').toLowerCase().trim(),
    (simulatedEmp.name || '').toLowerCase().trim(),
    (simulatedEmp.name || '').toLowerCase().trim().replace(/\s+/g, ''),
  ].filter(Boolean);
  console.log('\nCandidate keys tried (doc-based branch):', candidateKeys);
  candidateKeys.forEach(k => {
    const lk = String(k).toLowerCase().trim();
    console.log(`  key "${lk}" -> ${incentiveMap[lk] ? `FOUND count=${incentiveMap[lk].count}` : 'not found'}`);
  });

  process.exit(0);
})().catch(err => { console.error('Failed:', err.message); process.exit(1); });
