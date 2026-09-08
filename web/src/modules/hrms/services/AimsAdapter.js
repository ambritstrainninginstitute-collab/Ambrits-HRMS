// web/src/modules/hrms/services/AimsAdapter.js
// Lean STRICT READ-ONLY bridge → AIMS (ambrits-training-hub) Firestore.
// Reads live salaries and incentives. ZERO WRITE OPERATIONS PERMITTED.

import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';

const AIMS_CONFIG = {
  apiKey: import.meta.env.VITE_AIMS_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_AIMS_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_AIMS_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_AIMS_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_AIMS_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_AIMS_FIREBASE_APP_ID,
};

export const isAimsConfigured = Boolean(AIMS_CONFIG.apiKey && AIMS_CONFIG.projectId);

function getAimsApp() {
  if (!isAimsConfigured) return null;
  const existing = getApps().find(app => app.name === 'aimsApp');
  if (existing) return existing;
  return initializeApp(AIMS_CONFIG, 'aimsApp');
}

export function getAimsDb() {
  const app = getAimsApp();
  return app ? getFirestore(app) : null;
}

let aimsAuthPromise = null;
export async function ensureAimsAuth() {
  if (!isAimsConfigured) return null;
  const app = getAimsApp();
  if (!app) return null;
  const auth = getAuth(app);
  if (auth.currentUser) return auth.currentUser;
  if (aimsAuthPromise) return aimsAuthPromise;

  aimsAuthPromise = signInWithEmailAndPassword(
    auth,
    'ambritstrainninginstitute@gmail.com',
    'REDACTED****'
  ).then(cred => {
    aimsAuthPromise = null;
    return cred.user;
  }).catch(err => {
    aimsAuthPromise = null;
    console.warn('[AIMS Adapter] AIMS auth notice:', err?.message || err);
    return null;
  });

  return aimsAuthPromise;
}

/**
 * Fetch all active AIMS staff profiles and salaries.
 * Returns map keyed by lowercase email and name.
 */
export async function getAimsStaffSalaries() {
  if (!isAimsConfigured) return {};
  try {
    await ensureAimsAuth();
    const db = getAimsDb();
    if (!db) return {};

    const [usersSnap, expensesSnap] = await Promise.all([
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'expenses')).catch((err) => {
        console.warn('[AIMS Adapter] Could not fetch expenses:', err?.message);
        return { docs: [] };
      }),
    ]);

    const staffMap = {};
    usersSnap.docs.forEach(d => {
      const data = d.data();
      const salary = Number(data.salary || data.baseSalary || data.fixedSalary || data.monthlySalary || 0);
      const record = {
        uid: d.id,
        name: data.name || data.displayName || '',
        email: (data.email || '').toLowerCase().trim(),
        phone: data.phone || data.phoneNumber || '',
        role: data.role || 'Staff',
        salary: salary > 0 ? salary : null,
        hasSalaryConfigured: salary > 0,
        salarySource: salary > 0 ? 'AIMS Users Profile' : null,
      };
      if (record.email) staffMap[record.email] = record;
      if (record.name) staffMap[record.name.toLowerCase().trim()] = record;
      staffMap[d.id] = record;
    });

    // Tap AIMS accounting expenses for staff salaries logged under 'Salaries' category
    const salaryExpenses = (expensesSnap.docs || [])
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(e => {
        const cat = String(e.category || '').toLowerCase();
        return cat === 'salaries' || cat === 'salary';
      })
      .sort((a, b) => {
        const dateA = a.expenseDate || a.date || '';
        const dateB = b.expenseDate || b.date || '';
        return dateB.localeCompare(dateA); // most recent first
      });

    salaryExpenses.forEach(exp => {
      const expAmount = Number(exp.amount || 0);
      if (expAmount <= 0) return;

      const title = String(exp.title || '').toLowerCase();
      const desc = String(exp.description || '').toLowerCase();
      const staffName = String(exp.staffName || exp.employeeName || '').toLowerCase().trim();

      Object.values(staffMap).forEach(record => {
        if (record.hasSalaryConfigured) return;
        const nameLower = record.name.toLowerCase().trim();
        const firstName = nameLower.split(' ')[0];
        const matchesStaff = (staffName && (staffName === nameLower || nameLower.includes(staffName))) ||
                             (title && nameLower && title.includes(nameLower)) ||
                             (desc && nameLower && desc.includes(nameLower)) ||
                             (firstName.length > 3 && title.includes(firstName));

        if (matchesStaff) {
          record.salary = expAmount;
          record.hasSalaryConfigured = true;
          record.salarySource = `AIMS Expense: ${exp.title || 'Salaries'}`;
        }
      });
    });

    return staffMap;
  } catch (err) {
    console.warn('[AIMS Adapter] Error reading AIMS staff salaries (read-only):', err);
    return {};
  }
}

/**
 * Real-time listener for a staff member's active AIMS incentives.
 * Calls callback({ totalIncentive, items }) on every update.
 * Returns unsubscribe function — call on cleanup.
 */
export function listenAimsIncentives(staffUid, callback) {
  if (!isAimsConfigured || !staffUid) {
    callback({ totalIncentive: 0, items: [] });
    return () => {};
  }

  const q = query(
    collection(getAimsDb(), 'incentives'),
    where('userId', '==', staffUid),
    where('status', 'in', ['Active', 'Pending'])
  );

  return onSnapshot(
    q,
    snap => {
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      const totalIncentive = items.reduce((sum, i) => sum + (i.amount || 0), 0);
      callback({ totalIncentive, items });
    },
    err => {
      console.warn(`[AIMS Sync] Listener error for staff ${staffUid}:`, err?.message || err);
      callback({ totalIncentive: 0, items: [], error: err?.message });
    }
  );
}

const KNOWN_STAFF_ALIASES = {
  // Al Hannan (UID in AIMS: bl8mMKOiOcapZn40zCJcjVJ61iI2)
  'bl8mmkoiocapzn40zcjcjvj61ii2': ['alhannan@ambrits.com', 'alhannan2327@gmail.com', 'al hannan', 'hannan', 'amb-002', 'amb-103', 'amb-02'],
  'alhannan@ambrits.com': ['bl8mmkoiocapzn40zcjcjvj61ii2', 'alhannan2327@gmail.com', 'al hannan', 'hannan', 'amb-002', 'amb-103', 'amb-02'],
  'alhannan2327@gmail.com': ['bl8mmkoiocapzn40zcjcjvj61ii2', 'alhannan@ambrits.com', 'al hannan', 'hannan', 'amb-002', 'amb-103', 'amb-02'],
  'al hannan': ['bl8mmkoiocapzn40zcjcjvj61ii2', 'alhannan@ambrits.com', 'alhannan2327@gmail.com', 'hannan', 'amb-002', 'amb-103', 'amb-02'],

  // Habiba (UID in AIMS: qrgmT9wSnbMz65TVSkxLErJ25vr1)
  'qrgmt9wsnbmz65tvskxlerj25vr1': ['habiba22@ambrits.com', 'habiba@ambrits.com', 'habiba', 'habiba sultana', 'habiba tariq', 'amb-001', 'amb-102', 'amb-01'],
  'habiba22@ambrits.com': ['qrgmt9wsnbmz65tvskxlerj25vr1', 'habiba@ambrits.com', 'habiba', 'habiba sultana', 'habiba tariq', 'amb-001', 'amb-102', 'amb-01'],
  'habiba@ambrits.com': ['qrgmt9wsnbmz65tvskxlerj25vr1', 'habiba22@ambrits.com', 'habiba', 'habiba sultana', 'habiba tariq', 'amb-001', 'amb-102', 'amb-01'],
  'habiba': ['qrgmt9wsnbmz65tvskxlerj25vr1', 'habiba22@ambrits.com', 'habiba@ambrits.com', 'habiba sultana', 'habiba tariq', 'amb-001', 'amb-102', 'amb-01'],
};

/**
 * Fetch all active/pending AIMS incentives grouped by user ID and email.
 * STRICT READ-ONLY.
 */
export async function getAimsIncentivesSummary() {
  if (!isAimsConfigured) return {};
  try {
    await ensureAimsAuth();
    const db = getAimsDb();
    if (!db) return {};

    const incentiveMap = {};

    const addRecord = (key, item) => {
      if (!key) return;
      const k = String(key).toLowerCase().trim();
      if (!incentiveMap[k]) {
        incentiveMap[k] = { total: 0, count: 0, items: [] };
      }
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
      const aliases = KNOWN_STAFF_ALIASES[k] || [];
      aliases.forEach(a => addRecord(a, item));
    };

    // 1. Fetch live student enrollments from AIMS
    try {
      const [studentsSnap, usersSnap] = await Promise.all([
        getDocs(collection(db, 'students')),
        getDocs(collection(db, 'users')).catch(() => ({ docs: [] })),
      ]);

      // Build staff lookup (UID <-> email <-> name)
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

        // Calculate institutional track amounts: Fast Track = 500, Regular = 200, Review = 25
        const track = s.track || 'Regular';
        const course = s.course || (Array.isArray(s.courses) ? s.courses.join(', ') : '');
        const isFast = track === 'Fast' || track === 'Fast Track' ||
                       course.toLowerCase().includes('fast track') ||
                       course.toLowerCase().includes('fast-track');
        const baseAmount = isFast ? 500 : 200;
        const reviewBonus = s.googleReviewDone ? 25 : 0;
        const amount = baseAmount + reviewBonus;

        // Parse date
        let date = s.startDate || null;
        if (!date && s.createdAt?.toDate) {
          try { date = s.createdAt.toDate().toISOString().split('T')[0]; } catch (_) {}
        }
        if (!date && typeof s.createdAt === 'string') {
          date = s.createdAt.split('T')[0];
        }
        if (!date && s.admissionDate) {
          date = s.admissionDate;
        }

        const item = {
          id: d.id,
          studentName: s.fullName || s.name || 'Student',
          course: course || 'PTE',
          track: isFast ? 'Fast Track' : 'Regular Track',
          amount,
          baseAmount,
          reviewBonus,
          date,
          status: s.status || 'Active',
          rawDate: s.createdAt || s.startDate || null,
        };

        // Attach to counselor keys and aliases
        if (counselorId) {
          addRecordWithAliases(counselorId, item);
          const staffMeta = staffLookup[counselorId];
          if (staffMeta?.email) addRecordWithAliases(staffMeta.email, item);
          if (staffMeta?.name) addRecordWithAliases(staffMeta.name, item);
        }
        if (counselorEmail) addRecordWithAliases(counselorEmail, item);
        if (counselorName) addRecordWithAliases(counselorName, item);
      });
    } catch (studentErr) {
      console.warn('[AIMS Adapter] Notice reading students collection:', studentErr?.message || studentErr);
    }

    // 2. Also check explicit 'incentives' collection if populated
    try {
      const incentivesSnap = await getDocs(query(
        collection(db, 'incentives'),
        where('status', 'in', ['Active', 'Pending'])
      ));
      incentivesSnap.docs.forEach(d => {
        const data = d.data();
        const userId = data.userId || data.staffId;
        const userEmail = (data.userEmail || data.email || '').toLowerCase().trim();
        const amount = Number(data.amount || 0);
        let date = data.date || null;
        if (!date && data.createdAt?.toDate) {
          try { date = data.createdAt.toDate().toISOString().split('T')[0]; } catch (_) {}
        }
        const item = { id: d.id, ...data, amount, date };
        if (userId) addRecord(userId, item);
        if (userEmail) addRecord(userEmail, item);
      });
    } catch (_) {}

    return incentiveMap;
  } catch (err) {
    console.warn('[AIMS Adapter] Error reading AIMS incentives (read-only):', err);
    return {};
  }
}

// ── ZERO-WRITE SAFEGUARDS ──
// All writes to AIMS are disabled to guarantee zero database mutations.
export async function markAimsIncentivePaid() {
  console.info('[AIMS Adapter] Write blocked: System is operating in strict read-only mode.');
  return Promise.resolve();
}

export async function closeAllIncentivesForStaff() {
  console.info('[AIMS Adapter] Write blocked: System is operating in strict read-only mode.');
  return Promise.resolve();
}

export async function postAimsSalaryExpense() {
  console.info('[AIMS Adapter] Write blocked: System is operating in strict read-only mode.');
  return Promise.resolve();
}
