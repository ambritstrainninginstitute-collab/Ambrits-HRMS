// web/src/modules/hrms/services/AimsAdapter.js
// Bridge to AIMS (ambrits-training-hub). The browser never signs in to AIMS: the admin-only 'aimsData' callable
// (functions-alerts) reads users, students and Active|Pending incentives on the server. The client never writes AIMS;
// the paid-salary expense is written/deleted server-side by a trigger on hrms_payslips.

import { httpsCallable } from 'firebase/functions';
import { functions, auth } from '../../../config/firebase';
import { isExcludedAccount, normalizeEmployeeData } from './hrmsAccountUtils';
import { canReadAims } from '../config/accessControl';

export const isAimsConfigured = true;

function getCallerProfile() {
  try {
    const raw = typeof window !== 'undefined' && window.sessionStorage?.getItem('ambrits_profile_cache');
    if (raw) {
      const p = JSON.parse(raw);
      if (p && (p.role || p.email || p.moduleAccess)) return p;
    }
  } catch (_) {}
  const u = auth?.currentUser;
  return u ? { id: u.uid, email: u.email } : null;
}

// Every payroll and employee-list refresh reads AIMS, 3-4 times over. One shared callable result for 60s, with
// concurrent callers awaiting the same in-flight request. Read-only, as before.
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

// { users, students, incentives }: arrays of { id, ...fields }, timestamps as ISO strings. null when AIMS is unavailable
// (not an admin -> permission-denied, offline, server error); never throws, and a failure is never cached.
const getAimsData = () => cachedRead('aimsData', async () => {
  if (!canReadAims(getCallerProfile())) {
    return null;
  }
  try {
    return (await httpsCallable(functions, 'aimsData')()).data || null;
  } catch (err) {
    console.warn('[AIMS Adapter] aimsData unavailable:', err?.code || err?.message || err);
    return null;
  }
});

/**
 * Real active faculty & staff from the live AIMS (ambrits-training-hub) users collection.
 * Strict read-only. Zero mock data.
 */
export async function getAimsStaffUsers() {
  try {
    const users = (await getAimsData())?.users || [];
    const staff = [];
    users.forEach(({ id, ...data }) => {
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
        id,
        uid: id,
        employeeId: norm.employeeId || data.employeeId || `AMB-${id.slice(0, 4).toUpperCase()}`,
        name: norm.name || data.name || data.displayName || 'Staff Member',
        email: data.email || '',
        phone: data.phone || data.phoneNumber || '',
        role: norm.role || data.role || 'Staff',
        designation: norm.designation || data.designation || data.role || 'Faculty Trainer',
        department: norm.department || data.department || 'Academic Faculty',
        joiningDate: data.joiningDate || '2023-04-10',
        status: data.status || 'Active',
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
 * Strict read-only. Built from getAimsStaffUsers (same cached aimsData call).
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
  try {
    const users = (await getAimsData())?.users || [];
    const map = {};
    users.forEach(({ id, ...data }) => {
      const hikId = String(data.hikvisionId || '').trim();
      if (!hikId || hikId === '0') return;
      map[hikId] = {
        uid: id,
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

// Staff whose incentives come from AIMS: matched to an AIMS user, a known counselor alias, or a counselor by title.
// Only tells "AIMS down" apart from "no incentives" for them, so payroll never pays a silent 0.
// ponytail: title match is a heuristic; a counselor with another title and no AIMS match is missed (add an explicit flag then).
export function isAimsLinked(emp) {
  if (!emp) return false;
  const keys = [emp.aimsUid, emp.id, emp.employeeId, emp.rawEmployeeId, emp.email, emp.name].filter(Boolean).map((k) => String(k).toLowerCase().trim());
  return Boolean(emp.aimsUid) || keys.some((k) => KNOWN_STAFF_ALIASES[k]) || /counsel/i.test(`${emp.designation || ''} ${emp.role || ''}`);
}

/**
 * Fetch all active/pending AIMS incentives grouped by user ID and email.
 * STRICT READ-ONLY. null = AIMS not reachable (incentives unknown), never a silent {} that reads as "no incentives".
 */
export async function getAimsIncentivesSummary() {
  try {
    const aims = await getAimsData();
    if (!aims) return null;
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

    // 1. Live student enrollments from AIMS
    try {
      // Build staff lookup (UID <-> email <-> name)
      const staffLookup = {};
      (aims?.users || []).forEach(u => {
        const uid = u.id;
        const email = (u.email || '').toLowerCase().trim();
        const name = (u.name || u.displayName || '').toLowerCase().trim();
        const record = { uid, email, name };
        if (uid) staffLookup[uid] = record;
        if (email) staffLookup[email] = record;
        if (name) staffLookup[name] = record;
      });

      (aims?.students || []).forEach(s => {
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

        // Parse date (the server sends Firestore timestamps as ISO strings)
        let date = s.startDate || null;
        if (!date && typeof s.createdAt === 'string') {
          date = s.createdAt.split('T')[0];
        }
        if (!date && s.admissionDate) {
          date = s.admissionDate;
        }

        const item = {
          id: s.id,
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

    // 2. Also the explicit 'incentives' collection (the server sends only status Active|Pending)
    try {
      (aims?.incentives || []).forEach(data => {
        const userId = data.userId || data.staffId;
        const userEmail = (data.userEmail || data.email || '').toLowerCase().trim();
        const amount = Number(data.amount || 0);
        let date = data.date || null;
        if (!date && typeof data.createdAt === 'string') date = data.createdAt.split('T')[0];
        const item = { ...data, amount, date };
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
    return null;
  }
}

/**
 * Real enrollment count for the current calendar month, read-only from AIMS
 * students collection. Used by the Departmental KPIs tab (Admissions card)
 * instead of a hardcoded number.
 */
export async function getAimsMonthlyEnrollmentCount() {
  try {
    const students = (await getAimsData())?.students;
    if (!students) return null;
    const now = new Date();
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    let count = 0;
    students.forEach((s) => {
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
