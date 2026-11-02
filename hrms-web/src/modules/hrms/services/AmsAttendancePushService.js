import { dayRecordOf } from './attendanceRules';
// web/src/modules/hrms/services/AmsAttendancePushService.js
// Computes monthly attendance summaries from HRMS Firestore attendance records
// and writes them to the isolated 'hrms_ams_attendance_sync' collection.
//
// SAFETY INVARIANTS:
//   - ONLY writes to: hrms_ams_attendance_sync/{YYYY-MM}/{hrmsUid}
//   - NEVER writes to: users, attendance, config, or any AMS Firestore
//   - AMS reads from this collection via HrmsAttendanceAdapter.ts (cross-project read-only)

import {
  collection,
  doc,
  getDocs,
  setDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { firestore } from '../../../config/firebase.js';
import { getAimsStaffByEmail, getAimsHikvisionMap, isAimsConfigured } from './AimsAdapter.js';
import AttendanceService from '../../../services/AttendanceService.js';
import { localDateKey, recordMatchesEmployee } from './hrmsAccountUtils.js';

const SYNC_COLLECTION = 'hrms_ams_attendance_sync';

/**
 * Resolve AMS uid for a given HRMS employee profile.
 * Resolution order:
 *   1. hikvisionId → AMS hikvisionId map (Phase 2, if populated in AMS)
 *   2. email exact match (Phase 1, works today)
 *   3. name fuzzy match (fallback)
 * Returns { amsUid, matchMethod } or null if unresolvable.
 */
async function resolveAmsUid(employee, emailMap, hikMap) {
  // Phase 2: hikvisionId map
  const hikId = String(employee.hikvisionId || employee.enrollmentId || '').trim();
  if (hikId && hikMap[hikId]) {
    return { amsUid: hikMap[hikId].uid, matchMethod: 'hikvisionId' };
  }

  // Phase 1: email
  const email = (employee.email || '').toLowerCase().trim();
  if (email && emailMap[email]) {
    return { amsUid: emailMap[email].uid, matchMethod: 'email' };
  }

  // Fallback: name
  const name = (employee.name || '').toLowerCase().trim();
  if (name && emailMap[name]) {
    return { amsUid: emailMap[name].uid, matchMethod: 'name' };
  }

  return null;
}

/**
 * Compute attendance stats for one employee over a month.
 * Returns { presentDays, absentDays, lateDays, halfDays, totalHoursWorked, totalDays }
 */
export async function computeMonthStats(employee, year, month) {
  // Build date range: first day → last day of month
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0); // day 0 = last day of prev month

  const fmt = localDateKey; // YYYY-MM-DD, local (toISOString shifted the month's first day to the 30th/31st in IST)

  // getRecordsInRange returns { 'yyyy-MM-dd': [records of everyone that day] }. The old call passed the
  // employee as the first argument, so the range was invalid, the throw was swallowed below, and every
  // employee came out absent on every business day.
  // A failed read must NOT become an all-absent month: it throws, and pushMonthlyAttendanceToAms records
  // this employee under errors instead of writing zeros as if they were real.
  const byDay = await AttendanceService.getRecordsInRange(fmt(firstDay), fmt(lastDay));
  const records = Object.entries(byDay || {}).flatMap(([date, recs]) =>
    [dayRecordOf((Array.isArray(recs) ? recs : []).filter((r) => recordMatchesEmployee(employee, r)), date)].filter(Boolean).map((r) => ({ ...r, date })));

  let presentDays = 0;
  let absentDays = 0;
  let lateDays = 0;
  let halfDays = 0;
  let totalMinutes = 0;

  const businessDays = [];
  const cursor = new Date(firstDay);
  while (cursor <= lastDay) {
    const day = cursor.getDay();
    if (day !== 0) businessDays.push(fmt(new Date(cursor))); // exclude Sundays
    cursor.setDate(cursor.getDate() + 1);
  }

  const recordByDate = {};
  records.forEach(r => {
    const dateKey = (r.date || r.checkInTime || '').slice(0, 10);
    if (dateKey) recordByDate[dateKey] = r;
  });

  for (const date of businessDays) {
    const rec = recordByDate[date];
    if (!rec) {
      absentDays++;
      continue;
    }
    const mins = Number(rec.workMinutes || rec.totalMinutes || rec.hoursWorked * 60 || 0);
    totalMinutes += mins;
    const status = (rec.status || '').toLowerCase();
    if (status === 'half day' || status === 'halfday' || (mins > 0 && mins < 240)) {
      halfDays++;
    } else if (status === 'late' || status === 'present_late') {
      lateDays++;
      presentDays++;
    } else if (mins > 0 || status === 'present') {
      presentDays++;
    } else {
      absentDays++;
    }
  }

  const totalHoursWorked = Math.round((totalMinutes / 60) * 100) / 100;
  const totalDays = businessDays.length;
  const attendancePercent = totalDays > 0
    ? Math.round(((presentDays + halfDays * 0.5 + lateDays) / totalDays) * 10000) / 100
    : 0;

  return {
    presentDays,
    absentDays,
    lateDays,
    halfDays,
    totalHoursWorked,
    totalDays,
    attendancePercent,
    avgDailyHours: presentDays > 0
      ? Math.round((totalHoursWorked / presentDays) * 100) / 100
      : 0,
  };
}

/**
 * Push monthly attendance summaries for ALL active staff to hrms_ams_attendance_sync.
 *
 * @param {Array}  employees   - Array of HRMS employee profile objects (from hrmsAccountUtils)
 * @param {number} year        - e.g. 2026
 * @param {number} month       - 1-indexed (1=Jan ... 12=Dec)
 * @param {Function} onProgress - Optional callback(current, total, name) for UI progress
 * @returns {{ synced: number, skipped: number, errors: string[] }}
 */
export async function pushMonthlyAttendanceToAms(employees, year, month, onProgress = null) {
  const monthKey = year + '-' + String(month).padStart(2, '0');
  const result = { synced: 0, skipped: 0, errors: [] };

  // Fetch AMS lookup maps (read-only cross-project)
  let emailMap = {};
  let hikMap = {};
  if (isAimsConfigured) {
    [emailMap, hikMap] = await Promise.all([
      getAimsStaffByEmail().catch(() => ({})),
      getAimsHikvisionMap().catch(() => ({})),
    ]);
  }

  for (let i = 0; i < employees.length; i++) {
    const emp = employees[i];
    if (onProgress) onProgress(i + 1, employees.length, emp.name || emp.email);

    try {
      const resolved = await resolveAmsUid(emp, emailMap, hikMap);
      const stats = await computeMonthStats(emp, year, month);

      const docData = {
        // Identity
        hrmsUid: emp.id || emp.uid || '',
        hrmsEmail: (emp.email || '').toLowerCase().trim(),
        hrmsName: emp.name || '',
        hikvisionId: String(emp.hikvisionId || emp.enrollmentId || ''),
        amsUid: resolved?.amsUid || null,
        amsMatchMethod: resolved?.matchMethod || null,
        // Period
        month: monthKey,
        year,
        monthNumber: month,
        // Stats
        ...stats,
        // Meta
        source: 'hikvision_biometric',
        syncedAt: serverTimestamp(),
        syncVersion: 1,
      };

      // Write to hrms_ams_attendance_sync/{monthKey}/employees/{hrmsUid}
      const hrmsUid = emp.id || emp.uid;
      if (!hrmsUid) {
        result.skipped++;
        continue;
      }
      const docRef = doc(firestore, SYNC_COLLECTION, monthKey, 'employees', hrmsUid);
      await setDoc(docRef, docData, { merge: true });
      result.synced++;
    } catch (err) {
      const msg = (emp.name || emp.email || 'unknown') + ': ' + (err?.message || String(err));
      result.errors.push(msg);
      console.error('[AmsAttendancePush] Error syncing employee:', msg);
    }
  }

  // Write manifest doc for this month
  try {
    const manifestRef = doc(firestore, SYNC_COLLECTION, monthKey);
    await setDoc(manifestRef, {
      month: monthKey,
      totalEmployees: employees.length,
      synced: result.synced,
      skipped: result.skipped,
      errorCount: result.errors.length,
      lastSyncAt: serverTimestamp(),
    }, { merge: true });
  } catch (_) {}

  console.info('[AmsAttendancePush] ' + monthKey + ': synced=' + result.synced + ' skipped=' + result.skipped + ' errors=' + result.errors.length);
  return result;
}

