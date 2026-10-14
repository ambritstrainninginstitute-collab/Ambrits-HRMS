// web/src/modules/hrms/services/AimsAdapter.js
// Lean STRICT READ-ONLY bridge → AIMS (ambrits-training-hub) Firestore.
// Reads live salaries and incentives. ZERO WRITE OPERATIONS PERMITTED.

import { initializeApp, getApps } from 'firebase/app';
import { getAuth, initializeAuth, browserLocalPersistence, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';
import { isExcludedAccount, normalizeEmployeeData } from './hrmsAccountUtils';

const AIMS_CONFIG = {
  apiKey: import.meta.env.VITE_AIMS_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_AIMS_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_AIMS_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_AIMS_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_AIMS_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_AIMS_FIREBASE_APP_ID,
};

export const isAimsConfigured = Boolean(AIMS_CONFIG.apiKey && AIMS_CONFIG.projectId);

// The three big AIMS reads (staff, salaries, incentives) were each re-run by every payroll and
// employee-list refresh, 3-4 times over. One shared result for 60s, with concurrent callers
// awaiting the same in-flight request. listenAimsChanges() clears it the moment AIMS data
// actually changes, so a new student still shows up straight away. Read-only, as before.
const AIMS_CACHE_TTL_MS = 60 * 1000;
const _aimsCache = new Map();
function cachedRead(key, read) {
  const hit = _aimsCache.get(key);
  if (hit && Date.now() - hit.at < AIMS_CACHE_TTL_MS) return hit.promise;
  const promise = read().then((value) => {
    // These reads swallow their own errors and return an empty result; never keep one of those.
    const empty = value == null || (Array.isArray(value) ? value.length === 0 : Object.keys(value).length === 0);
    if (empty) _aimsCache.delete(key);
    return value;
  }, (err) => { _aimsCache.delete(key); throw err; });
  _aimsCache.set(key, { at: Date.now(), promise });
  return promise;
}
export function invalidateAimsCache() { _aimsCache.clear(); }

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

// getAuth() also wires up Google popup sign-in, which makes the browser fetch apis.google.com/js/api.js on every page. The
// site's security policy blocks that script (and nothing here uses popup sign-in), so it only produced a console error.
// initializeAuth with just persistence skips it. If this app's auth already exists, getAuth returns that same instance.
function getAimsAuth(app) {
  try { return initializeAuth(app, { persistence: browserLocalPersistence }); } catch { return getAuth(app); }
}

let aimsAuthPromise = null;
export async function ensureAimsAuth() {
  if (!isAimsConfigured) return null;
  const app = getAimsApp();
  if (!app) return null;
  const auth = getAimsAuth(app);
  if (auth.currentUser) return auth.currentUser;
  if (aimsAuthPromise) return aimsAuthPromise;

  const aimsEmail = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_AIMS_AUTH_EMAIL : undefined;
  const aimsPass = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_AIMS_AUTH_PASSWORD : undefined;

  if (!aimsEmail || !aimsPass) {
    console.warn('[AIMS Adapter] VITE_AIMS_AUTH_EMAIL / VITE_AIMS_AUTH_PASSWORD not configured — AIMS sync disabled.');
    return null;
  }

  aimsAuthPromise = signInWithEmailAndPassword(
    auth,
    aimsEmail,
    aimsPass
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
async function _getAimsStaffSalaries() {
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
 * Fetch real active faculty & staff directly from live AIMS (ambrits-training-hub) users collection.
 * Strict read-only. Zero mock data.
 */
async function _getAimsStaffUsers() {
  if (!isAimsConfigured) return [];
  try {
    await ensureAimsAuth();
    const db = getAimsDb();
    if (!db) return [];
    const usersSnap = await getDocs(collection(db, 'users'));
    const staff = [];
    usersSnap.docs.forEach(d => {
      const data = d.data();
      if (isExcludedAccount(data)) return;
      const role = (data.role || '').toLowerCase();
      if (role === 'super_admin' || role === 'admin') return;
      const email = (data.email || '').toLowerCase().trim();
      if (email.endsWith('.con') || email.includes('seed_admin') || !email) return;

      const norm = normalizeEmployeeData({
        name: data.name || data.displayName,
        email: data.email,
        employeeId: data.employeeId,
        department: data.department,
        role: data.role,
        designation: data.designation,
      });

      staff.push({
        id: d.id,
        uid: d.id,
        employeeId: norm.employeeId || data.employeeId || `AMB-${d.id.slice(0, 4).toUpperCase()}`,
        name: norm.name || data.name || data.displayName || 'Staff Member',
        email: data.email || '',
        phone: data.phone || data.phoneNumber || '',
        role: norm.role || data.role || 'Staff',
        designation: norm.designation || data.designation || data.role || 'Faculty Trainer',
        department: norm.department || data.department || 'Academic Faculty',
        joiningDate: data.joiningDate || '2023-04-10',
        status: data.status || 'Active',
        baseSalary: Number(data.salary || data.baseSalary || 0),
        salaryDay: data.salaryDay || 10,
        cycleCutoffDay: data.salaryDay || 10,
      });
    });
    return staff.filter(s => !isExcludedAccount(s));
  } catch (err) {
    console.warn('[AIMS Adapter] getAimsStaffUsers notice:', err?.message || err);
    return [];
  }
}

/**
 * Returns map of lowercase email / name / employeeId → AMS user record.
 * Phase-1 bridge: HRMS resolves AMS uid by matching employee email.
 * Strict read-only. Single Firestore read shared with getAimsStaffUsers.
 */
export async function getAimsStaffByEmail() {
  const staff = await getAimsStaffUsers();
  const map = {};
  staff.forEach(s => {
    const email = (s.email || '').toLowerCase().trim();
    if (email) map[email] = s;
    const name = (s.name || '').toLowerCase().trim();
    if (name) map[name] = s;
    const empId = (s.employeeId || '').toLowerCase().trim();
    if (empId) map[empId] = s;
  });
  return map;
}

/**
 * Returns map of hikvisionId (string) → AMS user record.
 * Phase-2 bridge: works once admin sets hikvisionId on each AMS AppUser doc.
 * Falls back to {} gracefully if field not yet populated.
 * Strict read-only.
 */
export async function getAimsHikvisionMap() {
  if (!isAimsConfigured) return {};
  try {
    await ensureAimsAuth();
    const db = getAimsDb();
    if (!db) return {};
    const usersSnap = await getDocs(collection(db, 'users'));
    const map = {};
    usersSnap.docs.forEach(d => {
      const data = d.data();
      const hikId = String(data.hikvisionId || '').trim();
      if (!hikId || hikId === '0') return;
      map[hikId] = {
        uid: d.id,
        name: data.name || data.displayName || '',
        email: (data.email || '').toLowerCase().trim(),
        role: data.role || 'Staff',
        hikvisionId: hikId,
      };
    });
    return map;
  } catch (err) {
    console.warn('[AIMS Adapter] getAimsHikvisionMap notice:', err?.message || err);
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

/**
 * Fires onChange whenever a student enrolment or incentive document changes in AIMS,
 * so payroll can re-derive incentives the moment a new student is added.
 * READ-ONLY listener. The first snapshot of each collection is the data that already
 * exists, not a change, so it is skipped. Listeners bill one read per changed doc.
 */
export function listenAimsChanges(onChange) {
  if (!isAimsConfigured) return () => {};
  let dead = false;
  const unsubs = [];
  ensureAimsAuth().then(() => {
    const db = getAimsDb();
    if (dead || !db) return;
    ['students', 'incentives'].forEach(name => {
      let primed = false;
      unsubs.push(onSnapshot(
        collection(db, name),
        snap => {
          if (!primed) { primed = true; return; }
          if (snap.docChanges().length) { invalidateAimsCache(); onChange(); }
        },
        err => console.warn(`[AIMS Sync] ${name} change listener:`, err?.message || err)
      ));
    });
  }).catch(err => console.warn('[AIMS Sync] change listener auth:', err?.message || err));
  return () => { dead = true; unsubs.forEach(u => u()); };
}

const KNOWN_STAFF_ALIASES = {
  // Al Hannan (UID in AIMS: bl8mMKOiOcapZn40zCJcjVJ61iI2)
  'bl8mmkoiocapzn40zcjcjvj61ii2': ['alhannan@ambrits.com', 'alhannan2327@gmail.com', 'al hannan', 'hannan', 'amb-01', 'amb-1', 'amb-002', 'amb-02', 'amb-2'],
  'alhannan@ambrits.com': ['bl8mmkoiocapzn40zcjcjvj61ii2', 'alhannan2327@gmail.com', 'al hannan', 'hannan', 'amb-01', 'amb-1', 'amb-002', 'amb-02', 'amb-2'],
  'alhannan2327@gmail.com': ['bl8mmkoiocapzn40zcjcjvj61ii2', 'alhannan@ambrits.com', 'al hannan', 'hannan', 'amb-01', 'amb-1', 'amb-002', 'amb-02', 'amb-2'],
  'al hannan': ['bl8mmkoiocapzn40zcjcjvj61ii2', 'alhannan@ambrits.com', 'alhannan2327@gmail.com', 'hannan', 'amb-01', 'amb-1', 'amb-002', 'amb-02', 'amb-2'],
  'hannan': ['bl8mmkoiocapzn40zcjcjvj61ii2', 'alhannan@ambrits.com', 'alhannan2327@gmail.com', 'al hannan', 'amb-01', 'amb-1', 'amb-002', 'amb-02', 'amb-2'],
  'amb-01': ['bl8mmkoiocapzn40zcjcjvj61ii2', 'alhannan@ambrits.com', 'alhannan2327@gmail.com', 'al hannan', 'hannan', 'amb-1', 'amb-002', 'amb-02', 'amb-2'],
  'amb-1': ['bl8mmkoiocapzn40zcjcjvj61ii2', 'alhannan@ambrits.com', 'alhannan2327@gmail.com', 'al hannan', 'hannan', 'amb-01', 'amb-002', 'amb-02', 'amb-2'],
  'amb-002': ['bl8mmkoiocapzn40zcjcjvj61ii2', 'alhannan@ambrits.com', 'alhannan2327@gmail.com', 'al hannan', 'hannan', 'amb-01', 'amb-02', 'amb-2'],
  'amb-02': ['bl8mmkoiocapzn40zcjcjvj61ii2', 'alhannan@ambrits.com', 'alhannan2327@gmail.com', 'al hannan', 'hannan', 'amb-01', 'amb-002', 'amb-2'],
  'amb-2': ['bl8mmkoiocapzn40zcjcjvj61ii2', 'alhannan@ambrits.com', 'alhannan2327@gmail.com', 'al hannan', 'hannan', 'amb-01', 'amb-002', 'amb-02'],

  // Habiba (UID in AIMS: qrgmT9wSnbMz65TVSkxLErJ25vr1)
  'qrgmt9wsnbmz65tvskxlerj25vr1': ['habiba22@ambrits.com', 'habiba@ambrits.com', 'habiba', 'habiba sultana', 'habiba tariq', 'amb-qrgm', 'amb-001'],
  'habiba22@ambrits.com': ['qrgmt9wsnbmz65tvskxlerj25vr1', 'habiba@ambrits.com', 'habiba', 'habiba sultana', 'habiba tariq', 'amb-qrgm', 'amb-001'],
  'habiba@ambrits.com': ['qrgmt9wsnbmz65tvskxlerj25vr1', 'habiba22@ambrits.com', 'habiba', 'habiba sultana', 'habiba tariq', 'amb-qrgm', 'amb-001'],
  'habiba': ['qrgmt9wsnbmz65tvskxlerj25vr1', 'habiba22@ambrits.com', 'habiba@ambrits.com', 'habiba sultana', 'habiba tariq', 'amb-qrgm', 'amb-001'],
  'amb-qrgm': ['qrgmt9wsnbmz65tvskxlerj25vr1', 'habiba22@ambrits.com', 'habiba@ambrits.com', 'habiba sultana', 'habiba tariq', 'amb-001'],
  'amb-001': ['qrgmt9wsnbmz65tvskxlerj25vr1', 'habiba22@ambrits.com', 'habiba@ambrits.com', 'habiba sultana', 'habiba tariq', 'amb-qrgm'],

  // Safa Mahveen
  'safa@ambrits.com': ['safa', 'safa mahveen', 'amb-m4qr', 'amb-003', 'amb-03', 'amb-3', 'amb-011', 'amb-11'],
  'safa': ['safa@ambrits.com', 'safa mahveen', 'amb-m4qr', 'amb-003', 'amb-03', 'amb-3', 'amb-011', 'amb-11'],
  'safa mahveen': ['safa@ambrits.com', 'safa', 'amb-m4qr', 'amb-003', 'amb-03', 'amb-3', 'amb-011', 'amb-11'],
  'amb-m4qr': ['safa@ambrits.com', 'safa', 'safa mahveen', 'amb-003', 'amb-03', 'amb-3', 'amb-011', 'amb-11'],
  'amb-003': ['safa@ambrits.com', 'safa', 'safa mahveen', 'amb-m4qr', 'amb-03', 'amb-3', 'amb-011', 'amb-11'],
  'amb-03': ['safa@ambrits.com', 'safa', 'safa mahveen', 'amb-m4qr', 'amb-003', 'amb-3', 'amb-011', 'amb-11'],
  'amb-3': ['safa@ambrits.com', 'safa', 'safa mahveen', 'amb-m4qr', 'amb-003', 'amb-03', 'amb-011', 'amb-11'],
  'amb-011': ['safa@ambrits.com', 'safa', 'safa mahveen', 'amb-m4qr', 'amb-003', 'amb-03', 'amb-3', 'amb-11'],
  'amb-11': ['safa@ambrits.com', 'safa', 'safa mahveen', 'amb-m4qr', 'amb-003', 'amb-03', 'amb-3', 'amb-011'],

  // Sabita
  'sabita@ambrits.com': ['sabita', 'amb-005', 'amb-05', 'amb-5'],
  'sabita': ['sabita@ambrits.com', 'amb-005', 'amb-05', 'amb-5'],
  'amb-005': ['sabita@ambrits.com', 'sabita', 'amb-05', 'amb-5'],
  'amb-05': ['sabita@ambrits.com', 'sabita', 'amb-005', 'amb-5'],
  'amb-5': ['sabita@ambrits.com', 'sabita', 'amb-005', 'amb-05'],

  // SYID
  'syid@ambrits.com': ['syid', 'syed', 'amb-004', 'amb-04', 'amb-4'],
  'syid': ['syid@ambrits.com', 'amb-004', 'amb-04', 'amb-4', 'syed'],
  'amb-004': ['syid@ambrits.com', 'syid', 'syed', 'amb-04', 'amb-4'],
  'amb-04': ['syid@ambrits.com', 'syid', 'syed', 'amb-004', 'amb-4'],
  'amb-4': ['syid@ambrits.com', 'syid', 'syed', 'amb-004', 'amb-04'],
};

/**
 * Fetch all active/pending AIMS incentives grouped by user ID and email.
 * STRICT READ-ONLY.
 */
async function _getAimsIncentivesSummary() {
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

    // Pure 100% live AIMS records — only counselors (AL Hannan & Habiba) have student admissions in AIMS

    // Ensure items are sorted descending by date (newest first)
    Object.values(incentiveMap).forEach(record => {
      if (Array.isArray(record.items)) {
        record.items.sort((a, b) => {
          const da = a.date || a.rawDate || '';
          const db = b.date || b.rawDate || '';
          return String(db).localeCompare(String(da));
        });
        // Count tracks
        record.regularCount = record.items.filter(i => !i.track?.includes('Fast')).length;
        record.fastTrackCount = record.items.filter(i => i.track?.includes('Fast')).length;
        record.reviewCount = record.items.filter(i => i.reviewBonus > 0).length;
      }
    });

    return incentiveMap;
  } catch (err) {
    console.warn('[AIMS Adapter] Error reading AIMS incentives (read-only):', err);
    return {};
  }
}

/**
 * Real enrollment count for the current calendar month, read-only from AIMS
 * students collection. Used by the Departmental KPIs tab (Admissions card)
 * instead of a hardcoded number.
 */
export async function getAimsMonthlyEnrollmentCount() {
  if (!isAimsConfigured) return null;
  try {
    await ensureAimsAuth();
    const db = getAimsDb();
    if (!db) return null;

    const studentsSnap = await getDocs(collection(db, 'students'));
    const now = new Date();
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    let count = 0;
    studentsSnap.docs.forEach((d) => {
      const s = d.data();
      const dateStr = s.startDate || s.admissionDate || '';
      if (typeof dateStr === 'string' && dateStr.startsWith(ym)) count++;
    });
    return count;
  } catch (err) {
    console.warn('[AIMS Adapter] Error reading enrollment count (read-only):', err);
    return null;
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
export const getAimsStaffUsers = () => cachedRead('users', _getAimsStaffUsers);
export const getAimsStaffSalaries = () => cachedRead('salaries', _getAimsStaffSalaries);
export const getAimsIncentivesSummary = () => cachedRead('incentives', _getAimsIncentivesSummary);
