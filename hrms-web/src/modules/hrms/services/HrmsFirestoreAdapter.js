// web/src/modules/hrms/services/HrmsFirestoreAdapter.js
// Production Firestore adapter — connects HRMS directly to live attendance & staff data.
// STRICT PROD SAFETY: Zero mutations to production 'users' and '/attendance/{date}/records'.

import { firestore, auth as fbAuth, storage } from '../../../config/firebase';
import {
  collection, doc, getDocs, getDocsFromServer, updateDoc, query, where, orderBy,
  serverTimestamp, setDoc, getDoc, addDoc, onSnapshot, deleteDoc, runTransaction, limit as fsLimit, deleteField, or
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject, listAll } from 'firebase/storage';
import AttendanceService from '../../../services/AttendanceService';
import { recordPrint } from '../../../services/payDayStore';
import SettingsService from '../../../services/SettingsService';
import { calcPayrollCycleWindow, calcPayoutCycleWindow, salaryDayOf } from '../../../services/salaryCycle';
import { COLLECTIONS } from '../../../config/constants';
import { getAimsIncentivesSummary, getAimsStaffUsers, getAimsMonthlyEnrollmentCount, isAimsLinked } from './AimsAdapter';
import { auditActor, ownIds, isOwnerAccount, keepSingleOwner, OWNER, isExcludedAccount, isExcludedFromPayroll, isInactiveEmployee, normalizeEmployeeData, areEmployeesSamePerson, resolveLegacySalaryDay, resolveCanonicalEmployeeId, layerHrmsOverride, localDateKey, recordMatchesEmployee, HR_INBOX, assertSafeWriteTarget, FORBIDDEN_WRITE_COLLECTIONS } from './hrmsAccountUtils';
import { initialNewHires, initialExitCases, initialExpenses } from '../mockData';
import { unusedLeaveDecision } from './unusedLeavePay';
import { perDayWage } from './wageBasis';
import { dayRecordOf } from './attendanceRules';
import { validateLeaveRequest } from './leaveLedger';
import { approvedLeaveByDate, cycleAttendance, allocateCover, lopFor, payableCycle, monthlyQuotaOf, leaverPayableDays, COVER_LEAVE_TYPE } from './payrollAttendance';
import { salaryOn, probationEndOf, savedBelongsToCycle, savedForCycle, paidEarlierOf, cycleRolloverFields, cycleIncentives, withSavedIncentive, exitKeyOf, overtimeHoursInCycle, assertPayrollPatch, paidRowLocked, loanAfterPayment, bankOf } from './payrollRules';
import { monthKeyOf } from '../components/payroll/payslipArchiveRows';
import { canReadAims } from '../config/accessControl';

export { matchAimsIncentives, assertSafeWriteTarget, FORBIDDEN_WRITE_COLLECTIONS };

const fs = firestore;

// ── Isolated HRMS Collection paths ─────────────────────────────────────────
const C = {
  employees:  'hrms_employees',
  payroll:    'hrms_payroll',
  candidates: 'hrms_candidates',
  assets:     'hrms_assets',
  settings:   'hrms_settings',
  auditLogs:  'hrms_audit_logs',
  outbox:     'hrms_expenses_outbox',
  onboarding: 'hrms_onboarding',
  offboarding:'hrms_offboarding',
  documents:  'hrms_documents',
  interviews: 'hrms_interviews',
  expenses:   'hrms_expenses',
  goals:      'hrms_performance_goals',
  feedback:   'hrms_performance_feedback',
  appraisals: 'hrms_appraisals',
  notifications: 'hrms_notifications',
  jobPostings: 'hrms_job_postings',
  payslips: 'hrms_payslips',
};

// ── Leave balance accounting ───────────────────────────────────────────────
// Leave type codes are inconsistent across entry points: the admin "Record
// Staff Leave" modal writes 'CL'/'SL', while the employee apply modal writes
// 'casual'/'sick'. Both must resolve to the same balance bucket.
const LEAVE_TYPE_TO_BALANCE_FIELD = {
  cl: 'casual', casual: 'casual',
  sl: 'sick', sick: 'sick',
  el: 'earned', earned: 'earned',
  al: 'unpaid', unpaid: 'unpaid', lop: 'unpaid',
};

export const DEFAULT_LEAVE_BALANCE = { casual: 6, sick: 6, earned: 0, unpaid: 0 };

export function resolveBalanceField(leaveType) {
  const key = String(leaveType || '').trim().toLowerCase();
  // Unmapped/unknown types fall to 'unpaid' so an approval never silently
  // deducts from a real entitlement bucket it wasn't meant to touch.
  return LEAVE_TYPE_TO_BALANCE_FIELD[key] || 'unpaid';
}

function isApprovedStatus(status) {
  return String(status || '').trim().toLowerCase() === 'approved';
}

/**
 * Locate the hrms_employees doc ref for a leave request's employeeId.
 * Docs are keyed by canonical employeeId (e.g. AMB-001), but legacy records
 * may be keyed by UID — fall back to a field query in that case.
 * Returns null when no employee record exists (balance is then not tracked).
 */
async function resolveEmployeeDocRef(employeeId) {
  if (!employeeId) return null;
  const directRef = doc(fs, C.employees, String(employeeId));
  const directSnap = await getDoc(directRef);
  if (directSnap.exists() && !isStubEmployeeDoc(directSnap.data?.())) return directRef;

  const q = query(
    collection(fs, C.employees),
    where('employeeId', '==', String(employeeId)),
    fsLimit(1),
  );
  const snap = await getDocs(q);
  if (!snap.empty) return doc(fs, C.employees, snap.docs[0].id);
  return directSnap.exists() ? directRef : null;
}

// A doc with no name, employeeId or uid is not a person: an old appraisal save filed AL Hannan's pay under
// hrms_employees/AMB-002 this way, and every later write by that id landed on the stub instead of his record.
export const isStubEmployeeDoc = (d) => !d?.name && !d?.employeeId && !d?.uid;

/**
 * Atomically apply a leave-balance delta alongside a leave-request write.
 * `deltaDays` is negative to consume balance, positive to restore it.
 */
async function applyLeaveBalanceDelta(employeeRef, leaveType, deltaDays) {
  if (!employeeRef || !deltaDays) return;
  const field = resolveBalanceField(leaveType);
  await runTransaction(fs, async (tx) => {
    const empSnap = await tx.get(employeeRef);
    if (!empSnap.exists()) return;
    const current = { ...DEFAULT_LEAVE_BALANCE, ...(empSnap.data().leaveBalance || {}) };
    const next = Number(current[field] || 0) + Number(deltaDays);
    tx.update(employeeRef, {
      leaveBalance: { ...current, [field]: next },
      updatedAt: serverTimestamp(),
    });
  });
}

// ── In-app notifications (hrms_notifications) ──────────────────────────────
// One doc per message. `employeeId` is the recipient: a business id for a
// staff member, or HR_INBOX for the HR team. Best-effort by design — a failed
// notification must never fail (or roll back) the approval that caused it.
async function notify(employeeId, { type, title, body = '', link = '' }) {
  if (!employeeId) return;
  try {
    await addDoc(collection(fs, C.notifications), {
      employeeId, type, title, body, link, read: false, createdAt: serverTimestamp(),
    });
  } catch (e) {
    console.warn('[HrmsFirestoreAdapter] notify notice:', e?.message || e);
  }
}

// Newest 30 for the given recipient ids (a staff member's ownIds, or
// [HR_INBOX]). Needs the (employeeId, createdAt desc) composite index.
function subscribeToNotifications(employeeIds, callback) {
  if (!employeeIds?.length) { callback([]); return () => {}; }
  try {
    const q = query(collection(fs, C.notifications),
      where('employeeId', 'in', employeeIds), orderBy('createdAt', 'desc'), fsLimit(30));
    return onSnapshot(q, (snap) => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))), (err) => {
      console.warn('[HrmsFirestoreAdapter] subscribeToNotifications error:', err);
      callback([]);
    });
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] subscribeToNotifications error:', err);
    return () => {};
  }
}

async function markNotificationRead(id) {
  await updateDoc(doc(fs, C.notifications, id), { read: true });
}

// A paid payslip's amounts were edited: the payroll sheet's Paid row for that same cycle shows the new net too.
async function syncPaidPayrollNet(employeeId, cycleEndDate, net) {
  assertSafeWriteTarget(C.payroll);
  const ref = doc(fs, C.payroll, `pay-${employeeId}`);
  const s = (await getDoc(ref)).data();
  if (s?.status !== 'Paid' || !cycleEndDate || s.cycleEndDate !== cycleEndDate) return false; // a later cycle: nothing to match
  await updateDoc(ref, { netSalary: Number(net) });
  return true;
}

// Opened = gone: the notification is deleted, not kept as read (like a phone notification).
async function dismissNotification(id) {
  await deleteDoc(doc(fs, C.notifications, id));
}

export async function logAudit(action, actor = null, entity, entityId, diff = {}) {
  // Auto-resolve actor from Firebase Auth if not explicitly provided
  const resolvedActor = auditActor(actor, fbAuth.currentUser?.email);
  const payload = {
    action,
    actor: resolvedActor,
    entity,
    entityId,
    diff,
    timestamp: serverTimestamp(),
  };
  try {
    // Write to both collections — hrms_audit_logs (legacy) + hrms_audit_log (canonical)
    await Promise.all([
      addDoc(collection(fs, C.auditLogs), payload),
      addDoc(collection(fs, 'hrms_audit_log'), payload),
    ]);
  } catch (e) {
    console.warn('[HrmsFirestoreAdapter] Audit log notice:', e?.message || e);
  }
}

// ── Employees (Live Read-Only Tap from 'users' + Isolated Overrides) ─────────
function getCallerProfile(ownDoc = null) {
  if (ownDoc) return ownDoc;
  try {
    const raw = typeof window !== 'undefined' && window.sessionStorage?.getItem('ambrits_profile_cache');
    if (raw) {
      const p = JSON.parse(raw);
      if (p && (p.role || p.email || p.moduleAccess)) return p;
    }
  } catch (_) {}
  const u = fbAuth.currentUser;
  return u ? { id: u.uid, email: u.email } : null;
}

// Layers standalone hrms_employees docs onto the login list, then merges rows that are the same person.
// getEmployees and subscribeEmployees both build the staff list through this, so they cannot drift apart.
export function mergeEmployeeRows(rawList, standaloneHrmsEmployees, overridesMap) {
  standaloneHrmsEmployees.forEach(hrmsEmp => {
    if (!hrmsEmp || isExcludedAccount(hrmsEmp)) return;
    const matchIdx = rawList.findIndex(r => areEmployeesSamePerson(r, hrmsEmp, overridesMap));
    // A removed side record (an old AIMS stub sharing the person's AIMS id) must never hide a live person: Humaira vanished
    // this way and the face-machine check then kept re-creating her. Only the person's own record can mark them removed.
    if (matchIdx >= 0 && hrmsEmp.deleted && ![rawList[matchIdx].id, rawList[matchIdx].uid].includes(hrmsEmp.id)) return;
    if (matchIdx >= 0) {
      rawList[matchIdx] = layerHrmsOverride(rawList[matchIdx], hrmsEmp);
    } else {
      rawList.push(hrmsEmp);
    }
  });

  // Multi-signal clustering deduplication
  const uniqueList = [];
  rawList.forEach(emp => {
    if (!emp || isExcludedAccount(emp)) return;
    const existingIdx = uniqueList.findIndex(u => areEmployeesSamePerson(u, emp, overridesMap));
    if (existingIdx === -1) {
      uniqueList.push(emp);
    } else {
      const existing = uniqueList[existingIdx];
      const aimsSource = emp.aimsUid ? emp : (existing.aimsUid ? existing : emp);
      const attSource = (emp.hikvisionId || emp.workSchedule?.useCustomSchedule) ? emp : existing;
      const isOwner = isOwnerAccount(existing) || isOwnerAccount(emp);
      uniqueList[existingIdx] = {
        ...existing,
        ...emp,
        name: isOwner ? OWNER.name : (aimsSource.name || existing.name || emp.name),
        email: isOwner ? OWNER.email : (aimsSource.email || existing.email || emp.email),
        employeeId: isOwner ? OWNER.employeeId : (aimsSource.employeeId || existing.employeeId || emp.employeeId),
        role: isOwner ? 'admin' : (aimsSource.role || existing.role || emp.role),
        department: isOwner ? OWNER.department : (aimsSource.department || existing.department || emp.department),
        designation: isOwner ? OWNER.designation : (aimsSource.designation || existing.designation || emp.designation),
        hikvisionId: isOwner ? OWNER.hikvisionId : (attSource.hikvisionId || existing.hikvisionId || emp.hikvisionId),
        workSchedule: attSource.workSchedule || existing.workSchedule || emp.workSchedule,
        salaryDay: attSource.workSchedule?.salaryDay || attSource.salaryDay || existing.salaryDay || emp.salaryDay, // payroll's own resolution: unchanged
        attendanceUid: isOwner ? OWNER.uid : (attSource.attendanceUid || attSource.id || existing.attendanceUid || emp.attendanceUid),
        authUid: isOwner ? OWNER.uid : (attSource.authUid || attSource.attendanceUid || attSource.id),
        phone: isOwner ? (existing.phone || emp.phone || OWNER.phone) : (emp.phone || existing.phone || ''),
        aimsUid: aimsSource.aimsUid || existing.aimsUid || emp.aimsUid,
        aimsEmail: aimsSource.aimsEmail || existing.aimsEmail || emp.aimsEmail,
      };
    }
  });

  // Final safeguard: at most ONE row for the owner (his two logins), never touching anyone else
  uniqueList.splice(0, uniqueList.length, ...keepSingleOwner(uniqueList));
  return uniqueList;
}

async function getEmployees() {
  let rawList = [];
  let isScopedToSelf = false;
  let ownProfile = null;
  // Asked together with the full list below: a non-admin is refused the list and then needs exactly these two,
  // so they arrive in one database trip instead of three in a row (each ~0.3 s to the US database).
  const myUid = fbAuth.currentUser?.uid;
  const ownP = myUid ? getDoc(doc(fs, COLLECTIONS.USERS, myUid)) : null;
  const mineP = myUid ? getDocs(query(collection(fs, C.employees), where('uid', '==', myUid))) : null;
  ownP?.catch(() => {}); mineP?.catch(() => {}); // admins never await these

  // 1. Live read from production 'users' collection
  try {
    const snap = await getDocs(collection(fs, COLLECTIONS.USERS));
    rawList = snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(emp => !isExcludedAccount(emp));
  } catch (err) {
    // Non-admins may not list `users` (rules are not filters), so read only
    // the caller's own profile. Never fall back to a sessionStorage list: it
    // can hold every employee's record cached by an earlier admin session in
    // the same tab.
    // Logged loudly: for an admin this denial silently empties the whole staff
    // list (their own profile is then dropped by isExcludedAccount), which
    // looks like "no data" rather than "permission denied".
    console.error('[HRMS] users list denied — staff list will be empty:', err.code || err.message);
    isScopedToSelf = true;
    const uid = fbAuth.currentUser?.uid;
    if (uid) {
      try {
        const own = uid === myUid ? await ownP : await getDoc(doc(fs, COLLECTIONS.USERS, uid));
        if (own.exists()) {
          rawList = [{ id: own.id, ...own.data() }];
          ownProfile = { id: own.id, ...own.data() };
        }
      } catch (_) {}
    }
  }

  if (!ownProfile && fbAuth.currentUser?.uid) {
    const me = rawList.find(d => d.id === fbAuth.currentUser.uid);
    if (me) ownProfile = me;
  }
  const callerProfile = getCallerProfile(ownProfile);

  // 2. Read isolated HRMS overrides and standalone employees from 'hrms_employees'
  const overridesMap = {};
  const standaloneHrmsEmployees = [];
  try {
    // Same scoping for a non-admin: only their own hrms_employees doc.
    const uid = fbAuth.currentUser?.uid;
    const hrmsSnap = await (isScopedToSelf && uid
      ? (uid === myUid ? mineP : getDocs(query(collection(fs, C.employees), where('uid', '==', uid))))
      : getDocs(collection(fs, C.employees)));
    hrmsSnap.forEach(d => {
      const data = d.data();
      overridesMap[d.id] = data;
      standaloneHrmsEmployees.push({ id: d.id, ...data });
    });
  } catch (e) {
    console.warn('[HrmsFirestoreAdapter] Read hrms_employees warning:', e);
  }

  // 1b. Live read from AIMS Firestore (ambrits-training-hub) 'users' collection
  try {
    const aimsStaff = canReadAims(callerProfile) ? await getAimsStaffUsers() : []; // aimsData is payroll-admin only
    if (aimsStaff && aimsStaff.length > 0) {
      aimsStaff.forEach(aimsEmp => {
        if (!aimsEmp || isExcludedAccount(aimsEmp)) return;
        const matchIdx = rawList.findIndex(r => areEmployeesSamePerson(r, aimsEmp, overridesMap));
        if (matchIdx >= 0) {
          const attEmp = rawList[matchIdx];
          rawList[matchIdx] = {
            ...attEmp,
            // AIMS authoritative profile data:
            name: aimsEmp.name || attEmp.name,
            email: aimsEmp.email || attEmp.email,
            employeeId: aimsEmp.employeeId || attEmp.employeeId,
            role: aimsEmp.role || attEmp.role,
            designation: aimsEmp.designation || attEmp.designation,
            department: aimsEmp.department || attEmp.department,
            baseSalary: attEmp.baseSalary,
            // Biometric and attendance DB authority:
            hikvisionId: attEmp.hikvisionId || aimsEmp.hikvisionId,
            attendanceUid: attEmp.id,
            authUid: attEmp.authUid || attEmp.id,
            workSchedule: attEmp.workSchedule || aimsEmp.workSchedule,
            salaryDay: attEmp.workSchedule?.salaryDay || attEmp.salaryDay || aimsEmp.salaryDay,
            aimsUid: aimsEmp.id,
            aimsEmail: aimsEmp.email,
          };
        } else {
          rawList.push(aimsEmp);
        }
      });
    }
  } catch (aimsErr) {
    console.warn('[HrmsFirestoreAdapter] Error fetching AIMS staff:', aimsErr);
  }

  const uniqueList = mergeEmployeeRows(rawList, standaloneHrmsEmployees, overridesMap);

  const formatted = uniqueList.map(emp => {
    const norm = normalizeEmployeeData(emp);
    const override = overridesMap[emp.id] ||
                     overridesMap[emp.attendanceUid] ||
                     overridesMap[emp.aimsUid] ||
                     overridesMap[emp.employeeId] ||
                     overridesMap[norm.employeeId] ||
                     overridesMap[emp.rawEmployeeId] ||
                     overridesMap[(emp.email || '').toLowerCase().trim()] ||
                     overridesMap[(norm.email || '').toLowerCase().trim()] ||
                     Object.values(overridesMap).find(o => areEmployeesSamePerson(o, emp)) ||
                     {};
    // Salary comes only from HRMS (hrms_employees). AIMS is read for incentives only.
    const baseSalary = Number(override.baseSalary || 0);
    const notInAims = !override.baseSalary; // legacy name: means "salary not set"

    // Real client custom salary date from workSchedule.salaryDay
    const salaryDay = Number(
      override.salaryDay ||
      override.workSchedule?.salaryDay ||
      emp.workSchedule?.salaryDay ||
      emp.salaryDay ||
      emp.cycleCutoffDay ||
      resolveLegacySalaryDay(norm.employeeId)
    );

    const workSchedule = emp.workSchedule?.useCustomSchedule ? emp.workSchedule : (SettingsService._resolveKnownStaffSchedule(emp) || emp.workSchedule || { salaryDay });

    const isOwner = isOwnerAccount(emp);
    const targetUid = isOwner ? OWNER.uid : (emp.attendanceUid || emp.id);

    return {
      id: targetUid,
      attendanceUid: targetUid,
      authUid: isOwner ? OWNER.uid : (emp.authUid || emp.attendanceUid || emp.id),
      aimsUid: emp.aimsUid,
      ...override,
      // the login record decides WFH (the employee app reads it); an old copy in hrms_employees must not hide or fake it
      allowWFH: typeof emp.allowWFH === 'boolean' ? emp.allowWFH : override.allowWFH,
      // someone the biometric machine added on its own: flagged so HR sees the New Hardware Joiner banner until they save the profile
      isHardwareDiscovered: Boolean(override.isHardwareDiscovered || emp.isHardwareDiscovered || emp.autoProvisionedFromHikvision),
      rawEmployeeId: emp.employeeId,
      employeeId: isOwner ? OWNER.employeeId : (emp.employeeId || norm.employeeId || emp.id),
      name: isOwner ? OWNER.name : (String(override.name || '').trim() || emp.name || norm.name || emp.displayName || 'Faculty Member'), // Employee Management's name wins over the login / AIMS copy
      role: isOwner ? 'admin' : (override.role || emp.role || norm.role || emp.jobTitle || 'Faculty Trainer'),
      designation: isOwner ? (emp.designation || OWNER.designation) : (override.designation || emp.designation || norm.designation || 'Faculty Trainer'),
      department: isOwner ? (emp.department || OWNER.department) : (override.department || emp.department || norm.department || 'Academic Faculty'),
      email: emp.email || norm.email || emp.aimsEmail || override.email || '',
      phone: emp.phone || emp.phoneNumber || '',
      dateOfBirth: emp.dateOfBirth || emp.dob || null,
      joiningDate: emp.joiningDate || (emp.createdAt?.toDate ? emp.createdAt.toDate().toISOString().split('T')[0] : (typeof emp.createdAt === 'string' ? emp.createdAt.split('T')[0] : '2024-01-01')),
      baseSalary,
      notInAims: isOwner ? false : notInAims,
      aimsWarning: isOwner ? null : (notInAims ? '⚠️ Salary not set' : null),
      status: override.status || emp.status || 'Active',
      avatar: emp.avatar || emp.photoURL || null,
      hikvisionId: isOwner ? OWNER.hikvisionId : ((emp.hikvisionId && String(emp.hikvisionId).length <= 5) ? String(emp.hikvisionId) : (norm.hikvisionId || '')),
      assignedAssets: override.assignedAssets || emp.assignedAssets || [],
      leaveBalance: override.leaveBalance || emp.leaveBalance || { ...DEFAULT_LEAVE_BALANCE },
      customLeaves: override.customLeaves || emp.customLeaves || null,
      monthlyPaidLeave: override.monthlyPaidLeave ?? emp.monthlyPaidLeave ?? null,
      performanceScore: override.performanceScore ?? emp.performanceScore ?? null, // no invented score
      workSchedule,
      salaryDay,
      cycleCutoffDay: salaryDay,
    };
  }).filter(emp => !isExcludedAccount(emp) && !emp.deleted); // deleted = removed by admin (soft, undo by clearing the flag)

  formatted.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  try { sessionStorage.setItem('ambrits_employees_cache', JSON.stringify(formatted)); } catch (_) {}
  return formatted;
}

function subscribeEmployees(callback) {
  try {
    return onSnapshot(collection(fs, COLLECTIONS.USERS), async (snap) => {
      let rawList = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(emp => !isExcludedAccount(emp));

      // 2. Read isolated HRMS overrides and standalone employees from 'hrms_employees'
      const overridesMap = {};
      const standaloneHrmsEmployees = [];
      try {
        const hrmsSnap = await getDocs(collection(fs, C.employees));
        hrmsSnap.forEach(d => {
          const data = d.data();
          overridesMap[d.id] = data;
          standaloneHrmsEmployees.push({ id: d.id, ...data });
        });
      } catch (_) {}

      const me = rawList.find(d => d.id === fbAuth.currentUser?.uid);
      const callerProfile = getCallerProfile(me || null);

      // 1. Fetch real active faculty & staff from AIMS users collection
      try {
        const aimsStaff = canReadAims(callerProfile) ? await getAimsStaffUsers() : [];
        if (aimsStaff && aimsStaff.length > 0) {
          aimsStaff.forEach(aimsEmp => {
            if (!aimsEmp || isExcludedAccount(aimsEmp)) return;
            const matchIdx = rawList.findIndex(r => areEmployeesSamePerson(r, aimsEmp, overridesMap));
            if (matchIdx >= 0) {
              rawList[matchIdx] = {
                ...aimsEmp,
                ...rawList[matchIdx],
                aimsUid: aimsEmp.id,
                aimsEmail: aimsEmp.email,
              };
            } else {
              rawList.push(aimsEmp);
            }
          });
        }
      } catch (aimsErr) {
        console.warn('[HrmsFirestoreAdapter] Error fetching AIMS staff in subscribe:', aimsErr);
      }

      const uniqueList = mergeEmployeeRows(rawList, standaloneHrmsEmployees, overridesMap);

      const formatted = uniqueList.map(emp => {
        const norm = normalizeEmployeeData(emp);
        const override = overridesMap[emp.id] ||
                         overridesMap[emp.attendanceUid] ||
                         overridesMap[emp.aimsUid] ||
                         overridesMap[emp.employeeId] ||
                         overridesMap[norm.employeeId] ||
                         overridesMap[emp.rawEmployeeId] ||
                         overridesMap[(emp.email || '').toLowerCase().trim()] ||
                         overridesMap[(norm.email || '').toLowerCase().trim()] ||
                         Object.values(overridesMap).find(o => areEmployeesSamePerson(o, emp)) ||
                         {};
        // Salary comes only from HRMS (hrms_employees). AIMS is read for incentives only.
        const baseSalary = Number(override.baseSalary || 0);
        const notInAims = !override.baseSalary; // legacy name: means "salary not set"

        // Real client custom salary date from workSchedule.salaryDay
        const salaryDay = Number(
          override.salaryDay ||
          override.workSchedule?.salaryDay ||
          emp.workSchedule?.salaryDay ||
          emp.salaryDay ||
          emp.cycleCutoffDay ||
          resolveLegacySalaryDay(norm.employeeId)
        );

        const workSchedule = emp.workSchedule?.useCustomSchedule ? emp.workSchedule : (SettingsService._resolveKnownStaffSchedule(emp) || emp.workSchedule || { salaryDay });

        const isOwner = isOwnerAccount(emp);
        const targetUid = isOwner ? OWNER.uid : (emp.attendanceUid || emp.id);

        return {
          id: targetUid,
          attendanceUid: targetUid,
          authUid: isOwner ? OWNER.uid : (emp.authUid || emp.attendanceUid || emp.id),
          aimsUid: emp.aimsUid,
          ...override,
          rawEmployeeId: emp.employeeId,
          employeeId: isOwner ? OWNER.employeeId : (emp.employeeId || norm.employeeId || emp.id),
          name: isOwner ? OWNER.name : (String(override.name || '').trim() || emp.name || norm.name || emp.displayName || 'Faculty Member'), // Employee Management's name wins over the login / AIMS copy
          role: isOwner ? 'admin' : (override.role || emp.role || norm.role || emp.jobTitle || 'Faculty Trainer'),
          designation: isOwner ? (emp.designation || OWNER.designation) : (override.designation || emp.designation || norm.designation || 'Faculty Trainer'),
          department: isOwner ? (emp.department || OWNER.department) : (override.department || emp.department || norm.department || 'Academic Faculty'),
          email: emp.email || norm.email || emp.aimsEmail || override.email || '',
          phone: emp.phone || emp.phoneNumber || '',
          dateOfBirth: emp.dateOfBirth || emp.dob || null,
          joiningDate: emp.joiningDate || (emp.createdAt?.toDate ? emp.createdAt.toDate().toISOString().split('T')[0] : (typeof emp.createdAt === 'string' ? emp.createdAt.split('T')[0] : '2024-01-01')),
          baseSalary,
          notInAims: isOwner ? false : notInAims,
          aimsWarning: isOwner ? null : (notInAims ? '⚠️ Salary not set' : null),
          status: override.status || emp.status || 'Active',
          avatar: emp.avatar || emp.photoURL || null,
          hikvisionId: isOwner ? OWNER.hikvisionId : ((emp.hikvisionId && String(emp.hikvisionId).length <= 5) ? String(emp.hikvisionId) : (norm.hikvisionId || '')),
          assignedAssets: override.assignedAssets || emp.assignedAssets || [],
          leaveBalance: override.leaveBalance || emp.leaveBalance || { ...DEFAULT_LEAVE_BALANCE },
          customLeaves: override.customLeaves || emp.customLeaves || null,
          monthlyPaidLeave: override.monthlyPaidLeave ?? emp.monthlyPaidLeave ?? null,
          performanceScore: override.performanceScore ?? emp.performanceScore ?? null, // no invented score
          workSchedule,
          salaryDay,
          cycleCutoffDay: salaryDay,
        };
      }).filter(emp => !isExcludedAccount(emp) && !emp.deleted); // deleted = removed by admin (soft, undo by clearing the flag)

      formatted.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      try { sessionStorage.setItem('ambrits_employees_cache', JSON.stringify(formatted)); } catch (_) {}
      callback(formatted);
    }, (err) => {
      if (err?.code !== 'permission-denied') return console.warn('[HrmsFirestoreAdapter] subscribeEmployees listener:', err);
      // Employees may not list all users: fall back to getEmployees, which scopes to self on denial.
      getEmployees().then(callback).catch((e) => console.warn('[HrmsFirestoreAdapter] subscribeEmployees fallback:', e));
    });
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] subscribeEmployees error:', err);
    return () => {};
  }
}

// ── MAANG-GRADE ISOLATED WRITES: Strict writes ONLY to hrms_* collections ────
async function addEmployee(employeeData) {
  assertSafeWriteTarget(C.employees);
  const empId = employeeData.employeeId || `emp-${Date.now()}`;
  // One person, one record: an id or email already on the team is edited in Employee Management, never added again.
  const email = String(employeeData.email || '').trim().toLowerCase();
  for (const [col, field, v] of [[C.employees, 'employeeId', empId], [COLLECTIONS.USERS, 'employeeId', empId], [C.employees, 'email', email], [COLLECTIONS.USERS, 'email', email]]) {
    if (!v) continue;
    const hit = (await getDocs(query(collection(fs, col), where(field, '==', v), fsLimit(1))).catch(() => null))?.docs?.[0];
    if (hit && ![empId, employeeData.uid, employeeData.attendanceUid, employeeData.authUid].includes(hit.id) && !hit.data()?.deleted) throw new Error(`${v} already belongs to an employee — edit that record instead of adding a new one.`);
  }
  const docRef = doc(fs, C.employees, empId);
  const payload = {
    ...employeeData,
    employeeId: empId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(docRef, payload, { merge: true });
  await logAudit('CREATE_EMPLOYEE', 'admin', C.employees, empId, payload);
  return { id: empId, ...payload };
}

function stripUndefinedFields(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj) || obj instanceof Date) return obj;
  return Object.entries(obj).reduce((acc, [k, v]) => {
    if (v !== undefined) {
      acc[k] = v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date)
        ? stripUndefinedFields(v)
        : v;
    }
    return acc;
  }, {});
}

async function updateEmployee(id, patch) {
  assertSafeWriteTarget(C.employees);
  if (!id) throw new Error('updateEmployee called without an employee id');

  // Resolve to the canonical doc before writing. setDoc(merge:true) CREATES a
  // document when the id does not exist, so an UPDATE called with an auth UID
  // instead of an employeeId silently invents a second, nameless employee —
  // the ghost-employee bug. Callers legitimately hold either identifier
  // (the payroll sheet passes empDocId, which can be a UID), so resolve here,
  // once, rather than trusting every caller to pass the right one.
  let docRef = doc(fs, C.employees, id);
  const direct = await getDoc(docRef);
  if (!direct.exists() || isStubEmployeeDoc(direct.data())) {
    const byField = await getDocs(query(
      collection(fs, C.employees), where('employeeId', '==', id), fsLimit(1)
    ));
    const byUid = byField.empty
      ? await getDocs(query(collection(fs, C.employees), where('uid', '==', id), fsLimit(1)))
      : byField;
    if (!byUid.empty) docRef = byUid.docs[0].ref;
    else if (direct.exists()) { /* nameless doc with no better match (e.g. a uid-keyed override): keep writing to it */ }
    // A login-only person (e.g. a biometric joiner) has a users/<uid> record but no HR doc yet:
    // their first save creates hrms_employees/<uid>, linked by uid. Anything else is still refused.
    else if ((await getDoc(doc(fs, COLLECTIONS.USERS, id))).exists()) patch = { ...patch, uid: id };
    // AIMS-only staff (listed from AIMS, no login here): same, hrms_employees/<aims uid>, matched back by id.
    else if ((await getAimsStaffUsers()).some((s) => s.id === id)) patch = { ...patch, uid: id, aimsUid: id };
    else {
      // Called with the business id (AMB-007) of a login-only person: their login carries it, so file the HR doc under that login.
      const login = (await getDocs(query(collection(fs, COLLECTIONS.USERS), where('employeeId', '==', id), fsLimit(1))).catch(() => null))?.docs?.[0];
      if (!login) throw new Error(`updateEmployee: no employee matches "${id}" — refusing to create one`);
      docRef = doc(fs, C.employees, login.id);
      patch = { ...patch, uid: login.id, employeeId: id };
    }
  }

  // Access is edited on the login (Settings → User access), never here; the rules refuse these keys on an HR record, and a
  // profile save spreads the merged record (login role included), which failed the whole save for a first-time HR doc.
  const { role: _role, moduleAccess: _ma, canManageAttendance: _cma, ...withoutAccess } = patch || {};
  const cleanPatch = stripUndefinedFields(withoutAccess);
  await setDoc(docRef, { ...cleanPatch, updatedAt: serverTimestamp() }, { merge: true });
  // One salary day everywhere: the attendance app reads the login copy, so every HR save of it (profile, payroll sheet,
  // shift rules) updates users/<uid>.workSchedule.salaryDay too. No login (AIMS-only, biometric not yet linked): nothing to sync.
  // Same for the name: Employee Management is the master, the login copy follows (the server then renames old leave and
  // attendance rows, see functions-alerts/profileSync.js).
  const day = Number(cleanPatch.salaryDay);
  const name = typeof cleanPatch.name === 'string' ? cleanPatch.name.trim() : '';
  if (day || name) {
    const saved = (await getDoc(docRef)).data() || {};
    const uid = cleanPatch.uid || saved.uid || (await getDocs(query(collection(fs, COLLECTIONS.USERS),
      where('employeeId', '==', saved.employeeId || docRef.id), fsLimit(1))).catch(() => null))?.docs?.[0]?.id;
    const loginPatch = { ...(day ? { 'workSchedule.salaryDay': day } : {}), ...(name ? { name } : {}) };
    if (uid) await updateDoc(doc(fs, COLLECTIONS.USERS, uid), loginPatch)
      .catch((e) => console.warn('[HRMS] login copy not synced:', e?.code || e?.message));
  }
  await logAudit('UPDATE_EMPLOYEE', 'admin', C.employees, docRef.id, cleanPatch);
  return { success: true, id: docRef.id, patch: cleanPatch };
}

// Saved copy of one employee's payslip for one month: hrms_payslips/<employeeId>_<YYYY-MM>.
// The payslip is frozen as it was when paid, so later payroll edits never change a past month.
// Employee withdraws their own PENDING leave (no balance was deducted). Rules allow only this exact patch.
async function withdrawLeaveRequest(id) {
  // Only a still-pending request can be withdrawn; an approved one already deducted balance.
  const ref = doc(fs, 'leaveRequests', id);
  if (!/^pending/i.test(String((await getDoc(ref)).data()?.status || ''))) throw new Error('Only a pending leave can be withdrawn.');
  await updateDoc(ref, { status: 'Cancelled', cancelledBy: 'employee', updatedAt: serverTimestamp() });
  return { success: true, id };
}

// ESS correction request -> the adminAlerts type the admin Attendance > Requests list reads; HR approves via the edit-time modal.
async function requestAttendanceCorrection({ userId, employeeName, date, inTime, outTime, reason, checkInTime, checkOutTime }) {
  const ref = await addDoc(collection(fs, 'adminAlerts'), {
    type: 'missed_checkout_reason', correction: true, userId, employeeId: userId, employeeName: employeeName || 'Employee', date,
    requestedCheckIn: checkInTime, requestedCheckOut: checkOutTime, reason: String(reason).trim(),
    message: `${employeeName || 'Employee'} asks to correct ${date} to ${inTime}–${outTime}: ${String(reason).trim()}`,
    createdAt: serverTimestamp(), read: false,
  });
  return { id: ref.id };
}

// Employee asks HR for a month's payslip. Deterministic id = one request per employee+month; a repeat is refused by rules
// (create-only) and reported as already requested. HR is notified once, on the first request.
async function requestPayslip({ userId, employeeId, employeeName, monthKey }) {
  if (!userId || !employeeId || !/^\d{4}-(0[1-9]|1[0-2])$/.test(String(monthKey))) throw new Error('Payslip request needs an employee and a month.');
  const id = `payslipreq_${employeeId}_${monthKey}`;
  const name = employeeName || 'Employee';
  const message = `${name} requests the payslip for ${monthKey}.`;
  try {
    await setDoc(doc(fs, 'adminAlerts', id), { type: 'payslip_request', userId, employeeId, employeeName: name, monthKey, message, read: false, createdAt: serverTimestamp() });
  } catch (e) {
    if (e?.code === 'permission-denied') return { id, deduped: true };
    throw e;
  }
  await notify(HR_INBOX, { type: 'payslip', title: 'Payslip requested', body: message, link: '/hrms/payroll' });
  return { id, deduped: false };
}
async function getPayslipRequests() {
  const snap = await getDocs(query(collection(fs, 'adminAlerts'), where('type', '==', 'payslip_request'), where('read', '==', false)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => String(a.monthKey).localeCompare(String(b.monthKey)));
}
async function resolvePayslipRequest(id) {
  await updateDoc(doc(fs, 'adminAlerts', id), { read: true, resolved: true, resolvedAt: serverTimestamp() });
  return { id };
}

// Payslip doc id + body, shared by savePayslip and the atomic pay (settlePayment).
export function payslipDoc(payload) {
  const monthKey = monthKeyOf(payload);
  if (!payload?.employeeId || !/^\d{4}-\d{2}$/.test(monthKey)) throw new Error('Payslip needs an employee and a pay month.');
  const net = payload.netPay;
  if (net === '' || net == null || !Number.isFinite(Number(net)) || Number(net) < 0) throw new Error('Payslip net pay must be a number, 0 or more.');
  const { aimsIncentivesList, allAimsIncentivesList, runningCycleStart, runningCycleEnd, runningCycleIncentiveTotal, runningCycleIncentiveCount, ...slim } = payload; // long lists + next cycle's display-only totals the payslip never shows
  return { id: `${payload.employeeId}_${monthKey}`, monthKey, body: {
    employeeId: payload.employeeId, name: payload.name || '', department: payload.department || '',
    monthKey, year: Number(monthKey.slice(0, 4)), month: Number(monthKey.slice(5, 7)),
    cycleLabel: payload.cycleWindowLabel || '', netPay: Number(net),
    paidDate: payload.paidDate || '', payMethod: payload.payMethod || '',
    paymentProof: payload.paymentProof || null, paidBy: payload.paidBy || null,
    ...(payload.source === 'manual' ? { source: 'manual' } : {}), // HR typed it: aimsSalarySync never books it in AIMS
    data: JSON.parse(JSON.stringify(slim)), publishedAt: serverTimestamp(),
  } };
}

// createOnly: never overwrite a payslip already there (a Paid row's archive copy, or a typed payslip for a paid month).
// Otherwise merge: the fields Mark Paid and the server stamped (paidAt, AIMS sync state) survive an edit.
async function savePayslip(payload, { createOnly = false } = {}) {
  assertSafeWriteTarget(C.payslips);
  const { id, monthKey, body } = payslipDoc(payload);
  const ref = doc(fs, C.payslips, id);
  if (createOnly) {
    const created = await runTransaction(fs, async (tx) => {
      if ((await tx.get(ref)).exists()) return false;
      tx.set(ref, body);
      return true;
    });
    return { id, monthKey, created };
  }
  await setDoc(ref, body, { merge: true });
  return { id, monthKey, created: true };
}

// The mail stamp touches only its two fields, and only on a payslip still there: updateDoc fails on a missing doc, so a
// mail finishing after Undo cannot bring the payslip back. Returns false when the payslip is gone.
async function markPayslipMailed(payload, mailedTo) {
  assertSafeWriteTarget(C.payslips);
  try {
    await updateDoc(doc(fs, C.payslips, payslipDoc(payload).id), { 'data.mailedAt': localDateKey(new Date()), 'data.mailedTo': mailedTo });
    return true;
  } catch (e) { if (e?.code === 'not-found') return false; throw e; }
}

// HR asks the server to book a payslip in AIMS again after a failed sync: the trigger acts on a changed aimsRetry.
async function retryAimsSync(payslipId) {
  assertSafeWriteTarget(C.payslips);
  await updateDoc(doc(fs, C.payslips, payslipId), { aimsRetry: new Date().toISOString() });
}

const empIdOfPayId = (id) => (typeof id === 'string' && id.startsWith('pay-') ? id.slice(4) : null);

// Mark Paid in ONE transaction: payroll status + frozen payslip + loan recovered commit together or not at all.
// A second call (double click, second admin) finds status Paid and is refused, so the loan is recovered once.
const autoLeaveId = (empId, c) => `autoleave_${empId}_${c.date}_${c.field}`;

// One approved leave per converted day, so the employee's ledger and the leave screens show where the balance went.
function coverLeaveDoc(empId, name, c, by) {
  const type = COVER_LEAVE_TYPE[c.field];
  return {
    employeeId: empId, employeeName: name, name, userName: name, type, leaveType: type,
    fromDate: c.date, toDate: c.date, startDate: c.date, endDate: c.date,
    days: c.portion, totalDays: c.portion, halfDaySession: c.portion < 1 ? 'Auto' : null,
    status: 'approved', source: 'absent-conversion', approver: by,
    reason: 'Absent day converted to paid leave when salary was paid.',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  };
}

async function settlePayment({ id, patch, payslip, loanDelta = 0, employeeDocId, leaveCover = [], customLeaveQuota = false }) {
  assertSafeWriteTarget(C.payroll); assertSafeWriteTarget(C.payslips); assertSafeWriteTarget('leaveRequests');
  assertPayrollPatch(patch);
  const slip = payslipDoc(payslip);
  const payRef = doc(fs, C.payroll, id);
  const empId = empIdOfPayId(id);
  const empRef = (loanDelta || leaveCover.length) && employeeDocId ? await resolveEmployeeDocRef(employeeDocId) : null;
  if (leaveCover.length && !empRef) throw new Error('No employee record to take the paid leave from.');
  const res = await runTransaction(fs, async (tx) => {
    const cur = await tx.get(payRef);
    if (cur.exists() && cur.data()?.status === 'Paid') throw new Error('Already paid.');
    // Undo deletes the payslip, so one already there means this month was settled another way (e.g. typed): never pay it twice.
    if ((await tx.get(doc(fs, C.payslips, slip.id))).exists()) throw new Error(`A payslip for ${slip.monthKey} already exists. Check it in Payslip Archive before paying.`);
    const emp = empRef ? await tx.get(empRef) : null;
    const loan = emp?.exists() ? loanAfterPayment(emp.data().loan, loanDelta) : null;
    const body = { ...(empId ? { employeeId: empId } : {}), cycle: 'Current Cycle', ...patch, leaveCover, updatedAt: serverTimestamp() };
    const roll = patch.cycleEndDate && cur.exists() ? cycleRolloverFields(cur.data(), patch) : null;
    if (roll) { roll.clear.forEach((k) => { body[k] = deleteField(); }); body.previousCycle = roll.previousCycle; }
    body.incentiveTyped = !roll && cur.exists() && cur.data().customIncentive != null; // Undo must not leave an AIMS figure frozen as if HR typed it
    body.paidAt = serverTimestamp(); // server time of the Mark Paid click (paidDate = payment date HR picked); after rollover so it is never cleared
    const empUpdate = loan ? { loan } : {};
    if (leaveCover.length) {
      const balance = { ...DEFAULT_LEAVE_BALANCE, ...(emp?.data()?.leaveBalance || {}) };
      leaveCover.forEach((c) => {
        if (c.field !== 'monthly') {
          // The sheet was worked out from this balance; if it moved since, what HR saw is no longer true. Custom quotas live elsewhere.
          if (!customLeaveQuota && Number(balance[c.field]) < c.portion) throw new Error('This employee\'s leave balance changed. Press "Refresh cycle & incentives" and check the row.');
          balance[c.field] = Math.max(0, Number(balance[c.field]) - c.portion);
        }
        tx.set(doc(fs, 'leaveRequests', autoLeaveId(empId, c)), coverLeaveDoc(empId, patch.name || payslip?.name || '', c, patch.paidBy || 'HR'));
      });
      if (leaveCover.some((c) => c.field !== 'monthly')) empUpdate.leaveBalance = balance;
    }
    tx.set(doc(fs, C.payslips, slip.id), { ...slip.body, paidAt: serverTimestamp() });
    tx.set(payRef, body, { merge: true });
    if (Object.keys(empUpdate).length) tx.update(empRef, empUpdate);
    return { success: true, id, loanApplied: !!loan, loan };
  });
  const who = empIdOfPayId(id);
  if (who) { try { await notify(who, { type: 'payslip', title: 'Salary paid', body: 'Your payslip for this cycle is ready.', link: '/hrms/portal/ess' }); } catch (_) { /* notify is best effort */ } }
  return res;
}

// Undo a payment atomically: status back, loan recovery reversed, converted leave given back, payslip withdrawn. Only a Paid row can be undone, once.
async function undoPayment({ id, patch, payslip, employeeDocId }) {
  assertSafeWriteTarget(C.payroll); assertSafeWriteTarget(C.payslips); assertSafeWriteTarget('leaveRequests');
  const slip = payslipDoc({ ...payslip, netPay: payslip?.netPay ?? 0 });
  const payRef = doc(fs, C.payroll, id);
  const empId = empIdOfPayId(id);
  const empRef = employeeDocId ? await resolveEmployeeDocRef(employeeDocId) : null;
  let proofPath = null;
  const res = await runTransaction(fs, async (tx) => {
    const cur = await tx.get(payRef);
    if (!cur.exists() || cur.data()?.status !== 'Paid') throw new Error('Not paid, nothing to undo.');
    const back = -(Number(cur.data().loanRecovered) || 0);
    const cover = Array.isArray(cur.data().leaveCover) ? cur.data().leaveCover : [];
    proofPath = cur.data().paymentProof?.path || null;
    const emp = empRef && (back || cover.length) ? await tx.get(empRef) : null;
    const loan = emp?.exists() ? loanAfterPayment(emp.data().loan, back) : null;
    tx.set(payRef, { ...patch, ...(cur.data().incentiveTyped === false ? { customIncentive: deleteField() } : {}), incentiveTyped: deleteField(), leaveCover: [], paymentProof: null, paidBy: null, paidAt: null, updatedAt: serverTimestamp() }, { merge: true });
    tx.delete(doc(fs, C.payslips, slip.id));
    const empUpdate = loan ? { loan } : {};
    if (cover.length && emp?.exists()) {
      const balance = { ...DEFAULT_LEAVE_BALANCE, ...(emp.data().leaveBalance || {}) };
      cover.forEach((c) => {
        if (c.field !== 'monthly') balance[c.field] = Number(balance[c.field]) + c.portion;
        tx.delete(doc(fs, 'leaveRequests', autoLeaveId(empId, c)));
      });
      if (cover.some((c) => c.field !== 'monthly')) empUpdate.leaveBalance = balance;
    }
    if (Object.keys(empUpdate).length) tx.update(empRef, empUpdate);
    return { success: true, id, loanApplied: !!loan || !back, loan, recovered: -back };
  });
  if (proofPath) await deletePaymentProof(proofPath).catch((e) => console.warn('[HrmsFirestoreAdapter] proof not removed:', e?.message || e));
  return res;
}

// The screenshot behind an online salary payment. Only payroll staff can read it (storage.rules): it is HR's evidence if a payment is disputed.
async function uploadPaymentProof(employeeId, monthKey, file) {
  if (!storage) throw new Error('File storage is not configured for this project.');
  const safeName = String(file?.name || 'proof').replace(/[^\w.-]/g, '_');
  const path = `hrms_payment_proofs/${employeeId}/${monthKey}_${Date.now()}_${safeName}`;
  await uploadBytes(ref(storage, path), file, { contentType: file.type });
  return { path, fileName: file.name || safeName, contentType: file.type, uploadedAt: new Date().toISOString() };
}

async function getPaymentProofUrl(path) {
  if (!storage || !String(path || '').startsWith('hrms_payment_proofs/')) throw new Error('This file is not a payment proof.');
  return getDownloadURL(ref(storage, path));
}

async function deletePaymentProof(path) {
  if (!storage || !String(path || '').startsWith('hrms_payment_proofs/')) return;
  await deleteObject(ref(storage, path));
}

// Undoing a payment withdraws that month's archived payslip: the employee must not keep a "Paid on" payslip for unpaid salary.
async function deletePayslip(payload) {
  assertSafeWriteTarget(C.payslips);
  const monthKey = monthKeyOf(payload);
  if (!payload?.employeeId || !/^\d{4}-\d{2}$/.test(monthKey)) return { id: null };
  const id = `${payload.employeeId}_${monthKey}`;
  await deleteDoc(doc(fs, C.payslips, id));
  return { id };
}

async function getPayslips({ employeeIds } = {}) {
  const col = collection(fs, C.payslips);
  const snap = await getDocs(employeeIds?.length ? query(col, where('employeeId', 'in', employeeIds)) : col);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => String(b.monthKey).localeCompare(String(a.monthKey)) || String(a.name).localeCompare(String(b.name)));
}

async function updatePayrollRecord(id, patch) {
  assertSafeWriteTarget(C.payroll);
  assertPayrollPatch(patch);
  const docRef = doc(fs, C.payroll, id);
  // hrms_payroll starts empty by design, so this setDoc(merge) frequently
  // CREATES the doc. getPayrollRecords() only finds a saved doc via
  // where('cycle','==',...) and then matches it to an employee by employeeId,
  // so a doc created without those two fields is invisible to every
  // subsequent read: the write succeeds, Firestore keeps the value, and the
  // UI silently re-synthesizes the row from the employee record instead.
  //
  // That cost two separate bugs. Custom-field edits (HRA, allowances, bonus)
  // reverted on screen ~2s after saving, and the approval chain dead-ended —
  // a row sent for review vanished from the approval queue entirely, because
  // synthesis hardcodes status back to 'Pending'.
  //
  // Stamping the identifying fields here rather than at each of the six call
  // sites (sendForApproval, approvePayroll, approveAllPayroll,
  // markPayrollPaid, advancePayrollStatus, handlePayrollChange) means no
  // future caller can reintroduce it. Payroll doc ids are canonically
  // `pay-<employeeId>`, so employeeId is derivable from the id itself.
  const derivedEmployeeId = typeof id === 'string' && id.startsWith('pay-')
    ? id.slice(4)
    : null;
  const payload = {
    ...(derivedEmployeeId ? { employeeId: derivedEmployeeId } : {}),
    cycle: 'Current Cycle',
    ...patch,   // an explicit employeeId/cycle from the caller still wins
    updatedAt: serverTimestamp(),
  };
  // First write of a new cycle onto a doc still holding the previous one: clear the old
  // per-cycle fields (else its Paid status returns under the new stamp), keep them in previousCycle.
  if (patch.cycleEndDate || !('status' in patch)) {
    const saved = (await getDoc(docRef)).data();
    if (paidRowLocked(saved, patch)) throw new Error('This salary is Paid. Undo the payment before editing it.');
    const roll = patch.cycleEndDate ? cycleRolloverFields(saved, patch) : null;
    if (roll) {
      roll.clear.forEach((k) => { payload[k] = deleteField(); });
      payload.previousCycle = roll.previousCycle;
    }
  }
  await setDoc(docRef, payload, { merge: true });
  if (patch.status === 'Paid' && payload.employeeId) {
    await notify(payload.employeeId, { type: 'payslip', title: 'Salary paid', body: 'Your payslip for this cycle is ready.', link: '/hrms/portal/ess' });
  }
  return { success: true, id, patch };
}

// ── Payroll (Real Biometric Punches & Zero Production Mutation) ────────────
// Matches an employee to their AIMS live incentive record (by AIMS UID,
// employeeId, email, or fuzzy name), then splits items into "this 30-day
// cycle" vs "all time". Shared by both getPayrollRecords() branches so a
// row's AIMS incentive breakdown never depends on whether hrms_payroll
// already has a doc for that employee.
function matchAimsIncentives(emp, aimsIncentives, empCycleStart, empCycleEnd) {
  const candidateKeys = [
    emp.aimsUid,
    emp.id,
    emp.employeeId,
    emp.rawEmployeeId,
    emp.email,
    emp.name,
  ].filter(Boolean).map(k => String(k).toLowerCase().trim());

  let inc = null;
  for (const k of candidateKeys) {
    if (aimsIncentives?.[k] && aimsIncentives[k].count > 0) {
      inc = aimsIncentives[k];
      break;
    }
  }

  // SECURITY: fuzzy substring fallback removed — it cross-assigned incentives
  // between staff sharing name fragments (e.g. "shaik nisar" ↔ "shaik imran").
  // Exact-match via candidateKeys + KNOWN_STAFF_ALIASES is sufficient.

  if (!inc) inc = { total: 0, count: 0, items: [] };

  const allItems = (inc.items || []).slice().sort((a, b) => {
    const da = a.date || a.rawDate || '';
    const db = b.date || b.rawDate || '';
    return String(db).localeCompare(String(da));
  });
  const sKey = empCycleStart instanceof Date ? localDateKey(empCycleStart) : String(empCycleStart || '');
  const eKey = empCycleEnd instanceof Date ? localDateKey(empCycleEnd) : String(empCycleEnd || '');
  const cycleItems = cycleIncentives(allItems, sKey, eKey);
  const cycleTotal = cycleItems.reduce((sum, i) => sum + (i.amount || 0), 0);
  const lifetimeTotal = allItems.reduce((sum, i) => sum + (i.amount || 0), 0);

  return {
    customIncentive: cycleTotal,
    incentiveCount: cycleItems.length,
    cycleIncentiveCount: cycleItems.length,
    cycleIncentiveTotal: cycleTotal,
    aimsIncentivesList: cycleItems,
    allAimsIncentivesList: allItems,
    aimsRegularCount: allItems.filter(i => !i.track?.includes('Fast')).length,
    aimsFastTrackCount: allItems.filter(i => i.track?.includes('Fast')).length,
    aimsReviewCount: allItems.filter(i => i.reviewBonus > 0).length,
    aimsLifetimeTotal: lifetimeTotal,
    lifetimeIncentive: lifetimeTotal,
    aimsLifetimeCount: allItems.length,
  };
}

// The cycle math lives in services/salaryCycle.js: payroll, attendance and reports all use that one copy.
export { calcPayrollCycleWindow, calcPayoutCycleWindow };

export function payoutCycleDateKeys(salaryDay = 10, year, monthIndex) {
  const { start, end } = calcPayoutCycleWindow(salaryDay, year, monthIndex);
  return { start, end, startKey: localDateKey(start), endKey: localDateKey(end) };
}

// Payroll cycle keys as LOCAL dates (see localDateKey): the UTC version made every cycle start one day early,
// so payroll counted attendance and incentives for an extra day.
export function cycleDateKeys(salaryDay = 10, rDate = new Date()) {
  const { start, end } = calcPayrollCycleWindow(salaryDay, rDate);
  return { start, end, startKey: localDateKey(start), endKey: localDateKey(end) };
}

// Display only: the cycle after the payable one (starts the day after payableEndKey). Its incentives
// are paid next cycle, so these fields never feed net pay or payslips.
export function runningCycleIncentives(salaryDay, payableEndKey, allItems = []) {
  const [y, m, d] = String(payableEndKey).split('-').map(Number);
  const next = new Date(y, m - 1, d + 1);
  const { startKey, endKey } = cycleDateKeys(salaryDay, next);
  const items = cycleIncentives(allItems, startKey, endKey);
  return {
    runningCycleStart: startKey,
    runningCycleEnd: endKey,
    runningCycleIncentiveTotal: items.reduce((s, i) => s + (i.amount || 0), 0),
    runningCycleIncentiveCount: items.length,
  };
}

// The records each payroll row on screen was worked out from, by row id: a saved doc can replace a row's employeeId, never its id.
// Kept here, not on the row: rows get saved.
const payBasis = new Map();
// One person's approved leave in a cycle, as far as it decides pay (approvedLeaveByDate). autoleave_ records are written by paying, so they are never news.
function leavePrint(emp, leaves, startKey, endKey) {
  const mine = ownIds(emp);
  const day = (v) => String(v || '').slice(0, 10);
  return leaves
    .filter((l) => mine.includes(l.employeeId) && !l.id.startsWith('autoleave_') && String(l.status).toLowerCase() === 'approved'
      && day(l.fromDate) <= endKey && day(l.toDate) >= startKey)
    .map((l) => [l.type, day(l.fromDate), day(l.toDate), l.halfDaySession].join('|'))
    .sort().join();
}
// What F&F pays as the final month: the leaver's last cycle, read the way their sheet row reads it. Nothing once that row is Paid.
async function getLeaverFinalDays(emp, exitKey) {
  const salaryDay = Number(emp.salaryDay || emp.workSchedule?.salaryDay || emp.salary?.cycleCutoffDay || emp.cycleCutoffDay || 10);
  const { startKey, endKey } = cycleDateKeys(salaryDay, new Date(`${exitKey}T00:00:00`));
  const saved = await getDoc(doc(fs, C.payroll, `pay-${emp.employeeId || emp.rawEmployeeId || emp.id}`));
  if (saved.exists() && savedForCycle(saved.data(), startKey, endKey)?.status === 'Paid') return { days: 0, paidOnSheet: true };

  const todayKey = localDateKey(new Date());
  const myIds = ownIds(emp);
  const [records, leaveSnap] = await Promise.all([
    AttendanceService.getRecordsForPay(startKey, exitKey < todayKey ? exitKey : todayKey),
    myIds.length ? getDocsFromServer(query(collection(fs, 'leaveRequests'), or(where('employeeId', 'in', myIds), where('userId', 'in', myIds)))) : { docs: [] },
  ]);
  const leaves = leaveSnap.docs.map((d) => normalizeLeaveDoc(d.id, d.data())).filter((l) => l && myIds.includes(l.employeeId));
  const leaveOnDate = approvedLeaveByDate(leaves);
  const days = leaverPayableDays({
    startKey, endKey, todayKey, exitKey,
    joiningKey: String(emp.joiningDate || '').slice(0, 10),
    isWorkingDay: (dk) => SettingsService.isEmployeeWorkingOnDate(emp, new Date(`${dk}T00:00:00`)),
    recordOn: (dk) => dayRecordOf((records[dk] || []).filter((r) => recordMatchesEmployee(emp, r)), dk),
    leaveOn: (dk) => leaveOnDate[dk] || null,
    monthlyQuota: monthlyQuotaOf(emp),
  });
  return { days, paidOnSheet: false };
}

function rememberPayBasis(rowId, emp, startKey, endKey, recordByDate, leaves) {
  const prints = Object.fromEntries(Object.entries(recordByDate).map(([dk, rec]) => [dk, recordPrint(rec)]));
  payBasis.set(rowId, { emp, startKey, endKey, prints, leaves: leavePrint(emp, leaves, startKey, endKey) });
}

/**
 * Payment gate: re-reads this person's cycle and leave from the server, nothing cached, and returns the days that differ from what
 * the row on screen was worked out from (those days are dropped from every cache), plus 'leave' if their approved leave differs.
 * Empty = safe to pay. No basis = unknown, so not safe. A failed read rejects, so the payment stops.
 */
async function attendanceChangedSince(rowId) {
  const basis = payBasis.get(rowId);
  if (!basis) return ['unknown'];
  const { emp } = basis;
  const ids = [...new Set([...ownIds(emp), emp.id, emp.attendanceUid, emp.rawEmployeeId].filter(Boolean))];
  const myIds = ownIds(emp);
  const [fresh, leaveSnap] = await Promise.all([
    AttendanceService.readOwnRecordsFresh(basis.startKey, basis.endKey, ids, emp.name, emp.hikvisionId),
    // Both fields normalizeLeaveDoc takes the owner from. No ids: the sheet found no leave for them either, and `in` refuses an empty list.
    myIds.length ? getDocsFromServer(query(collection(fs, 'leaveRequests'), or(where('employeeId', 'in', myIds), where('userId', 'in', myIds)))) : { docs: [] },
  ]);
  const differs = (dk, recs) => recordPrint(dayRecordOf(recs.filter((r) => recordMatchesEmployee(emp, r)), dk)) !== (basis.prints[dk] ?? null);
  // A difference is judged on the whole day: the matcher knows more than that query can ask (an email, a differently cased name),
  // so a record the query missed must not block a good payment for ever. Only a real difference ever costs this extra read.
  const changed = (await Promise.all(Object.entries(fresh)
    .filter(([dk, recs]) => differs(dk, recs))
    .map(async ([dk]) => (differs(dk, await AttendanceService.readDayFresh(dk)) ? dk : null)))).filter(Boolean);
  changed.forEach((dk) => AttendanceService.invalidateDate(dk));
  const leavesNow = leaveSnap.docs.map((d) => normalizeLeaveDoc(d.id, d.data())).filter(Boolean);
  return leavePrint(emp, leavesNow, basis.startKey, basis.endKey) === basis.leaves ? changed : [...changed, 'leave'];
}

// { employeeIds } scopes the read to one employee's own docs (ESS). Without
// it a non-admin's query is refused outright and the payslip was synthesized
// without HR's saved allowances, deductions or approval status.
async function getPayrollRecords(cycle = 'Current Cycle', { employeeIds } = {}) {
  let savedRecords = [];
  const savedKeysById = new Map(); // which fields each saved doc actually holds
  try {
    const clauses = [];
    if (cycle) clauses.push(where('cycle', '==', cycle));
    if (employeeIds?.length) clauses.push(where('employeeId', 'in', employeeIds));
    const q = query(collection(fs, C.payroll), ...clauses);
    const snap = await getDocs(q);
    if (!snap.empty) {
      // Always re-fetch live AIMS incentives — a row with a saved payroll
      // doc (e.g. after an appraisal) must not lose its student-level
      // incentive breakdown, since that must never depend on hrms_payroll
      // state, only on live AIMS data.
      let aimsIncentives = null; // null = AIMS not reachable
      try {
        aimsIncentives = await getAimsIncentivesSummary();
      } catch (aimsErr) {
        console.warn('[HrmsFirestoreAdapter] AIMS incentive read warning:', aimsErr);
      }

      const records = snap.docs.map(d => {
        const data = d.data();
        savedKeysById.set(d.id, Object.keys(data));
        const base = Number(data.baseSalary) || 0;
        const pct = Number(data.appraisalPercentage) || 0;
        const appraisalIncrement = pct > 0 && base > 0
          ? Math.round((base * pct) / 100)
          : (Number(data.appraisalIncrement) || 0);
        const revisedBaseSalary = pct > 0 && base > 0
          ? base + appraisalIncrement
          : (Number(data.revisedBaseSalary) || base);

        const empSalaryDay = Number(data.salaryDay || data.cycleCutoffDay || 10);
        const { startKey: cStartKey, endKey: cEndKey } = cycleDateKeys(empSalaryDay);
        const empCycleStart = data.cycleStartDate || cStartKey;
        const empCycleEnd = data.cycleEndDate || cEndKey;
        const incentiveData = matchAimsIncentives(
          { id: data.empDocId || d.id, employeeId: data.employeeId, rawEmployeeId: data.rawEmployeeId || data.employeeId, email: data.email, name: data.name, aimsUid: data.aimsUid },
          aimsIncentives,
          empCycleStart,
          empCycleEnd
        );

        return {
          id: d.id,
          ...data,
          baseSalary: base,
          appraisalIncrement,
          revisedBaseSalary,
          customTax: data.customTax != null ? Number(data.customTax) : 0,
          customPf: data.customPf != null ? Number(data.customPf) : 0,
          customPt: data.customPt != null ? Number(data.customPt) : 0,
          customHra: data.customHra != null ? Number(data.customHra) : (data.hra != null ? Number(data.hra) : 0),
          customAllowances: data.customAllowances != null ? Number(data.customAllowances) : (data.allowances != null ? Number(data.allowances) : 0),
          customLoanEmi: data.customLoanEmi != null ? Number(data.customLoanEmi) : (data.loanEmi != null ? Number(data.loanEmi) : 0),
          customAdvance: data.customAdvance != null ? Number(data.customAdvance) : (data.advanceRecovered != null ? Number(data.advanceRecovered) : 0),
          ...withSavedIncentive(data, incentiveData),
          aimsUnavailable: aimsIncentives == null && data.customIncentive == null && isAimsLinked({ ...data, id: data.empDocId || d.id }),
          ...runningCycleIncentives(empSalaryDay, empCycleEnd, incentiveData.allAimsIncentivesList),
        };
      });
      savedRecords = records.filter(r => !isExcludedAccount(r) && !isExcludedFromPayroll(r));
    }
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] Failed to query hrms_payroll:', err);
  }

  // Synthesize dynamically from REAL employees & REAL biometric attendance records
  try {
    const allEmps = await getEmployees();
    const employees = (allEmps || []).filter(emp => !isExcludedFromPayroll(emp));
    console.log('[HrmsFirestoreAdapter] getPayrollRecords: employees found:', employees?.length || 0, 'savedRecords:', savedRecords.length);
    if (!employees || employees.length === 0) return savedRecords;

    // HR's custom edits (HRA, allowances, bonus, PF/tax/PT overrides, loan EMI,
    // advance) live ONLY in hrms_payroll — updatePayrollRecord never touches
    // hrms_employees. Synthesis used to read those fields off `emp`, which
    // never has them, so every edit silently reverted to 0 on the next
    // snapshot refresh (Firestore held the real value; the screen did not).
    // Look the saved doc up by canonical employeeId so synthesis can prefer it.
    const savedById = new Map(savedRecords.map(r => [String(r.employeeId || '').toUpperCase(), r]));

    // HR's saved fields win; synthesis fills only what was never saved. The
    // old code returned the saved doc WHOLESALE, and a saved doc usually holds
    // just the edited fields — so a row lost its base salary, name and
    // attendance the moment it had any saved edit (ESS payslip read ₹0).
    // Pinned by greybox/ess-employee.cjs.
    const overlaySaved = (synth, savedRow) => {
      if (!savedRow) return synth;
      const keys = new Set(savedKeysById.get(savedRow.id) || []);
      if (keys.has('baseSalary') || keys.has('appraisalPercentage')) {
        keys.add('appraisalIncrement'); keys.add('revisedBaseSalary'); // derived from those two
      }
      // a saved row must not bring back a hike that is dated after this cycle
      if (synth.pendingHike) ['appraisalPercentage', 'appraisalIncrement', 'revisedBaseSalary'].forEach((k) => keys.delete(k));
      // Employee Management is the master: who the person is and what they earn come from it, never from an old copy in
      // the payroll doc (the sheet's salary edit saves to both). A month already paid keeps the salary it was paid with.
      ['name', 'email', 'department', 'designation', 'role', 'salaryDay'].forEach((k) => keys.delete(k));
      if (String(savedRow.status || '').toLowerCase() !== 'paid') {
        ['baseSalary', 'previousBaseSalary', 'appraisalPercentage', 'appraisalIncrement', 'revisedBaseSalary', 'appraisalDate'].forEach((k) => keys.delete(k));
      }
      const out = { ...synth };
      keys.forEach(k => { if (k !== 'id' && k in savedRow) out[k] = savedRow[k]; }); // `in`: fields savedForCycle dropped stay synthesized
      return out;
    };

    // Parse reference date for cycle
    let refDate = new Date();
    if (cycle && cycle !== 'Current Cycle') {
      const parts = cycle.split(' ');
      if (parts.length === 2) {
        const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
        const mIdx = monthNames.indexOf(parts[0].toLowerCase());
        const y = parseInt(parts[1], 10);
        if (mIdx !== -1 && !isNaN(y)) {
          refDate = new Date(y, mIdx + 1, 1);
        }
      }
    }

    const savedFor = (emp) => savedRecords.find((s) =>
      (s.employeeId && emp.employeeId && s.employeeId.toUpperCase() === emp.employeeId.toUpperCase()) ||
      (s.empDocId && (s.empDocId === emp.id || s.empDocId === emp.employeeId)) ||
      (s.email && emp.email && s.email.toLowerCase() === emp.email.toLowerCase()) ||
      (s.name && emp.name && s.name.toLowerCase() === emp.name.toLowerCase()));
    const joiningKeyOf = (emp) => String(emp.joiningDate || '').slice(0, 10);

    // Which cycle each row is for comes first: only those days of attendance are read.
    const viewingCurrent = !cycle || cycle === 'Current Cycle';
    const planOf = (emp, previousSettled = false) => {
      const day = salaryDayOf(emp);
      return viewingCurrent
        ? payableCycle({ today: refDate, windowOf: (d) => cycleDateKeys(day, d), joiningKey: joiningKeyOf(emp), exitKey: exitKeyOf(emp), saved: savedFor(emp), previousSettled })
        : { ...cycleDateKeys(day, refDate), state: 'chosen' };
    };
    const plans = new Map(employees.map((emp) => [emp, planOf(emp)]));
    // A row pulled back a cycle: if that month already has a payslip (typed by HR), it is settled, so the row moves on.
    await Promise.all([...plans].filter(([, p]) => p.behind).map(async ([emp, p]) => {
      const slip = await getDoc(doc(fs, C.payslips, `${emp.employeeId}_${p.endKey.slice(0, 7)}`)).catch(() => null);
      if (slip?.exists()) plans.set(emp, planOf(emp, true));
    }));
    const livePlans = [...plans.values()].filter((p) => !p.drop);
    const todayKey = localDateKey(new Date());
    const startKey = livePlans.reduce((m, p) => (p.startKey < m ? p.startKey : m), todayKey);
    // Only days inside someone's cycle are ever used, so a finished cycle stops at its own end, not at today.
    const endKey = livePlans.reduce((m, p) => (p.endKey > m ? p.endKey : m), livePlans.length ? livePlans[0].endKey : todayKey);

    // The sheet decides pay, so it reads the server and a failed read is reported, never taken for an absent day. ESS only shows its own row.
    const forPay = !employeeIds?.length;
    let attendanceFailed = false;
    const readFailed = (what) => (err) => { console.warn(`[HrmsFirestoreAdapter] ${what} read failed:`, err); attendanceFailed = true; return null; };
    const [attendanceRead, aimsIncentives, leaveRead] = await Promise.all([
      (forPay ? AttendanceService.getRecordsForPay(startKey, endKey) : AttendanceService.getRecordsInRange(startKey, endKey)).catch(readFailed('attendance')),
      getAimsIncentivesSummary().catch((aimsErr) => {
        console.warn('[HrmsFirestoreAdapter] AIMS incentive read warning:', aimsErr);
        return null; // AIMS not reachable: AIMS-linked rows are marked aimsUnavailable below, never a silent 0
      }),
      (forPay ? getDocsFromServer : getDocs)(ownedBy('leaveRequests', employeeIds)).catch(readFailed('leave')),
    ]);
    const attendanceMap = attendanceRead || {};
    const allLeaves = leaveRead ? leaveRead.docs.map((d) => normalizeLeaveDoc(d.id, d.data())).filter(Boolean) : [];

    // The "27th day" (unused paid casual leave). Off unless Settings turns it on, so nothing changes until the client says so.
    const hrSettings = await getSettings();
    const leavePolicy = hrSettings?.leavePolicy || {};
    const overtimeMultiplier = Number(hrSettings?.salaryPolicy?.overtimeMultiplier) || 1;

    const droppedIds = new Set();
    const synthesizedRecords = employees.map((emp) => {
      const existingSavedRaw = savedFor(emp);
      const empSalaryDay = salaryDayOf(emp);
      const plan = plans.get(emp);
      if (plan.drop) { droppedIds.add(String(emp.employeeId || '').toUpperCase()); return null; }
      const { start: cStart, end: cEnd, startKey: empCycleStart, endKey: empCycleEnd } = plan;
      // One pay-<id> doc per employee: a previous cycle's status/bonus/payment must not
      // carry into this cycle (rule in payrollRules.savedBelongsToCycle).
      const existingSaved = savedForCycle(existingSavedRaw, empCycleStart, empCycleEnd);

      // This employee's attendance inside their own cycle.
      let empLate = 0;
      let matchCount = 0;
      const recordByDate = {};
      const statusByDate = {}; // this employee's attendance status per day of their cycle, for the unused-leave rule
      const otDays = []; // { worked, shift } per attended day, for default overtime hours
      const shiftHoursOn = (dk) => {
        const cfg = SettingsService.getSettingsForUser(emp, new Date(`${dk}T00:00:00`));
        return ((cfg.endHour ?? 18) * 60 + (cfg.endMinute ?? 0) - (cfg.startHour ?? 9) * 60 - (cfg.startMinute ?? 0)) / 60;
      };

      Object.entries(attendanceMap).forEach(([dk, dayRecords]) => {
        if (dk >= empCycleStart && dk <= empCycleEnd && Array.isArray(dayRecords)) {
          const rec = dayRecordOf(dayRecords.filter(r => recordMatchesEmployee(emp, r)), dk);
          if (rec) {
            matchCount++;
            recordByDate[dk] = rec;
            const st = (rec.status || '').toLowerCase();
            statusByDate[dk] = (rec.workStatus || '').toLowerCase() === 'on_leave' ? 'on_leave' : st;
            if (Number(rec.totalHours ?? rec.grossHours) > 0) otDays.push({ worked: Number(rec.totalHours ?? rec.grossHours), shift: shiftHoursOn(dk) });
            if (st === 'late') empLate++;
          }
        }
      });

      const myIds = ownIds(emp);
      const myLeaves = allLeaves.filter((l) => myIds.includes(l.employeeId));
      const leaveOnDate = approvedLeaveByDate(myLeaves);
      const facts = cycleAttendance({
        startKey: empCycleStart,
        endKey: empCycleEnd,
        todayKey,
        joiningKey: joiningKeyOf(emp),
        exitKey: exitKeyOf(emp),
        isWorkingDay: (dk) => SettingsService.isEmployeeWorkingOnDate(emp, new Date(`${dk}T00:00:00`)),
        recordOn: (dk) => recordByDate[dk] || null,
        leaveOn: (dk) => leaveOnDate[dk] || null,
      });
      const workDays = 26;
      // No attendance found = unknown (null, shown as "—"), never an invented
      // 22 days: a payslip must not certify days nobody recorded.
      const daysPresent = matchCount > 0 ? Math.min(workDays, facts.presentDays) : null;
      const absentDays = daysPresent == null ? null : facts.absentDays;

      // Salary comes only from HRMS; AIMS is read for incentives only.
      const pay = salaryOn(emp, empCycleStart, hrSettings?.probationDays ?? 90, empCycleEnd); // blank Probation Ends = company probation period // a scheduled salary change that has started by this cycle wins
      const baseSalary = pay.base;
      const notInAims = !baseSalary;
      const aimsWarning = notInAims ? '⚠️ Salary not set' : null;

      const incentiveData = matchAimsIncentives(
        emp,
        aimsIncentives,
        empCycleStart,
        empCycleEnd
      );
      const fmtShort = (d) => d ? d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';

      // Key the payroll doc by the canonical employeeId, never by emp.id.
      // emp.id is whichever Firestore doc the merge happened to win with — the
      // employeeId when hrms_employees supplied the record, but the auth UID
      // when it came from users. Those produce two different payroll documents
      // for one person, which is the duplicate-row bug the appraisal path
      // (updatePayrollRecord(`pay-${payrollDocTarget}`)) already avoids by
      // keying on employeeId. Both writers must agree or edits silently split.
      const canonicalId = emp.employeeId || emp.rawEmployeeId || emp.id;
      if (forPay) rememberPayBasis(`pay-${canonicalId}`, emp, empCycleStart, empCycleEnd, recordByDate, myLeaves);
      // The saved payroll doc, if HR has edited this row before — its custom*
      // fields are the only durable copy of an admin edit and must win over
      // both `emp` (never has them) and any synthesized default below.
      const saved = savedForCycle(savedById.get(String(canonicalId).toUpperCase()), empCycleStart, empCycleEnd);
      const row = overlaySaved({
        id: `pay-${canonicalId}`,
        // Never invent 'AMB-00n' from list position — it can be a REAL colleague's
        // id, merging two people's payroll. Use the same canonical id as the doc key.
        employeeId: canonicalId,
        rawEmployeeId: emp.rawEmployeeId || emp.employeeId,
        empDocId: emp.id,
        aimsUid: emp.aimsUid || null,
        email: emp.email || '',
        name: emp.name,
        role: emp.role,
        designation: emp.designation || '', // the job title; `role` is the login role ("employee", "manager") and is not one
        department: emp.department,
        cycle: cycle || 'Current Cycle',
        salaryDay: empSalaryDay,
        cycleStartDate: empCycleStart,
        cycleEndDate: empCycleEnd,
        cycleState: plan.state,
        paidEarlier: paidEarlierOf(savedById.get(String(canonicalId).toUpperCase()), empCycleStart, empCycleEnd),
        cycleWindowLabel: `${fmtShort(cStart)} – ${fmtShort(cEnd)}`,
        cycleDays: 30,
        baseSalary,
        previousBaseSalary: Number(emp.previousBaseSalary) || baseSalary,
        appraisalPercentage: pay.appraisalPercentage,
        appraisalDate: emp.appraisalDate || null,
        appraisalIncrement: pay.appraisalPercentage > 0 && baseSalary > 0
          ? Math.round((baseSalary * pay.appraisalPercentage) / 100)
          : (pay.change || pay.hikeScheduled ? 0 : Number(emp.appraisalIncrement) || 0),
        pendingHike: pay.hikeScheduled || null, // a hike dated after this cycle: shown as scheduled, pays nothing yet
        revisedBaseSalary: pay.appraisalPercentage > 0 && baseSalary > 0
          ? baseSalary + Math.round((baseSalary * pay.appraisalPercentage) / 100)
          : (pay.change || pay.hikeScheduled ? baseSalary : Number(emp.revisedBaseSalary) || baseSalary),
        salaryChange: pay.change, // shown in the sheet; the base cell is set from the schedule while this is set
        probation: pay.probation || null, // { until, then }: shown on the sheet while the probation salary applies
        nextSalaryChange: (emp.salaryPlan || []).filter((p) => p?.from > empCycleStart).sort((a, b) => a.from.localeCompare(b.from))[0] || null,
        appraisalNotes: emp.appraisalNotes || '',
        notInAims,
        aimsWarning,
        workingDays: workDays,
        daysPresent,
        absentDays,
        lateArrivals: empLate,
        leavesTaken: facts.paidLeaveDays + facts.unpaidLeaveDays,
        customBonus: saved?.customBonus != null ? Number(saved.customBonus) : 0,
        customArrears: saved?.customArrears != null ? Number(saved.customArrears) : 0,
        ...incentiveData,
        ...(plan.state === 'finished' ? runningCycleIncentives(empSalaryDay, empCycleEnd, incentiveData.allAimsIncentivesList) : { runningCycleStart: null, runningCycleEnd: null, runningCycleIncentiveTotal: 0, runningCycleIncentiveCount: 0 }),
        lopDeduction: saved?.lopDeduction != null ? Number(saved.lopDeduction) : 0,
        customTax: saved?.customTax != null ? Number(saved.customTax) : (Number(emp.customTax) || 0),
        customPf: saved?.customPf != null ? Number(saved.customPf) : (Number(emp.customPf) || 0),
        customPt: saved?.customPt != null ? Number(saved.customPt) : (Number(emp.customPt) || 0),
        customHra: saved?.customHra != null ? Number(saved.customHra)
          : (emp.customHra != null ? Number(emp.customHra) : (emp.hra != null ? Number(emp.hra) : 0)),
        customAllowances: saved?.customAllowances != null ? Number(saved.customAllowances)
          : (emp.customAllowances != null ? Number(emp.customAllowances) : (emp.allowances != null ? Number(emp.allowances) : 0)),
        customLoanEmi: saved?.customLoanEmi != null ? Number(saved.customLoanEmi)
          : (emp.customLoanEmi != null ? Number(emp.customLoanEmi) : (emp.loanEmi != null ? Number(emp.loanEmi) : (Number(emp.loan?.emi) || 0))),
        customAdvance: saved?.customAdvance != null ? Number(saved.customAdvance)
          : (emp.customAdvance != null ? Number(emp.customAdvance) : (emp.advanceRecovered != null ? Number(emp.advanceRecovered) : 0)),
        otherDeduction: saved?.otherDeduction != null ? Number(saved.otherDeduction) : 0,
        loan: emp.loan || null,
        autoOvertimeHours: overtimeHoursInCycle(otDays),
        shiftHours: shiftHoursOn(empCycleStart),
        wageDays: Number(leavePolicy.lopDivisor) || 26,
        overtimeMultiplier,
        // A saved status is the approval chain's actual position and must win
        // over the synthesized default. Hardcoding 'Pending' here dead-ended
        // the chain: a row sent for review kept status 'In Review' in
        // Firestore but re-rendered as Pending, so it vanished from the
        // approval queue and nobody could approve or pay anyone through the
        // UI. Pinned by greybox/payroll-status.cjs.
        status: saved?.status || 'Pending',
        reviewedBy: saved?.reviewedBy ?? null,
        approvedBy: saved?.approvedBy ?? null,
        paidDate: saved?.paidDate ?? null,
        txnId: saved?.txnId ?? null,
        payMethod: saved?.payMethod ?? null,
        bankAccount: bankOf(emp).accountNumber, bankName: bankOf(emp).bankName, ifsc: bankOf(emp).ifsc,
        panNumber: emp.panNumber || '',
        daysWorked: daysPresent,
      }, existingSaved || saved);
      // A saved doc keeps the base from before the change; the schedule must still win for cycles it covers.
      if (pay.change && !(row.status === 'Paid' && savedBelongsToCycle(saved, empCycleStart, empCycleEnd))) {
        Object.assign(row, { baseSalary, previousBaseSalary: baseSalary, appraisalPercentage: pay.appraisalPercentage,
          appraisalIncrement: Math.round((baseSalary * pay.appraisalPercentage) / 100),
          revisedBaseSalary: baseSalary + Math.round((baseSalary * pay.appraisalPercentage) / 100), salaryChange: pay.change });
      }

      // The salary the sheet pays, appraisal included: the same sum the payroll screens use.
      const rowBase = Number(row.baseSalary) || 0;
      const rowAppraisal = Number(row.appraisalPercentage) > 0 && rowBase > 0
        ? Math.round((rowBase * Number(row.appraisalPercentage)) / 100)
        : (Number(row.appraisalIncrement) || 0);
      // The 27th day is one day of the wage HR set up for this employee in the payroll calculator (default: base + hike, LOP divisor).
      const wage = perDayWage({
        parts: emp.wageParts,
        amounts: { base: rowBase, appraisal: rowAppraisal, hra: Number(row.customHra) || 0, allowances: Number(row.customAllowances) || 0 },
        days: emp.wageDays,
        fallbackDays: leavePolicy.lopDivisor,
      });
      const unusedLeave = unusedLeaveDecision({
        enabled: leavePolicy.unusedLeavePayActive === true,
        baseSalary: wage.total,
        divisor: wage.days,
        startKey: empCycleStart,
        endKey: empCycleEnd,
        todayKey,
        isWorkingDay: (dk) => SettingsService.isEmployeeWorkingOnDate(emp, new Date(`${dk}T00:00:00`)),
        statusOn: (dk) => statusByDate[dk] || '',
      });
      const savedRow = existingSaved || saved;
      // The pay cut. An absence uses paid leave first (this employee's monthly quota), the rest is cut. A Paid row keeps what was
      // paid; HR's typed LOP wins until they switch back to automatic (a saved amount from before lopManual existed was typed too).
      // Approved paid leave in this cycle uses the month's quota first; absences take what is left.
      const cover = allocateCover(facts.absentDates, { monthly: Math.max(0, monthlyQuotaOf(emp) - facts.paidLeaveDays) });
      const lop = lopFor({ facts, coveredDays: cover.coveredDays, wage, fixedTotal: rowBase + rowAppraisal + (Number(row.customHra) || 0) + (Number(row.customAllowances) || 0) });
      const savedLop = savedRow && 'lopDeduction' in savedRow && (savedKeysById.get(savedRow.id) || []).includes('lopDeduction') ? Number(savedRow.lopDeduction) || 0 : null;
      const lopManual = savedLop != null && (savedRow.lopManual === true || (savedRow.lopManual === undefined && savedLop > 0));
      const payFacts = row.status === 'Paid' ? {} : {
        daysPresent,
        daysWorked: daysPresent,
        absentDays,
        lateArrivals: empLate,
        lopDays: lop.lopDays,
        monthlyPaidLeave: monthlyQuotaOf(emp),
        coveredDays: cover.coveredDays,
        leaveCover: cover.cover,
        paidLeaveDays: facts.paidLeaveDays,
        unpaidLeaveDays: facts.unpaidLeaveDays,
        payableDays: lop.payableDays,
        partialCycle: facts.partial ? { fromKey: facts.fromKey, toKey: facts.toKey } : null,
        noAttendance: facts.noRecords,
        attendanceUnavailable: attendanceFailed,
        lopManual,
        lopAuto: lop.lopDeduction,
        lopDeduction: lopManual ? savedLop : (attendanceFailed || facts.noRecords ? 0 : lop.lopDeduction),
      };
      // savedForCycle dropped customBonus from a previous cycle's doc, so only this cycle's saved bonus counts
      const bonusSaved = Boolean(savedRow && 'customBonus' in savedRow) && (savedKeysById.get(savedRow.id) || []).includes('customBonus');
      const incentiveSaved = Boolean(savedRow && 'customIncentive' in savedRow) && (savedKeysById.get(savedRow.id) || []).includes('customIncentive');
      return {
        ...row,
        ...payFacts,
        // AIMS down: this row's incentive is unknown, not 0 (a saved one, HR's or frozen when paid, still stands). Mark Paid is blocked.
        aimsUnavailable: aimsIncentives == null && !incentiveSaved && isAimsLinked(row),
        wageParts: Array.isArray(emp.wageParts) ? emp.wageParts : null,
        wageDays: emp.wageDays ?? null,
        // what the rule earned, for the payslip line and the sheet's hint; once saved with the row it no longer follows the switch
        unusedLeaveBonus: bonusSaved && row.unusedLeaveBonus != null ? row.unusedLeaveBonus : unusedLeave.amount,
        unusedLeaveNote: unusedLeave.note,
        customBonusSaved: bonusSaved,
        // HR's saved bonus always wins, and a row that is already Paid keeps what it was paid. Otherwise the extra day shows in Bonus.
        customBonus: bonusSaved || row.status === 'Paid' ? row.customBonus : unusedLeave.amount,
      };
    }).filter(Boolean);

    const unmatchedSaved = savedRecords.filter(s =>
      !droppedIds.has(String(s.employeeId || '').toUpperCase()) &&
      !synthesizedRecords.some(r =>
        r.id === s.id ||
        (r.employeeId && s.employeeId && r.employeeId.toUpperCase() === s.employeeId.toUpperCase())
      )
    );
    // The current sheet is the active team only: a separated person's last salary is paid from History (Record a payment /
    // typed payslip). Past cycles still list them, so their old months stay readable.
    const gone = new Set((!cycle || cycle === 'Current Cycle') ? (allEmps || []).filter((e) => isInactiveEmployee(e)).flatMap((e) => [e.employeeId, e.rawEmployeeId].filter(Boolean).map((x) => String(x).toUpperCase())) : []);
    return [...synthesizedRecords, ...unmatchedSaved].filter((r) => !gone.has(String(r.employeeId || '').toUpperCase()));
  } catch (synthErr) {
    console.error('[HrmsFirestoreAdapter] Failed to synthesize payroll records:', synthErr);
    return [];
  }
}

async function addPayrollRecord(record) {
  assertSafeWriteTarget(C.payroll);
  const recId = record.id || `pay-${Date.now()}`;
  const docRef = doc(fs, C.payroll, recId);
  const payload = {
    ...record,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(docRef, payload, { merge: true });
  return { id: recId, ...payload };
}

// ── Candidates (Isolated in hrms_candidates) ───────────────────────────────
async function getCandidates() {
  try {
    const snap = await getDocs(collection(fs, C.candidates));
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getCandidates query notice:', err?.message || err);
  }
  return [];
}

async function addCandidate(candidateData) {
  assertSafeWriteTarget(C.candidates);
  const docRef = await addDoc(collection(fs, C.candidates), {
    addedBy: fbAuth.currentUser?.email || null, // who typed a walk-in in; careers-form rows are written by the applicant instead
    ...candidateData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await logAudit('CREATE_CANDIDATE', 'admin', C.candidates, docRef.id, candidateData);
  return { id: docRef.id, ...candidateData };
}

async function updateCandidate(id, patch = {}) {
  assertSafeWriteTarget(C.candidates);
  const docRef = doc(fs, C.candidates, id);
  await setDoc(docRef, { ...patch, updatedAt: serverTimestamp() }, { merge: true });
  await logAudit('UPDATE_CANDIDATE', 'admin', C.candidates, id, patch);
  return { success: true, id, ...patch };
}

async function updateCandidateStage(id, stage, extra = {}) {
  assertSafeWriteTarget(C.candidates);
  const docRef = doc(fs, C.candidates, id);
  const prev = (await getDoc(docRef)).data() || {};
  const patch = { status: stage, stage, updatedAt: serverTimestamp(), ...extra };
  await setDoc(docRef, patch, { merge: true });
  await logAudit('UPDATE_CANDIDATE_STAGE', 'admin', C.candidates, id, { stage, ...extra });
  if (stage === 'Rejected' && prev.status !== 'Rejected') {
    const reasonSummary = extra?.rejectionReason ? ` (${extra.rejectionReason})` : '';
    await notify(HR_INBOX, { type: 'recruitment', title: 'Candidate rejected', body: `${prev.name || prev.candidateName || id} marked as Rejected${reasonSummary}`, link: '/hrms/recruitment' });
  }
  if ((stage === 'Hired' || stage === 'Joined') && prev.employeeId) {
    await notify(prev.employeeId, { type: 'recruitment', title: 'Offer extended', body: 'Congratulations! HR has moved your application to the hiring stage.', link: '/hrms/portal/ess' });
  }
  return { success: true, id, stage, ...extra };
}

// Rating survives rejection — lets HR revisit a good-but-unaffordable
// candidate later without re-interviewing. Lives on the candidate doc itself,
// not a subcollection: it's one HR judgment about the person, not per-interview.
async function updateCandidateRating(id, rating, note) {
  assertSafeWriteTarget(C.candidates);
  const docRef = doc(fs, C.candidates, id);
  await setDoc(docRef, { rating, ratingNote: note || '', ratedAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true });
  await logAudit('UPDATE_CANDIDATE_RATING', 'admin', C.candidates, id, { rating, note });
  return { success: true, id, rating };
}

// Question set a careers application was answered against — HR groups the
// answers by its sections. Null when the set is missing (walk-in, legacy row).
async function getScreeningSet(id) {
  if (!id) return null;
  const snap = await getDoc(doc(fs, 'hrms_screening_sets', id));
  return snap.exists() ? snap.data() : null;
}

// Logo / banner for an application form. Returns a public download URL the
// form stores and the public page shows as a plain <img>.
async function uploadFormAsset(file) {
  if (!storage) throw new Error('File storage is not configured for this project.');
  if (!String(file?.type || '').startsWith('image/')) throw new Error('Please choose an image file.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Image is over 5 MB.');
  const path = `form_assets/${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`;
  const snap = await uploadBytes(ref(storage, path), file, { contentType: file.type });
  return getDownloadURL(snap.ref);
}

// Opens an applicant upload. Only careers_uploads/ paths: the applicant wrote
// the path, so never resolve one pointing elsewhere in the bucket.
async function getCareersFileUrl(path) {
  if (!storage || !String(path || '').startsWith('careers_uploads/')) {
    throw new Error('This file is not an applicant upload.');
  }
  return getDownloadURL(ref(storage, path));
}

// Answers + uploads of one careers application (same id as its card).
// Returns { answers: {questionId: value}, files: {questionId: path} }.
async function getApplicationDetails(id) {
  const [a, f] = await Promise.all([
    getDoc(doc(fs, 'hrms_application_answers', id)),
    getDoc(doc(fs, 'hrms_application_files', id)),
  ]);
  if (!a.exists() && !f.exists()) return null;
  return {
    answers: Object.fromEntries((a.data()?.responses || []).map((r) => [r.questionId, r.answer])),
    files: Object.fromEntries(Object.entries(f.data()?.files || {}).map(([k, v]) => [k, v.path])),
  };
}

// Removes one application completely: the card, its answers, its file list, its interview records and the uploaded files. Hiring logins too (database and
// storage rules). It cannot be undone, so the screen asks first. The card goes last: if anything above fails, the card is
// still there and the delete can simply be run again.
async function deleteCandidate(id) {
  assertSafeWriteTarget(C.candidates);
  if (!id) throw new Error('No candidate id');
  const filesSnap = await getDoc(doc(fs, 'hrms_application_files', id));
  const paths = Object.values(filesSnap.data()?.files || {}).map((v) => v?.path)
    .filter((p) => typeof p === 'string' && p.startsWith(`careers_uploads/${id}/`)); // only this application's own uploads
  for (const p of paths) {
    try { await deleteObject(ref(storage, p)); } catch (e) { if (e?.code !== 'storage/object-not-found') throw e; }
  }
  // Background verification: every file in this case's folder (also ones the candidate took off their list), then the case.
  // The folder comes from the HR-only index, never from a path inside the case, which the candidate can write.
  const bgvToken = (await getDoc(doc(fs, 'hrms_bgv_index', id))).data()?.token;
  if (typeof bgvToken === 'string' && /^[A-Za-z0-9]+$/.test(bgvToken)) {
    for (const item of (await listAll(ref(storage, `bgv_uploads/${bgvToken}`))).items) {
      try { await deleteObject(item); } catch (e) { if (e?.code !== 'storage/object-not-found') throw e; }
    }
    await deleteDoc(doc(fs, 'hrms_bgv', bgvToken));
  }
  const interviews = await getDocs(query(collection(fs, C.interviews), where('candidateId', '==', id)));
  await Promise.all([
    ...interviews.docs.map((d) => deleteDoc(d.ref)),
    deleteDoc(doc(fs, 'hrms_bgv_index', id)),
    deleteDoc(doc(fs, 'hrms_application_files', id)),
    deleteDoc(doc(fs, 'hrms_application_answers', id)),
  ]);
  await deleteDoc(doc(fs, C.candidates, id));
  await logAudit('DELETE_CANDIDATE', null, C.candidates, id, { files: paths.length });
  return { success: true, id };
}

// ── Job postings (hrms_job_postings) ───────────────────────────────────────
// One doc per vacancy: the opening AND its description live together, so the
// careers site reads a single object. `status` drives public visibility —
// rules expose 'published' docs to signed-out visitors, nothing else.
// onError is optional and extra: the callback still gets exactly what it always got.
function subscribeJobPostings(callback, onError) {
  try {
    return onSnapshot(collection(fs, C.jobPostings),
      (snap) => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      (err) => { console.warn('[HrmsFirestoreAdapter] subscribeJobPostings error:', err); callback([]); onError?.(err); });
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] subscribeJobPostings error:', err);
    onError?.(err);
    return () => {};
  }
}

async function getJobPostings() {
  try {
    const snap = await getDocs(collection(fs, C.jobPostings));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getJobPostings notice:', err?.message || err);
    return [];
  }
}

async function addJobPosting(job) {
  assertSafeWriteTarget(C.jobPostings);
  const payload = {
    ...job,
    status: job.status || 'draft',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const docRef = await addDoc(collection(fs, C.jobPostings), payload);
  await logAudit('CREATE_JOB_POSTING', null, C.jobPostings, docRef.id, { title: job.title });
  return { id: docRef.id, ...payload };
}

async function updateJobPosting(id, patch) {
  assertSafeWriteTarget(C.jobPostings);
  const next = { ...patch, updatedAt: serverTimestamp() };
  // publishedAt is stamped once, the first time a draft goes live — the careers
  // site sorts on it, so re-publishing a closed role must not reorder the list.
  if (patch.status === 'published' && !patch.publishedAt) next.publishedAt = serverTimestamp();
  await setDoc(doc(fs, C.jobPostings, id), next, { merge: true });
  await logAudit('UPDATE_JOB_POSTING', null, C.jobPostings, id, patch);
  return { success: true, id };
}

// ── Assets (Isolated in hrms_assets) ───────────────────────────────────────
async function getAssets() {
  try {
    const snap = await getDocs(collection(fs, C.assets));
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getAssets query notice:', err?.message || err);
  }
  return [];
}

async function addAsset(assetData) {
  assertSafeWriteTarget(C.assets);
  const docRef = await addDoc(collection(fs, C.assets), {
    ...assetData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await logAudit('CREATE_ASSET', 'admin', C.assets, docRef.id, assetData);
  return { id: docRef.id, ...assetData };
}

async function updateAsset(id, patch) {
  assertSafeWriteTarget(C.assets);
  const docRef = doc(fs, C.assets, id);
  await setDoc(docRef, { ...patch, updatedAt: serverTimestamp() }, { merge: true });
  await logAudit('UPDATE_ASSET', 'admin', C.assets, id, patch);
  if (patch.assignedTo) {
    await notify(patch.assignedTo, { type: 'asset', title: 'Asset assigned to you', body: `${patch.name || patch.assetName || 'An asset'} has been assigned to you.`, link: '/hrms/portal/ess' });
  }
  return { success: true, id, patch };
}

// ── Dynamic Rules / Settings (hrms_settings) ───────────────────────────────
async function getSettings() {
  try {
    const [rulesSnap, configSnap] = await Promise.all([
      getDoc(doc(fs, C.settings, 'rules')),
      getDoc(doc(fs, C.settings, 'config')),
    ]);
    const rulesData = rulesSnap.exists() ? rulesSnap.data() : {};
    const configData = configSnap.exists() ? configSnap.data() : {};
    // config is the newer of the two: the Settings page writes only config, saveSettings writes both with the same payload
    const merged = { ...rulesData, ...configData };
    return Object.keys(merged).length > 0 ? merged : null;
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getSettings notice:', err?.message || err);
    return null;
  }
}

async function saveSettings(rules) {
  assertSafeWriteTarget(C.settings);
  const payload = { ...rules, updatedAt: serverTimestamp() };
  await Promise.all([
    setDoc(doc(fs, C.settings, 'rules'), payload, { merge: true }),
    setDoc(doc(fs, C.settings, 'config'), payload, { merge: true }),
  ]);
  await logAudit('SAVE_SETTINGS', 'admin', C.settings, 'rules', rules);
  return { success: true, rules };
}

// ── Dynamic Leave Policies & Custom Quotas ──────────────────────────────────
async function getLeavePolicy() {
  try {
    const snap = await getDoc(doc(fs, C.settings, 'leave_policy'));
    if (snap.exists()) return snap.data()?.policy || snap.data();
    const configSnap = await getDoc(doc(fs, C.settings, 'config'));
    if (configSnap.exists() && configSnap.data()?.leavePolicy) return configSnap.data().leavePolicy;
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getLeavePolicy notice:', err?.message || err);
  }
  return null;
}

async function saveLeavePolicy(policy) {
  assertSafeWriteTarget(C.settings);
  await setDoc(doc(fs, C.settings, 'leave_policy'), { policy, updatedAt: serverTimestamp() }, { merge: true });
  await logAudit('SAVE_LEAVE_POLICY', 'admin', C.settings, 'leave_policy', policy);
  return { success: true, policy };
}

function subscribeLeavePolicy(callback) {
  if (typeof callback !== 'function') return () => {};
  try {
    return onSnapshot(doc(fs, C.settings, 'leave_policy'), (snap) => {
      if (snap.exists()) {
        callback(snap.data()?.policy || snap.data());
      } else {
        callback(null);
      }
    }, (err) => console.warn('[HrmsFirestoreAdapter] subscribeLeavePolicy err:', err));
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] subscribeLeavePolicy init:', err);
    return () => {};
  }
}

async function updateEmployeeCustomLeaves(employeeId, customLeaves, balancePatch = null) {
  assertSafeWriteTarget(C.employees);
  const patch = { customLeaves };
  if (balancePatch && typeof balancePatch === 'object') {
    patch.leaveBalance = balancePatch;
  }
  return updateEmployee(employeeId, patch);
}


// ── AIMS Payout Outbox Staging Queue (Zero mutation to live AIMS) ──────────
async function queueAimsExpense(payout) {
  assertSafeWriteTarget(C.outbox);
  const outboxId = payout.payoutId || (payout.referenceId ? `payout-${payout.referenceId}` : `payout-${Date.now()}`);
  await setDoc(doc(fs, C.outbox, outboxId), {
    ...payout,
    payoutId: outboxId,
    synced: false,
    createdAt: serverTimestamp(),
  }, { merge: true });
  await logAudit('QUEUE_AIMS_EXPENSE', 'admin', C.outbox, outboxId, payout);
  return { success: true, outboxId };
}

// ── STRICT READ-ONLY TAP: Real Biometric & Web Attendance ──────────────────
async function getLiveAttendance(dateKey = new Date().toISOString().split('T')[0]) {
  try {
    const snap = await getDocs(collection(fs, COLLECTIONS.ATTENDANCE, dateKey, 'records'));
    if (snap.empty) return [];
    return snap.docs
      .map(d => {
        const data = d.data();
        if (isExcludedAccount(data)) return null;
        const norm = normalizeEmployeeData({
          name: data.employeeName || data.userName,
          email: data.userEmail || data.email,
          employeeId: data.employeeId || data.userId,
          department: data.department,
        });
        const inT = data.checkInTime?.toDate ? data.checkInTime.toDate() : (data.checkInTime ? new Date(data.checkInTime) : null);
        const outT = data.checkOutTime?.toDate ? data.checkOutTime.toDate() : (data.checkOutTime ? new Date(data.checkOutTime) : null);
        const fmtTime = (dt) => dt ? `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}` : null;
        return {
          id: d.id,
          date: dateKey,
          employeeId: norm.employeeId || data.employeeId || data.userId || 'AMB-UNKNOWN',
          name: norm.name || data.employeeName || data.userName || 'Faculty',
          department: norm.department || data.department || 'Academic Faculty',
          shift: 'General',
          inTime: fmtTime(inT),
          outTime: fmtTime(outT),
          status: (data.status || 'Present').charAt(0).toUpperCase() + (data.status || 'Present').slice(1),
          punchSource: data.source || (data.hikvisionId ? 'Biometric Device' : 'Biometric Web Check-in'),
          breakMinutes: 0,
          rawCheckIn: inT,
          rawCheckOut: outT,
        };
      })
      .filter(Boolean);
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getLiveAttendance error:', err);
    return [];
  }
}

// ── STRICT READ-ONLY TAP: Real Staff Leave Requests ────────────────────────
// null = no employee on the doc: skipped (warned), never filed under a made-up 'AMB-001'.
// A custom leave type stays as typed; a missing date stays null, never "today".
export function normalizeLeaveDoc(docId, data) {
  const employeeId = data.employeeId || data.userId;
  if (!employeeId) {
    console.warn('[HrmsFirestoreAdapter] leave request without employee skipped:', docId);
    return null;
  }
  const rawType = data.leaveType || data.type || 'CL';
  const typeCode = String(rawType).toUpperCase();
  const from = data.startDate || data.fromDate || data.date || null;
  const to = data.endDate || data.toDate || from;
  const rawStatus = (data.status || data.approvalStatus || 'Pending').toString();
  const statusNormalized =
    rawStatus.toLowerCase() === 'approved' ? 'Approved' :
    rawStatus.toLowerCase() === 'rejected' ? 'Rejected' :
    rawStatus === 'pending_admin' || rawStatus === 'Pending_Admin' ? 'Pending_Admin' :
    rawStatus.toLowerCase() === 'pending' || rawStatus.toLowerCase() === 'pending_manager' ? 'Pending_Manager' :
    rawStatus;

  return {
    id: docId,
    employeeId,
    name: data.employeeName || data.userName || data.name || 'Faculty',
    type: ['CL', 'SL', 'EL', 'AL', 'LOP', 'COMP', 'ML', 'PL'].includes(typeCode) ? typeCode : rawType,
    fromDate: from,
    toDate: to,
    startDate: from,
    endDate: to,
    days: Number(data.totalDays) || Number(data.days) || 1,
    totalDays: Number(data.totalDays) || Number(data.days) || 1,
    halfDaySession: data.halfDaySession || null,
    source: data.source || null,
    reason: data.reason || 'Personal / Academic Leave',
    status: statusNormalized,
    rawStatus: data.status,
    approver: data.approver || (data.adminRemark ? `Admin (${data.adminRemark})` : (statusNormalized === 'Approved' ? 'Director / Admin' : 'Pending Review')),
    adminRemark: data.adminRemark || data.rejectionReason || null,
    appliedAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : (typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString()),
    createdAt: data.createdAt,
  };
}

async function getLiveLeaves() {
  try {
    const snap = await getDocs(collection(fs, 'leaveRequests'));
    if (snap.empty) return [];
    return snap.docs.map(d => normalizeLeaveDoc(d.id, d.data())).filter(Boolean);
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getLiveLeaves error:', err);
    return [];
  }
}

// Security rules are not filters: a non-admin listening to the WHOLE
// collection is refused outright, not handed the subset they may read. So an
// employee view must pass its own ids ({ employeeIds: [employeeId, uid] } —
// the mobile app files leave under the uid). Admin/manager views pass nothing.
const ownedBy = (col, employeeIds) => (employeeIds && employeeIds.length
  ? query(collection(fs, col), where('employeeId', 'in', employeeIds))
  : collection(fs, col));

function subscribeToLiveLeaves(callback, { employeeIds } = {}) {
  try {
    const q = ownedBy('leaveRequests', employeeIds);
    return onSnapshot(q, (snap) => {
      const docs = snap.docs.map(d => normalizeLeaveDoc(d.id, d.data())).filter(Boolean);
      docs.sort((a, b) => {
        const aT = a.createdAt?.toMillis?.() ?? (a.appliedAt ? new Date(a.appliedAt).getTime() : 0);
        const bT = b.createdAt?.toMillis?.() ?? (b.appliedAt ? new Date(b.appliedAt).getTime() : 0);
        return bT - aT;
      });
      callback(docs);
    }, (err) => {
      console.warn('[HrmsFirestoreAdapter] subscribeToLiveLeaves error:', err);
      callback([]);
    });
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] subscribeToLiveLeaves error:', err);
    return () => {};
  }
}

// ── STRICT READ-ONLY TAP: Real Shift & Timings ─────────────────────────────
async function getLiveShiftSettings() {
  try {
    const snap = await getDoc(doc(fs, 'config', 'officeSettings'));
    if (snap.exists()) {
      const data = snap.data();
      const startH = String(data.startHour ?? 9).padStart(2, '0');
      const startM = String(data.startMinute ?? 0).padStart(2, '0');
      const endH = String(data.endHour ?? 18).padStart(2, '0');
      const endM = String(data.endMinute ?? 0).padStart(2, '0');
      return {
        start: `${startH}:${startM}`,
        end: `${endH}:${endM}`,
        graceMinutes: data.lateGraceMinutes ?? 15,
        minWorkHours: data.minWorkHours ?? 8,
        maxBreakMinutes: data.maxBreakTimeMinutes ?? 60,
      };
    }
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getLiveShiftSettings error:', err);
  }
  return { start: '09:00', end: '18:00', graceMinutes: 15, minWorkHours: 8, maxBreakMinutes: 60 };
}

// ── Helpdesk (Isolated in hrms_helpdesk) ───────────────────────────────────────
async function getHelpdeskTickets({ employeeIds } = {}) {
  try {
    const snap = await getDocs(ownedBy('hrms_helpdesk', employeeIds));
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getHelpdeskTickets notice:', err);
  }
  return [];
}

// Live, so an HR reply or resolution reaches the employee without a reload.
function subscribeHelpdeskTickets(callback, { employeeIds } = {}) {
  return onSnapshot(ownedBy('hrms_helpdesk', employeeIds),
    (snap) => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
    (err) => { console.warn('[HrmsFirestoreAdapter] subscribeHelpdeskTickets error:', err); callback([]); });
}

async function createHelpdeskTicket(ticketData) {
  assertSafeWriteTarget('hrms_helpdesk');
  const docRef = await addDoc(collection(fs, 'hrms_helpdesk'), {
    ...ticketData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await logAudit('CREATE_HELPDESK_TICKET', 'admin', 'hrms_helpdesk', docRef.id, ticketData);
  await notify(HR_INBOX, { type: 'helpdesk', title: 'New helpdesk ticket', body: `${ticketData.employeeName || ticketData.employeeId || 'Staff'}: ${ticketData.subject || ''}`, link: '/hrms/helpdesk' });
  return { id: docRef.id, ...ticketData };
}

async function updateHelpdeskTicket(id, patch) {
  assertSafeWriteTarget('hrms_helpdesk');
  const docRef = doc(fs, 'hrms_helpdesk', id);
  const payload = { ...patch, updatedAt: serverTimestamp() };
  await updateDoc(docRef, payload);
  await logAudit('UPDATE_HELPDESK_TICKET', 'admin', 'hrms_helpdesk', id, patch);
  if (patch.status || patch.response || patch.reply) {
    const t = (await getDoc(docRef)).data() || {};
    await notify(t.employeeId, { type: 'helpdesk', title: `Helpdesk ticket ${patch.status ? String(patch.status).toLowerCase() : 'updated'}`, body: t.subject || '', link: '/hrms/portal/ess' });
  }
  return { success: true, id, patch };
}

// ── HR Letters History (hrms_letters) ──────────────────────────────────────
function subscribeToLetters(callback) {
  try {
    return onSnapshot(collection(fs, 'hrms_letters'), (snap) => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      docs.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      callback(docs);
    }, (err) => {
      console.warn('[HrmsFirestoreAdapter] subscribeToLetters error:', err);
      callback([]);
    });
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] subscribeToLetters error:', err);
    return () => {};
  }
}

// An employee's own letters (the rules let staff read only their own). Read-only: only HR writes letters.
function subscribeToMyLetters(callback, { employeeIds } = {}) {
  if (!employeeIds || !employeeIds.length) { callback([]); return () => {}; }
  return onSnapshot(ownedBy('hrms_letters', employeeIds), (snap) => {
    const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    docs.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
    callback(docs);
  }, (err) => {
    console.warn('[HrmsFirestoreAdapter] subscribeToMyLetters error:', err);
    callback([]);
  });
}

async function createLetter(letterData) {
  assertSafeWriteTarget('hrms_letters');
  const docRef = await addDoc(collection(fs, 'hrms_letters'), {
    ...letterData,
    createdAt: serverTimestamp(),
  });
  await logAudit('CREATE_LETTER', 'admin', 'hrms_letters', docRef.id, letterData);
  return { id: docRef.id, ...letterData };
}

// ── Leave Requests Writes ──────────────────────────────────────────────
async function addLeaveRequest(leaveData) {
  assertSafeWriteTarget('leaveRequests');
  const payload = {
    ...leaveData,
    employeeId: leaveData.employeeId || leaveData.userId || '',
    employeeName: leaveData.name || leaveData.employeeName || 'Staff Member',
    userName: leaveData.name || leaveData.employeeName || 'Staff Member',
    name: leaveData.name || leaveData.employeeName || 'Staff Member',
    startDate: leaveData.fromDate || leaveData.startDate,
    endDate: leaveData.toDate || leaveData.endDate || leaveData.fromDate,
    fromDate: leaveData.fromDate || leaveData.startDate,
    toDate: leaveData.toDate || leaveData.endDate || leaveData.fromDate,
    totalDays: Number(leaveData.days) || 1,
    days: Number(leaveData.days) || 1,
    leaveType: leaveData.type || leaveData.leaveType || 'CL',
    type: leaveData.type || leaveData.leaveType || 'CL',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  // Bad dates/days, half day on a range, overlap with the person's live leave: refuse before writing.
  let mine = [];
  try { mine = (await getDocs(query(collection(fs, 'leaveRequests'), where('employeeId', '==', payload.employeeId)))).docs.map((d) => d.data()); } catch (_) { /* unreadable: shape checks still run */ }
  validateLeaveRequest(payload, mine);
  const docRef = await addDoc(collection(fs, 'leaveRequests'), payload);

  // Admin "Record / Grant Staff Leave" can create a request that is already
  // approved, bypassing updateLeaveRequestStatus — deduct here so no approved
  // leave escapes balance accounting regardless of entry point.
  if (isApprovedStatus(payload.status) && payload.employeeId && payload.totalDays > 0) {
    try {
      const employeeRef = await resolveEmployeeDocRef(payload.employeeId);
      await applyLeaveBalanceDelta(employeeRef, payload.leaveType, -payload.totalDays);
    } catch (err) {
      console.error('[HrmsFirestoreAdapter] Leave balance deduction failed on direct grant:', err?.message || err);
      throw err;
    }
  }

  await logAudit('CREATE_LEAVE_REQUEST', 'admin', 'leaveRequests', docRef.id, payload);
  if (!isApprovedStatus(payload.status)) {
    await notify(HR_INBOX, { type: 'leave', title: 'New leave request', body: `${payload.employeeName}: ${payload.days} day(s) ${payload.type}`, link: '/hrms/leave' });
  }
  return { id: docRef.id, ...payload };
}

async function updateLeaveRequestStatus(id, statusOrPatch) {
  assertSafeWriteTarget('leaveRequests');
  const docRef = doc(fs, 'leaveRequests', id);

  let rawPatch = typeof statusOrPatch === 'object' && statusOrPatch !== null
    ? { ...statusOrPatch }
    : { status: statusOrPatch };

  delete rawPatch.id;

  const rawStatus = rawPatch.status || 'Pending';
  const normStatus =
    rawStatus.toLowerCase() === 'approved' ? 'approved' :
    rawStatus.toLowerCase() === 'rejected' ? 'rejected' :
    rawStatus;

  const cleanPatch = {
    ...rawPatch,
    status: normStatus,
    approvalStatus: rawStatus,
    adminRemark: rawPatch.adminRemark || rawPatch.finalNotes || rawPatch.rejectionReason || rawPatch.comments || null,
    reviewedAt: serverTimestamp(),
    resolvedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  Object.keys(cleanPatch).forEach((k) => {
    if (cleanPatch[k] === undefined) delete cleanPatch[k];
  });

  // Pre-read only to find the employee doc; the decision happens below.
  const pre = await getDoc(docRef);
  const employeeRef = await resolveEmployeeDocRef((pre.exists() ? pre.data() : {}).employeeId || rawPatch.employeeId);

  // Status check, status write and balance change in ONE transaction. They
  // used to be three steps, so two HR approving at once (or a double-click)
  // both saw "not approved yet" and deducted the balance twice. Firestore
  // retries the loser, which then sees 'approved' and changes nothing. The
  // stored status decides, never the client patch (it echoes optimistic UI).
  const existing = await runTransaction(fs, async (tx) => {
    const snap = await tx.get(docRef);
    const cur = snap.exists() ? snap.data() : {};
    const empSnap = employeeRef ? await tx.get(employeeRef) : null;
    const willBeApproved = isApprovedStatus(normStatus);
    const days = Number(cur.totalDays ?? cur.days ?? rawPatch.days ?? 0);
    // A withdrawn/cancelled request is dead: approving it would deduct balance for leave the employee withdrew.
    if (willBeApproved && ['cancelled', 'withdrawn'].includes(String(cur.status || '').toLowerCase())) throw new Error('This leave was withdrawn by the employee.');
    tx.update(docRef, cleanPatch);
    if (isApprovedStatus(cur.status) !== willBeApproved && days > 0 && empSnap?.exists()) {
      const field = resolveBalanceField(cur.leaveType || cur.type || rawPatch.leaveType || rawPatch.type);
      const bal = { ...DEFAULT_LEAVE_BALANCE, ...(empSnap.data().leaveBalance || {}) };
      tx.update(employeeRef, {
        leaveBalance: { ...bal, [field]: Number(bal[field] || 0) + (willBeApproved ? -days : days) },
        updatedAt: serverTimestamp(),
      });
    }
    return cur;
  });

  await logAudit('UPDATE_LEAVE_REQUEST', 'admin', 'leaveRequests', id, cleanPatch);
  if ((normStatus === 'approved' || normStatus === 'rejected') && normStatus !== String(existing.status || '').toLowerCase()) {
    await notify(existing.employeeId, {
      type: 'leave', title: `Leave ${normStatus}`,
      body: `${existing.days || existing.totalDays || ''} day(s) from ${existing.fromDate || existing.startDate || ''}${cleanPatch.adminRemark ? ` — ${cleanPatch.adminRemark}` : ''}`,
      link: '/hrms/portal/ess',
    });
  }
  return { success: true, id, ...cleanPatch };
}

// ── Onboarding (hrms_onboarding) ───────────────────────────────────────────
async function getOnboardingHires() {
  try {
    const snap = await getDocs(collection(fs, C.onboarding));
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getOnboardingHires notice:', err?.message || err);
  }
  return initialNewHires ? initialNewHires.map(h => ({ ...h })) : [];
}

function subscribeToOnboardingHires(callback) {
  try {
    return onSnapshot(collection(fs, C.onboarding), (snap) => {
      callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => {
      console.warn('[HrmsFirestoreAdapter] subscribeToOnboardingHires error:', err);
      callback([]);
    });
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] subscribeToOnboardingHires error:', err);
    return () => {};
  }
}

async function addOnboardingHire(hireData) {
  assertSafeWriteTarget(C.onboarding);
  const { id, ...data } = hireData;
  // A fixed id (cand-<candidateId>) makes a repeat hire a no-op, never a
  // reset of checklist progress HR already ticked.
  const docRef = id ? doc(fs, C.onboarding, id) : doc(collection(fs, C.onboarding));
  if (id && (await getDoc(docRef)).exists()) return { id, ...data, existed: true };
  await setDoc(docRef, { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  await logAudit('CREATE_ONBOARDING_HIRE', null, C.onboarding, docRef.id, data);
  await notify(HR_INBOX, { type: 'onboarding', title: 'New hire onboarding started', body: `${data.employeeName || data.name || 'A new hire'} onboarding checklist created.`, link: '/hrms/onboarding' });
  return { id: docRef.id, ...data };
}

async function updateOnboardingHire(id, patch) {
  assertSafeWriteTarget(C.onboarding);
  const docRef = doc(fs, C.onboarding, id);
  await setDoc(docRef, { ...patch, updatedAt: serverTimestamp() }, { merge: true });
  await logAudit('UPDATE_ONBOARDING_HIRE', null, C.onboarding, id, patch);
  if (patch.status === 'Completed') {
    if (patch.employeeId) {
      await notify(patch.employeeId, { type: 'onboarding', title: 'Onboarding complete', body: 'Your onboarding checklist is complete. Welcome aboard!', link: '/hrms/portal/ess' });
    }
    // Auto-create employee from onboarding data
    const hireSnap = await getDoc(docRef);
    const hire = hireSnap.exists() ? hireSnap.data() : patch;
    const empName = hire.employeeName || hire.name || patch.employeeName || '';
    if (empName) {
      try {
        await addEmployee({
          name: empName,
          email: hire.email || '',
          phone: hire.phone || '',
          department: hire.department || '',
          designation: hire.designation || hire.role || '',
          joiningDate: hire.joiningDate || new Date().toISOString().split('T')[0],
          status: 'Active',
          employmentType: hire.employmentType || 'Full-Time',
          onboardingId: id,
        });
      } catch (empErr) {
        console.warn('[HrmsFirestoreAdapter] auto-create employee from onboarding:', empErr?.message || empErr);
      }
    }
  }
  return { success: true, id, patch };
}

// ── Offboarding (hrms_offboarding) ─────────────────────────────────────────
async function getOffboardingCases() {
  try {
    const snap = await getDocs(collection(fs, C.offboarding));
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getOffboardingCases notice:', err?.message || err);
  }
  return initialExitCases ? initialExitCases.map(c => ({ ...c })) : [];
}

function subscribeToOffboardingCases(callback) {
  try {
    return onSnapshot(collection(fs, C.offboarding), (snap) => {
      callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => {
      console.warn('[HrmsFirestoreAdapter] subscribeToOffboardingCases error:', err);
      callback([]);
    });
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] subscribeToOffboardingCases error:', err);
    return () => {};
  }
}

async function addOffboardingCase(caseData) {
  assertSafeWriteTarget(C.offboarding);
  const docRef = await addDoc(collection(fs, C.offboarding), {
    ...caseData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await logAudit('CREATE_OFFBOARDING_CASE', null, C.offboarding, docRef.id, caseData);
  await notify(HR_INBOX, { type: 'offboarding', title: 'Exit process started', body: `${caseData.employeeName || caseData.employeeId || 'An employee'} exit checklist created.`, link: '/hrms/offboarding' });
  return { id: docRef.id, ...caseData };
}

async function updateOffboardingCase(id, patch) {
  assertSafeWriteTarget(C.offboarding);
  const docRef = doc(fs, C.offboarding, id);
  await setDoc(docRef, { ...patch, updatedAt: serverTimestamp() }, { merge: true });
  await logAudit('UPDATE_OFFBOARDING_CASE', null, C.offboarding, id, patch);
  if (patch.status === 'Completed') {
    const empId = patch.employeeId || patch.empDocId;
    if (empId) {
      await notify(empId, { type: 'offboarding', title: 'Exit process completed', body: 'Your offboarding checklist is complete. Best wishes for your next journey!', link: '/hrms/portal/ess' });
      try { await updateEmployee(empId, { status: 'Relieved' }); } catch (e) { console.warn('[HrmsFirestoreAdapter] auto-relieve:', e?.message); }
    }
  }
  return { success: true, id, patch };
}

// ── Document Vault (hrms_documents + Firebase Storage) ────────────────────
async function getDocuments(employeeId = null) {
  try {
    let q = collection(fs, C.documents);
    if (employeeId && employeeId !== 'All') {
      q = query(collection(fs, C.documents), where('employeeId', '==', employeeId));
    }
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getDocuments notice:', err?.message || err);
  }
  return [];
}

async function uploadDocument(fileOrBlob, metadata) {
  assertSafeWriteTarget(C.documents);
  let downloadUrl = null;
  const storagePath = `hrms_documents/${metadata.employeeId || 'general'}/${Date.now()}_${metadata.name || 'doc'}`;
  
  if (fileOrBlob && storage) {
    // Fail loudly. Swallowing this wrote a Firestore row with downloadUrl:null —
    // the document looked uploaded in the list but no file existed anywhere,
    // and HR only found out when Download said "no file on record".
    const storageRef = ref(storage, storagePath);
    const snapshot = await uploadBytes(storageRef, fileOrBlob);
    downloadUrl = await getDownloadURL(snapshot.ref);
  } else if (fileOrBlob && !storage) {
    throw new Error('File storage is not configured for this project — the document was not saved.');
  }

  const docPayload = {
    ...metadata,
    storagePath,
    downloadUrl: downloadUrl || metadata.downloadUrl || null,
    uploadedAt: new Date().toISOString().slice(0, 10),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(fs, C.documents), docPayload);
  await logAudit('UPLOAD_DOCUMENT', null, C.documents, docRef.id, { name: metadata.name, category: metadata.category });
  if (metadata.employeeId) {
    await notify(metadata.employeeId, { type: 'document', title: 'Document uploaded', body: `${metadata.name || 'A document'} has been added to your profile.`, link: '/hrms/portal/ess' });
  }
  return { id: docRef.id, ...docPayload };
}

async function deleteDocument(id, storagePath = null) {
  assertSafeWriteTarget(C.documents);
  if (storagePath && storage) {
    try {
      const storageRef = ref(storage, storagePath);
      await deleteObject(storageRef);
    } catch (e) {
      console.warn('[HrmsFirestoreAdapter] Storage delete warning:', e?.message || e);
    }
  }
  const docRef = doc(fs, C.documents, id);
  await deleteDoc(docRef);
  await logAudit('DELETE_DOCUMENT', null, C.documents, id, { storagePath });
  return { success: true, id };
}

// ── ATS Interviews (hrms_interviews) ───────────────────────────────────────
// Still resolves to [] when the read fails; onError lets the hiring screen tell "failed" from "none".
async function getInterviews(onError) {
  try {
    const snap = await getDocs(collection(fs, C.interviews));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getInterviews read failed:', err?.message || err);
    onError?.(err);
    return [];
  }
}

async function addInterview(interviewData) {
  assertSafeWriteTarget(C.interviews);
  const docRef = await addDoc(collection(fs, C.interviews), {
    ...interviewData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await logAudit('CREATE_INTERVIEW', null, C.interviews, docRef.id, interviewData);
  await notify(HR_INBOX, { type: 'interview', title: interviewData.status === 'Completed' ? 'Interview recorded' : 'Interview scheduled', body: `${interviewData.candidateName || interviewData.candidateId || 'Candidate'} — ${interviewData.date || ''}${interviewData.time ? ' at ' + interviewData.time : ''}`, link: '/hrms/recruitment' });
  return { id: docRef.id, ...interviewData };
}

async function updateInterview(id, patch) {
  assertSafeWriteTarget(C.interviews);
  const docRef = doc(fs, C.interviews, id);
  await setDoc(docRef, { ...patch, updatedAt: serverTimestamp() }, { merge: true });
  await logAudit('UPDATE_INTERVIEW', null, C.interviews, id, patch);
  return { success: true, id, patch };
}

// ── Expenses (hrms_expenses) ────────────────────────────────────────────────
async function getExpenses() {
  try {
    const snap = await getDocs(collection(fs, C.expenses));
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getExpenses notice:', err?.message || err);
  }
  return initialExpenses ? initialExpenses.map(e => ({ ...e })) : [];
}

function subscribeToExpenses(callback, { employeeIds } = {}) {
  try {
    return onSnapshot(ownedBy(C.expenses, employeeIds), (snap) => {
      callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => {
      console.warn('[HrmsFirestoreAdapter] subscribeToExpenses error:', err);
      callback([]);
    });
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] subscribeToExpenses error:', err);
    return () => {};
  }
}

async function addExpense(expenseData) {
  assertSafeWriteTarget(C.expenses);
  const docRef = await addDoc(collection(fs, C.expenses), {
    ...expenseData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await logAudit('CREATE_EXPENSE_CLAIM', null, C.expenses, docRef.id, expenseData);
  await notify(HR_INBOX, { type: 'expense', title: 'New expense claim', body: `${expenseData.employeeName || expenseData.employeeId}: ₹${Number(expenseData.amount) || 0} — ${expenseData.title || ''}`, link: '/hrms/expenses' });
  return { id: docRef.id, ...expenseData };
}

// Receipt upload — same storage pattern as uploadDocument(), scoped to its
// own path so expense receipts don't mix with the general documents list.
async function uploadExpenseReceipt(fileOrBlob, { employeeId = 'general', fileName = 'receipt' } = {}) {
  const storagePath = `hrms_expense_receipts/${employeeId}/${Date.now()}_${fileName}`;
  const storageRef = ref(storage, storagePath);
  const snapshot = await uploadBytes(storageRef, fileOrBlob);
  const downloadUrl = await getDownloadURL(snapshot.ref);
  return { storagePath, downloadUrl };
}

async function updateExpense(id, patch) {
  assertSafeWriteTarget(C.expenses);
  const docRef = doc(fs, C.expenses, id);
  await setDoc(docRef, { ...patch, updatedAt: serverTimestamp() }, { merge: true });
  await logAudit('UPDATE_EXPENSE_CLAIM', null, C.expenses, id, patch);
  if (patch.status && !String(patch.status).startsWith('Pending')) {
    const claim = (await getDoc(docRef)).data() || {};
    await notify(claim.employeeId, { type: 'expense', title: `Expense claim ${String(patch.status).toLowerCase()}`, body: `₹${Number(claim.amount) || 0} — ${claim.title || ''}`, link: '/hrms/portal/my_expenses' });
  }
  // A Reimbursed claim is booked in AIMS by the server (functions-alerts aimsReimbursementSync), not from here.
  return { success: true, id, patch };
}

async function deleteExpense(id) {
  assertSafeWriteTarget(C.expenses);
  await deleteDoc(doc(fs, C.expenses, id));
  await logAudit('DELETE_EXPENSE_CLAIM', null, C.expenses, id, {});
  return { success: true, id };
}

// ── Performance Management (hrms_performance_goals & hrms_appraisals) ────────
async function getPerformanceGoals() {
  try {
    const snap = await getDocs(collection(fs, C.goals));
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getPerformanceGoals notice:', err?.message || err);
  }
  return [];
}

function subscribeToPerformanceGoals(callback) {
  try {
    return onSnapshot(collection(fs, C.goals), (snap) => {
      callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => {
      console.warn('[HrmsFirestoreAdapter] subscribeToPerformanceGoals error:', err);
      callback([]);
    });
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] subscribeToPerformanceGoals error:', err);
    return () => {};
  }
}

async function addPerformanceGoal(goalData) {
  assertSafeWriteTarget(C.goals);
  const docRef = await addDoc(collection(fs, C.goals), {
    ...goalData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await logAudit('CREATE_PERFORMANCE_GOAL', null, C.goals, docRef.id, goalData);
  return { id: docRef.id, ...goalData };
}

function subscribeToPerformanceFeedback(callback) {
  try {
    return onSnapshot(collection(fs, C.feedback), (snap) => {
      callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => {
      console.warn('[HrmsFirestoreAdapter] subscribeToPerformanceFeedback error:', err);
      callback([]);
    });
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] subscribeToPerformanceFeedback error:', err);
    return () => {};
  }
}

async function addPerformanceFeedback(feedbackData) {
  assertSafeWriteTarget(C.feedback);
  const docRef = await addDoc(collection(fs, C.feedback), {
    ...feedbackData,
    createdAt: serverTimestamp(),
  });
  await logAudit('CREATE_PERFORMANCE_FEEDBACK', null, C.feedback, docRef.id, feedbackData);
  return { id: docRef.id, ...feedbackData };
}

async function updatePerformanceGoal(id, patch) {
  assertSafeWriteTarget(C.goals);
  const docRef = doc(fs, C.goals, id);
  await setDoc(docRef, { ...patch, updatedAt: serverTimestamp() }, { merge: true });
  await logAudit('UPDATE_PERFORMANCE_GOAL', null, C.goals, id, patch);
  return { success: true, id, patch };
}

async function getPerformanceReviews({ employeeIds } = {}) {
  try {
    const snap = await getDocs(ownedBy(C.appraisals, employeeIds));
    if (!snap.empty) {
      // hrms_appraisals also holds salary-hike records (type: 'SALARY_APPRAISAL')
      // from the Payroll module's appraisal feature — different shape, exclude them.
      return snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(r => r.type !== 'SALARY_APPRAISAL');
    }
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getPerformanceReviews notice:', err?.message || err);
  }
  return [];
}

async function submitAppraisalReview(reviewData) {
  assertSafeWriteTarget(C.appraisals);
  const docRef = await addDoc(collection(fs, C.appraisals), {
    ...reviewData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await logAudit('SUBMIT_APPRAISAL_REVIEW', null, C.appraisals, docRef.id, reviewData);
  if (reviewData.employeeId) {
    await notify(reviewData.employeeId, { type: 'appraisal', title: 'Performance review submitted', body: `Your ${reviewData.period || 'performance'} review has been recorded.`, link: '/hrms/portal/ess' });
  }
  return { id: docRef.id, ...reviewData };
}

async function getSalaryAppraisals() {
  try {
    const snap = await getDocs(collection(fs, C.appraisals));
    if (!snap.empty) {
      const records = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      return records.filter(r => r.type === 'SALARY_APPRAISAL' || r.appraisalPercentage != null);
    }
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getSalaryAppraisals notice:', err?.message || err);
  }
  return [];
}

async function submitSalaryAppraisal({
  employeeId,
  empDocId,
  employeeName,
  department,
  baseSalary,
  previousBaseSalary,
  appraisalPercentage,
  appraisalDate,
  appraisalIncrement,
  newBaseSalary,
  notes,
  cycle,
  previousPercentage,
}) {
  assertSafeWriteTarget(C.appraisals);
  const effDate = appraisalDate || new Date().toISOString().split('T')[0];
  const numBase = Number(baseSalary != null ? baseSalary : previousBaseSalary) || 0;
  const numPct = Number(appraisalPercentage) || 0;
  // 0% is a removal: the hike goes away, the base stays, and the history keeps both the old and the new state.
  const isRemoval = numPct <= 0;
  const numInc = numPct > 0 && numBase > 0 ? Math.round((numBase * numPct) / 100) : (Number(appraisalIncrement) || 0);
  const numNew = Number(newBaseSalary) || (numBase + numInc);

  const payload = {
    type: 'SALARY_APPRAISAL',
    action: isRemoval ? 'REMOVE' : 'GRANT',
    previousPercentage: Number(previousPercentage) || 0,
    employeeId: employeeId || '',
    empDocId: empDocId || employeeId || '',
    employeeName: employeeName || 'Employee',
    department: department || 'General',
    baseSalary: numBase,
    previousBaseSalary: numBase,
    appraisalPercentage: numPct,
    appraisalDate: effDate,
    appraisalIncrement: numInc,
    newBaseSalary: numNew,
    revisedBaseSalary: numNew,
    notes: notes || '',
    cycle: cycle || 'Current Cycle',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(fs, C.appraisals), payload);

  // Employee doc lives under its Firestore UID (empDocId); the payroll doc
  // must always be keyed by the canonical employeeId (AMB-XXX) — mixing the
  // two here previously created two separate payroll docs for one person.
  const employeeDocTarget = empDocId || employeeId;
  const payrollDocTarget = employeeId || empDocId;
  if (employeeDocTarget) {
    const updateData = {
      baseSalary: numBase,
      previousBaseSalary: numBase,
      appraisalPercentage: numPct,
      appraisalDate: isRemoval ? '' : effDate,
      appraisalIncrement: numInc,
      revisedBaseSalary: numNew,
      appraisalNotes: isRemoval ? '' : (notes || ''),
      ...(isRemoval ? {} : { lastAppraisalDate: effDate }),
      isCustomSalary: true,
    };
    try {
      await updateEmployee(employeeDocTarget, updateData);
    } catch (empErr) {
      console.warn('[HrmsFirestoreAdapter] submitSalaryAppraisal employee update notice:', empErr);
    }

    try {
      // Denormalize identity fields onto hrms_payroll too — this may be the
      // record's first write, and the payroll table renders directly from
      // these fields (it doesn't join back to hrms_employees).
      await updatePayrollRecord(`pay-${payrollDocTarget}`, {
        ...updateData,
        employeeId: payrollDocTarget,
        name: employeeName || 'Employee',
        department: department || 'General',
      });
    } catch (payErr) {
      console.warn('[HrmsFirestoreAdapter] submitSalaryAppraisal payroll update notice:', payErr);
    }
  }

  await logAudit('SUBMIT_SALARY_APPRAISAL', 'admin', C.appraisals, docRef.id, payload);
  return { id: docRef.id, ...payload };
}

// ── Announcements (hrms_announcements) ────────────────────────────────────
// Shape: { title, body, author, pinned, active, createdAt }
// `active` is toggled by HR; no automatic expiry to keep it simple.
function subscribeToAnnouncements(callback) {
  try {
    const q = query(
      collection(fs, 'hrms_announcements'),
      where('active', '==', true),
      orderBy('pinned', 'desc'),
      orderBy('createdAt', 'desc'),
    );
    return onSnapshot(q,
      (snap) => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      (err) => { console.warn('[HrmsFirestoreAdapter] subscribeToAnnouncements:', err); callback([]); },
    );
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] subscribeToAnnouncements:', err);
    return () => {};
  }
}

async function addAnnouncement(data) {
  assertSafeWriteTarget('hrms_announcements');
  const payload = { ...data, active: true, createdAt: serverTimestamp() };
  const ref = await addDoc(collection(fs, 'hrms_announcements'), payload);
  await logAudit('ADD_ANNOUNCEMENT', null, 'hrms_announcements', ref.id, payload);
  return { id: ref.id, ...payload };
}

async function updateAnnouncement(id, patch) {
  assertSafeWriteTarget('hrms_announcements');
  await updateDoc(doc(fs, 'hrms_announcements', id), patch);
}

// ── Probation & Appraisal Due Notifications (daily, deduplicated) ────────
async function checkDueNotifications(employees) {
  const today = new Date();
  const todayKey = today.toISOString().slice(0, 10);
  const dedupKey = `hrms_due_notif_${todayKey}`;
  if (typeof window !== 'undefined' && window[dedupKey]) return;
  if (typeof window !== 'undefined') window[dedupKey] = true;

  const settings = await getSettings();
  const probationDays = Number(settings?.probationDays ?? settings?.lifecycleRules?.probationDays ?? 90);
  const appraisalMonths = settings?.appraisalIntervalMonths ?? 12;

  for (const emp of (employees || [])) {
    // Probation over: Probation -> Confirmed by itself (owner, 2026-12-04), the first HR load after the end date.
    const end = probationEndOf(emp, probationDays);
    if (emp.status === 'Probation' && end && end < todayKey) {
      try {
        await updateEmployee(emp.id || emp.employeeId, { status: 'Confirmed', confirmedOn: todayKey });
        await notify(HR_INBOX, { type: 'probation', title: `${emp.name} is now Confirmed`, body: `Probation ended on ${end.split('-').reverse().join('/')}.`, link: '/hrms/employees' });
      } catch (e) { console.warn('[HRMS] probation auto-confirm failed:', emp.employeeId, e?.message); }
      continue;
    }
    if (!['Active', 'Confirmed', 'Probation'].includes(emp.status)) continue;
    // Probation check
    if (emp.probationEndDate || emp.joiningDate) {
      // the date HR set on the profile wins; otherwise joining date + company probation days
      const probEnd = new Date(emp.probationEndDate || emp.joiningDate);
      if (!emp.probationEndDate) probEnd.setDate(probEnd.getDate() + probationDays);
      const daysUntil = Math.ceil((probEnd - today) / 86400000);
      if (daysUntil >= 0 && daysUntil <= 7) {
        await notify(HR_INBOX, {
          type: 'probation',
          title: `${emp.name}'s probation ends ${daysUntil === 0 ? 'today' : `in ${daysUntil} day(s)`}`,
          body: `Probation completion: ${emp.name} (${emp.designation || ''}). Convert to permanent?`,
          link: '/hrms/employees',
        });
      }
    }
    // Appraisal check
    const lastAppraisal = emp.lastAppraisalDate || emp.joiningDate;
    if (lastAppraisal) {
      const lastDate = new Date(lastAppraisal);
      const monthsSince = (today.getFullYear() - lastDate.getFullYear()) * 12 + (today.getMonth() - lastDate.getMonth());
      if (monthsSince >= appraisalMonths) {
        await notify(HR_INBOX, {
          type: 'appraisal',
          title: `${emp.name}'s appraisal is due`,
          body: `Last appraisal: ${monthsSince} months ago on ${lastDate.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}`,
          link: '/hrms/performance',
        });
      }
    }
  }
}

// ── Identical interface to HrmsMockAdapter.db ──────────────────────────────
export const db = {
  getEmployees,
  subscribeEmployees,
  addEmployee,
  updateEmployee,
  getPayrollRecords,
  getLeaverFinalDays,
  savePayslip,
  markPayslipMailed,
  notifyHr: (n) => notify(HR_INBOX, n),
  retryAimsSync,
  settlePayment,
  attendanceChangedSince,
  undoPayment,
  deletePayslip,
  withdrawLeaveRequest,
  requestAttendanceCorrection,
  requestPayslip,
  getPayslipRequests,
  resolvePayslipRequest,
  getPayslips,
  addPayrollRecord,
  updatePayrollRecord,
  getCandidates,
  addCandidate,
  updateCandidate,
  updateCandidateStage,
  updateCandidateRating,
  getScreeningSet,
  getCareersFileUrl,
  getApplicationDetails,
  deleteCandidate,
  uploadFormAsset,
  uploadPaymentProof,
  getPaymentProofUrl,
  deletePaymentProof,
  getJobPostings,
  subscribeJobPostings,
  addJobPosting,
  updateJobPosting,
  getAssets,
  getAimsMonthlyEnrollmentCount,
  addAsset,
  updateAsset,
  getSettings,
  saveSettings,
  getLiveAttendance,
  getLiveLeaves,
  subscribeToLiveLeaves,
  subscribeToLetters,
  subscribeToMyLetters,
  createLetter,
  addLeaveRequest,
  updateLeaveRequestStatus,
  getHelpdeskTickets,
  subscribeHelpdeskTickets,
  createHelpdeskTicket,
  updateHelpdeskTicket,
  getLiveShiftSettings,
  queueAimsExpense,
  // Priority 3:
  getOnboardingHires,
  subscribeToOnboardingHires,
  subscribeToNotifications,
  markNotificationRead,
  dismissNotification,
  syncPaidPayrollNet,
  addOnboardingHire,
  updateOnboardingHire,
  getOffboardingCases,
  subscribeToOffboardingCases,
  addOffboardingCase,
  updateOffboardingCase,
  getDocuments,
  uploadDocument,
  deleteDocument,
  getInterviews,
  addInterview,
  updateInterview,
  // Priority 5:
  getExpenses,
  subscribeToExpenses,
  addExpense,
  updateExpense,
  deleteExpense,
  uploadExpenseReceipt,
  getPerformanceGoals,
  subscribeToPerformanceGoals,
  addPerformanceGoal,
  updatePerformanceGoal,
  subscribeToPerformanceFeedback,
  addPerformanceFeedback,
  getPerformanceReviews,
  submitAppraisalReview,
  getSalaryAppraisals,
  submitSalaryAppraisal,
  subscribeToAnnouncements,
  addAnnouncement,
  updateAnnouncement,
  checkDueNotifications,
  getLeavePolicy,
  saveLeavePolicy,
  subscribeLeavePolicy,
  updateEmployeeCustomLeaves,
};

