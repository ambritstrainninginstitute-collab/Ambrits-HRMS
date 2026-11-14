/**
 * AttendanceService (Web PWA)
 *
 * Manual check-in/out using the web interface.
 * Attendance is triggered manually or via biometric device.
 *
 * Firestore structure (matches mobile app):
 *   /attendance/{YYYY-MM-DD}/records/{autoId}
 *     employeeId    : string  (Firebase Auth UID)
 *     employeeName  : string
 *     userId        : string  (same as employeeId — web compat alias)
 *     checkInTime   : Timestamp
 *     checkOutTime  : Timestamp | null
 *     status        : 'present' | 'late'
 *     workStatus    : string
 *     date          : string (YYYY-MM-DD)
 */

import {
  doc,
  setDoc,
  addDoc,
  collection,
  collectionGroup,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  getDocsFromServer,
  getDocFromServer,
  or,
  getDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  arrayUnion,
  deleteField,
} from 'firebase/firestore';
import { format, eachDayOfInterval, subDays } from 'date-fns';
import { firestore } from '../config/firebase';
import { getPayDay, putPayDay, deletePayDay } from './payDayStore';
import { COLLECTIONS, ATTENDANCE_STATUS, WORK_STATUS } from '../config/constants';
import { getEmployeeIdentityTokens } from './employeeIdentityUtils';
import { isDynamicHoliday, getDynamicHolidayDetails } from '../modules/hrms/services/HrmsHolidayService';

const getTodayKey = () => format(new Date(), 'yyyy-MM-dd');

// Helper: get the /records subcollection for a given date
const recordsRef = (dateKey) =>
  collection(firestore, COLLECTIONS.ATTENDANCE, dateKey, 'records');

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtMins(mins) {
  if (!mins || mins <= 0) return '—';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

// Salary cycle for the attendance screens: (salaryDay + 1) of the previous month to salaryDay of refDate's month.
// Payroll's own window is calcPayrollCycleWindow (HrmsFirestoreAdapter).
function getSalaryCycle(salaryDay = 10, refDate = new Date()) {
  const cutoff = Number(salaryDay) || 10;
  const start = new Date(refDate.getFullYear(), refDate.getMonth() - 1, cutoff + 1, 0, 0, 0, 0);
  const end = new Date(refDate.getFullYear(), refDate.getMonth(), cutoff, 23, 59, 59, 999);
  return { start, end };
}

function computeWorkBreak(record) {
  const sessions      = record.sessions      ?? [];
  const statusHistory = record.statusHistory ?? [];
  const now           = new Date();
  // A missing checkout is only legitimately "still running" for TODAY's
  // session. For any earlier date it's a forgotten punch (the UI flags it
  // as "Missing Punch"), and treating it as still open credited whole days
  // of phantom worked time — and phantom overtime on top — until someone
  // corrected the punch. No record.date to compare against a caller that
  // never set one (e.g. a synthetic today-only record) keeps the old
  // behavior rather than guessing.
  const isOpenEndedToday = record.date ? record.date === getTodayKey() : true;

  let totalMins = 0;
  if (sessions.length > 0) {
    for (const s of sessions) {
      if (!s.checkInTime) continue;
      const inT  = new Date(s.checkInTime);
      const outT = s.checkOutTime
        ? new Date(s.checkOutTime)
        : (record.checkOutTime ? null : (isOpenEndedToday ? now : null));
      if (!outT) continue;
      const diff = Math.floor((outT - inT) / 60000);
      if (diff > 0) totalMins += diff;
    }
  } else if (record.checkInTimeMs || record.checkInTime) {
    const inMs  = record.checkInTimeMs || (record.checkInTime?.toDate ? record.checkInTime.toDate().getTime() : new Date(record.checkInTime).getTime());
    const outMs = record.checkOutTimeMs || (record.checkOutTime?.toDate ? record.checkOutTime.toDate().getTime() : record.checkOutTime ? new Date(record.checkOutTime).getTime() : null);
    const outT  = outMs ? outMs : (isOpenEndedToday ? now.getTime() : null);
    if (outT != null) {
      totalMins = Math.max(0, Math.floor((outT - inMs) / 60000));
    }
  }

  let breakMins = 0;
  if (statusHistory.length > 1) {
    const sorted = [...statusHistory].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    for (let i = 0; i < sorted.length; i++) {
      if (sorted[i].status === 'on_break') {
        const breakStart = new Date(sorted[i].timestamp);
        const breakEnd   = sorted[i + 1] ? new Date(sorted[i + 1].timestamp) : now;
        const diff = Math.floor((breakEnd - breakStart) / 60000);
        if (diff > 0) breakMins += diff;
      }
    }
  }

  breakMins = Math.max(0, Math.min(breakMins, totalMins));
  const workMins = Math.max(0, totalMins - breakMins);
  return { totalMins, breakMins, workMins };
}

function buildTimeline(item) {
  const events = [];
  const isLate = item.status === 'late';
  const hasOut = !!(item.checkOutTimeMs || item.checkOutTime);

  const { totalMins } = computeWorkBreak(item);
  const duration = totalMins > 0 ? fmtMins(totalMins) : null;

  const fmtTs = (ts) => {
    if (!ts) return null;
    const d = ts?.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const checkInTime  = item.checkInTimeMs  ? new Date(item.checkInTimeMs)  : (item.checkInTime?.toDate  ? item.checkInTime.toDate()  : item.checkInTime  ? new Date(item.checkInTime)  : null);
  const checkOutTime = item.checkOutTimeMs ? new Date(item.checkOutTimeMs) : (item.checkOutTime?.toDate ? item.checkOutTime.toDate() : item.checkOutTime ? new Date(item.checkOutTime) : null);

  if (item.sessions && item.sessions.length > 1) {
    item.sessions.forEach((s, idx) => {
      events.push({
        key:    `si_${idx}`,
        time:   s.checkInTime ? fmtTs(s.checkInTime) : null,
        label:  idx === 0 ? (isLate ? 'Checked In · Late' : 'Checked In') : `Re-checked In (Session ${idx + 1})`,
        color:  idx === 0 ? (isLate ? '#D97706' : '#059669') : '#2563EB',
        filled: true,
      });
      if (s.checkOutTime) {
        events.push({
          key:    `so_${idx}`,
          time:   fmtTs(s.checkOutTime),
          label:  idx < item.sessions.length - 1 ? `Checked Out (Session ${idx + 1})` : (duration ? `Checked Out · ${duration}` : 'Checked Out'),
          color:  '#2563EB',
          filled: true,
        });
      } else {
        events.push({ key: `sa_${idx}`, time: null, label: 'Still Working', color: '#94A3B8', filled: false });
      }
    });
  } else {
    if (checkInTime) {
      events.push({
        key:    'checkin',
        time:   fmtTs(checkInTime),
        label:  isLate ? 'Checked In · Late' : 'Checked In',
        color:  isLate ? '#D97706' : '#059669',
        filled: true,
      });
    }

    if (item.statusHistory && Array.isArray(item.statusHistory) && item.statusHistory.length > 0) {
      const sorted = [...item.statusHistory].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      let firstWorkingSkipped = false;
      sorted.forEach((h) => {
        if (h.status === 'offline') return;
        if (h.status === 'working' && !firstWorkingSkipped) { firstWorkingSkipped = true; return; }
        events.push({
          key:    `sh_${h.timestamp}`,
          time:   fmtTs(new Date(h.timestamp)),
          label:  h.status === 'working' ? 'Resumed Working' : workStatusLabel(h.status),
          color:  workStatusColor(h.status),
          filled: h.status === 'working',
        });
      });
    } else if (!hasOut && item.workStatus && item.workStatus !== 'working' && item.workStatus !== 'offline') {
      events.push({
        key:    'wstatus',
        time:   null,
        label:  workStatusLabel(item.workStatus),
        color:  workStatusColor(item.workStatus),
        filled: false,
      });
    }

    if (hasOut) {
      events.push({
        key:    'checkout',
        time:   fmtTs(checkOutTime),
        label:  duration ? `Checked Out · ${duration}` : 'Checked Out',
        color:  '#2563EB',
        filled: true,
      });
    } else if (checkInTime) {
      const wStatus    = item.workStatus ?? 'working';
      const alreadyShown = events.some((e) => e.key === 'wstatus');
      events.push({
        key:    'stillin',
        time:   null,
        label:  wStatus === 'overtime' ? 'Overtime (Still In)' : (alreadyShown ? 'Still In' : 'Still Working'),
        color:  wStatus === 'overtime' ? '#7C3AED' : '#94A3B8',
        filled: false,
      });
    }
  }

  return events;
}

function workStatusColor(status) {
  const map = {
    working:      '#059669',
    on_break:     '#D97706',
    overtime:     '#7C3AED',
    client_visit: '#DC2626',
    on_leave:     '#2563EB',
    offline:      '#64748B',
  };
  return map[status] ?? '#64748B';
}

function workStatusLabel(status) {
  const map = {
    working:      'Working',
    on_break:     'On Break',
    overtime:     'Overtime',
    client_visit: 'Client Visit',
    on_leave:     'On Leave',
    offline:      'Offline',
  };
  return map[status] ?? 'Active';
}

// Export helpers for use in screens
export { fmtMins, computeWorkBreak, buildTimeline, workStatusColor, workStatusLabel, getTodayKey, getSalaryCycle };

const FRESH_PAY_READ_MS = 5 * 60 * 1000;
const CLOSED_COPY_MS = 7 * 24 * 60 * 60 * 1000; // backstop only: the stamp is what catches a correction, this catches a lost trigger

// Timestamps as ISO text at any depth, so a record reads the same fresh from the server and from a stored copy.
const plainValue = (v) => {
  if (v === null || typeof v !== 'object') return v;
  if (typeof v.toDate === 'function') return v.toDate().toISOString();
  if (Array.isArray(v)) return v.map(plainValue);
  if (typeof v.toJSON === 'function') return v.toJSON();
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plainValue(x)]));
};
const plainRecord = (id, data, dk) => ({ ...plainValue(data), id, date: dk });

class AttendanceService {
  _dateRecordsCache = new Map();
  _historyCache = new Map();
  _todayRecordsCache = {};
  _freshReads = new Map(); // dateKey -> { records, at }: the pay read, see getRecordsForPay
  _payReadsInFlight = new Map();

  getCachedRecords(dateKey) {
    if (!dateKey) return null;
    if (this._todayRecordsCache && this._todayRecordsCache[dateKey]) {
      return this._todayRecordsCache[dateKey];
    }
    if (this._dateRecordsCache.has(dateKey)) {
      return this._dateRecordsCache.get(dateKey).records;
    }
    try {
      const stored = localStorage.getItem(`ambrits_att_${dateKey}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        this._dateRecordsCache.set(dateKey, { records: parsed, fetchedAt: Date.now() });
        return parsed;
      }
    } catch (_) {}
    return null;
  }

  getCachedRecordsInRange(startDateKey, endDateKey) {
    const todayKey = getTodayKey();
    const effectiveStart = startDateKey < '2026-07-27' ? '2026-07-27' : startDateKey;
    const days = eachDayOfInterval({
      start: new Date(effectiveStart + 'T00:00:00'),
      end:   new Date(endDateKey   + 'T00:00:00'),
    });
    const map = {};
    let hasAny = false;
    for (const d of days) {
      const dk = format(d, 'yyyy-MM-dd');
      if (dk > todayKey) {
        map[dk] = [];
      } else {
        const ageMs = new Date(todayKey).getTime() - new Date(dk).getTime();
        const isRecent = ageMs <= 7 * 86400000;
        const recs = isRecent ? null : this.getCachedRecords(dk);
        if (recs) {
          map[dk] = recs;
          hasAny = true;
        }
      }
    }
    return hasAny ? map : null;
  }

  /**
   * Check-in for today. Writes to /attendance/{date}/records to match mobile.
   */
  async checkIn(userId, userName, officeHours = { startHour: 9, startMinute: 0, gracePeriod: 15 }, customFields = {}) {
    const todayKey = getTodayKey();
    const now      = new Date();
    const nowISO   = now.toISOString();

    const existing = await this.getTodayRecord(userId);
    if (existing) throw new Error('Already checked in today.');

    const cutoff = new Date();
    cutoff.setHours(officeHours.startHour, officeHours.startMinute + (officeHours.gracePeriod || 15), 0, 0);
    const status = now > cutoff ? ATTENDANCE_STATUS.LATE : ATTENDANCE_STATUS.PRESENT;

    let canonicalEmployeeId = userId;
    try {
      const uSnap = await getDoc(doc(firestore, 'users', userId));
      if (uSnap.exists() && uSnap.data().employeeId) {
        canonicalEmployeeId = uSnap.data().employeeId;
      }
    } catch (e) {}

    const record = {
      userId,
      employeeId:    canonicalEmployeeId,
      employeeName:  userName,
      userName,
      date:           todayKey,
      checkInTime:    nowISO,
      checkInTimeMs:  now.getTime(),
      status,
      workStatus:     customFields.workStatus || WORK_STATUS.WORKING,
      checkOutTime:   null,
      checkOutTimeMs: null,
      totalHours:     null,
      platform:       'web',
      sessions:       [{ checkInTime: nowISO, checkOutTime: null }],
      statusHistory:  [{ status: customFields.workStatus || 'working', timestamp: nowISO }],
      ...customFields
    };

    // Use canonical employeeId or userId doc key deterministically to prevent duplicates
    const targetDocId = canonicalEmployeeId || userId;
    const docRef = doc(firestore, 'attendance', todayKey, 'records', targetDocId);
    await setDoc(docRef, record);

    // Update user profile status
    try {
      await updateDoc(doc(firestore, COLLECTIONS.USERS, userId), {
        currentStatus: customFields.workStatus || WORK_STATUS.WORKING,
        statusUpdatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn('[AttendanceService] Failed to update user status profile:', err);
    }

    return docRef.id;
  }

  async wfhCheckIn(userId, userName, userProfile = null) {
    return this.checkIn(userId, userName, await this._officeHoursFor(userProfile), {
      isWFH: true,
      workStatus: 'working',
    });
  }

  // Browser check-in while HR has Emergency Web Mode on (biometric machine down). Marked so HR can tell these punches
  // apart from machine punches in the Source column.
  async webPunchCheckIn(userId, userName, userProfile = null) {
    return this.checkIn(userId, userName, await this._officeHoursFor(userProfile), {
      emergencyWebPunch: true,
      source: 'Emergency Web Punch',
      workStatus: 'working',
    });
  }

  async _officeHoursFor(userProfile) {
    let officeHours = { startHour: 9, startMinute: 0, gracePeriod: 15 };
    if (userProfile && userProfile.workSchedule && userProfile.workSchedule.useCustomSchedule) {
      officeHours = {
        startHour: userProfile.workSchedule.startHour !== undefined ? userProfile.workSchedule.startHour : 9,
        startMinute: userProfile.workSchedule.startMinute !== undefined ? userProfile.workSchedule.startMinute : 0,
        gracePeriod: userProfile.workSchedule.lateGraceMinutes !== undefined ? userProfile.workSchedule.lateGraceMinutes : 15,
      };
    } else {
      try {
        const settings = await this.getOfficeSettings();
        officeHours = {
          startHour: settings.startHour !== undefined ? settings.startHour : 9,
          startMinute: settings.startMinute !== undefined ? settings.startMinute : 0,
          gracePeriod: settings.lateGraceMinutes !== undefined ? settings.lateGraceMinutes : 15,
        };
      } catch (e) {
        console.warn('Failed to load office settings for check-in:', e);
      }
    }
    return officeHours;
  }


  /**
   * Check-out for today.
   */
  async checkOut(userIdOrRecord) {
    let record = (userIdOrRecord && typeof userIdOrRecord === 'object' && userIdOrRecord.id)
      ? userIdOrRecord
      : await this.getTodayRecord(userIdOrRecord);
    if (!record)             throw new Error('No check-in found for today.');
    if (record.checkOutTime || record.checkOutTimeMs) throw new Error('Already checked out today.');

    const now      = new Date();
    const inMs     = record.checkInTimeMs || (record.checkInTime?.toDate ? record.checkInTime.toDate().getTime() : (record.checkInTime ? new Date(record.checkInTime).getTime() : now.getTime()));
    const diffMs   = Math.max(0, now.getTime() - inMs);
    const totalHrs = parseFloat((diffMs / (1000 * 60 * 60)).toFixed(2));

    const dateKey = record.date || getTodayKey();
    await updateDoc(doc(firestore, COLLECTIONS.ATTENDANCE, dateKey, 'records', record.id), {
      checkOutTime:   serverTimestamp(),
      checkOutTimeMs: now.getTime(),
      totalHours:     totalHrs,
      workStatus:     WORK_STATUS.OFFLINE,
    });

    return { ...record, checkOutTimeMs: now.getTime(), totalHours: totalHrs };
  }

  /**
   * Update work status.
   */
  async updateWorkStatus(attendanceId, workStatus, dateKey = null) {
    const date = dateKey || getTodayKey();
    await updateDoc(doc(firestore, COLLECTIONS.ATTENDANCE, date, 'records', attendanceId), { workStatus });
  }

  /**
   * Get today's attendance record for a user.
   * Checks /attendance/{date}/records (mobile structure) first,
   * then falls back to flat /attendance collection (legacy web records).
   */
  async getTodayRecord(userId) {
    const todayKey = getTodayKey();
    // Try nested subcollection first (mobile-compatible)
    const q1 = query(
      recordsRef(todayKey),
      where('employeeId', '==', userId),
      limit(1),
    );
    const snap1 = await getDocs(q1);
    if (!snap1.empty) return { id: snap1.docs[0].id, ...snap1.docs[0].data() };

    // Fallback: also check userId field
    const q2 = query(
      recordsRef(todayKey),
      where('userId', '==', userId),
      limit(1),
    );
    const snap2 = await getDocs(q2);
    if (!snap2.empty) return { id: snap2.docs[0].id, ...snap2.docs[0].data() };

    return null;
  }

  /**
   * Subscribe to today's attendance record (real-time).
   */
  subscribeToTodayRecord(userOrId, callback) {
    const todayKey = getTodayKey();
    const isObj = typeof userOrId === 'object' && userOrId !== null;
    const uid = isObj ? (userOrId?.id || userOrId?.uid) : userOrId;
    const empId = isObj ? userOrId?.employeeId : null;
    const hikId = isObj ? String(userOrId?.hikvisionId || '') : null;
    const enrollmentId = isObj ? String(userOrId?.enrollmentId || '') : null;
    const name = isObj ? userOrId?.name?.toLowerCase()?.trim() : null;

    const searchSet = new Set([uid, empId, hikId, enrollmentId].filter(Boolean));
    const isMine = (data) => (
      (data.userId && searchSet.has(data.userId)) ||
      (data.employeeId && searchSet.has(data.employeeId)) ||
      (data.hikvisionId && searchSet.has(String(data.hikvisionId))) ||
      searchSet.has(data.id) ||
      (name && data.employeeName?.toLowerCase()?.trim() === name)
    );

    // 1. Instant Cache Return (0ms latency!)
    if (this._todayRecordsCache && this._todayRecordsCache[todayKey]) {
      const cachedMatch = this._todayRecordsCache[todayKey].find(isMine);
      if (cachedMatch) {
        callback(cachedMatch);
      }
    }

    return onSnapshot(
      recordsRef(todayKey),
      (snap) => {
        if (!snap || snap.empty) {
          callback(null);
          return;
        }
        const records = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        if (!this._todayRecordsCache) this._todayRecordsCache = {};
        this._todayRecordsCache[todayKey] = records;

        const docMatch = records.find(isMine);

        if (docMatch) {
          callback(docMatch);
        } else {
          callback(null);
        }
      },
      (err) => {
        console.warn('[AttendanceService] subscribeToTodayRecord error:', err?.message);
        callback(null);
      }
    );
  }

  // Alias
  subscribeTodayRecord(userOrId, callback) {
    return this.subscribeToTodayRecord(userOrId, callback);
  }

  /**
   * Get attendance history for a user (last N records).
   */
  async getHistory(userId, limitCount = 30) {
    try {
      const q = query(
        collectionGroup(firestore, 'records'),
        where('employeeId', '==', userId),
        limit(limitCount)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      }
    } catch (e) {
      console.warn('[AttendanceService] getHistory collectionGroup error:', e.message);
    }
    // Fallback: try userId field
    try {
      const q2 = query(
        collectionGroup(firestore, 'records'),
        where('userId', '==', userId),
        limit(limitCount)
      );
      const snap2 = await getDocs(q2);
      return snap2.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (e) {
      console.warn('[AttendanceService] getHistory fallback error:', e.message);
      return [];
    }
  }

  /**
   * Admin & Employee: get history for a specific employee using collectionGroup
   * (matches mobile app pattern — searches across all date subcollections).
   * Supports target as profile object or ID string (checks id, employeeId, hikvisionId, userId).
   */
  async getEmployeeHistory(target, limitCount = 90) {
    const recordsMap = new Map();
    const tokenInfo = getEmployeeIdentityTokens(target);
    const { idSet, nameTokens, matchesRecord } = tokenInfo;

    const ids = new Set(idSet);
    if (typeof target === 'string') {
      ids.add(target);
      try {
        const uSnap = await getDoc(doc(firestore, 'users', target));
        if (uSnap.exists()) {
          const u = uSnap.data();
          const extraTokens = getEmployeeIdentityTokens(u);
          extraTokens.idSet.forEach(k => ids.add(k));
        }
      } catch (_) {}
    } else if (target && typeof target === 'object') {
      if (target.id) ids.add(target.id);
      if (target.employeeId) ids.add(target.employeeId);
      if (target.rawEmployeeId) ids.add(target.rawEmployeeId);
      if (target.hikvisionId) ids.add(String(target.hikvisionId));
      if (target.email) {
        ids.add(target.email);
        ids.add(target.email.toLowerCase());
      }
    }

    const toDateKey = (rawDate, fallback) => {
      if (!rawDate) return fallback || '';
      if (typeof rawDate === 'string') return rawDate.slice(0, 10);
      if (rawDate.toDate) return format(rawDate.toDate(), 'yyyy-MM-dd');
      return fallback || '';
    };

    const fetchPromises = [];
    for (const idVal of ids) {
      if (!idVal) continue;
      // Query 1: employeeId field
      fetchPromises.push(
        getDocs(query(collectionGroup(firestore, 'records'), where('employeeId', '==', idVal), limit(limitCount)))
          .then(snap => {
            snap.docs.forEach(d => {
              const data = d.data();
              const dk = toDateKey(data.date, '');
              if (dk && (matchesRecord({ id: d.id, ...data }) || ids.has(data.employeeId))) {
                recordsMap.set(dk, { id: d.id, ...data, date: dk });
              }
            });
          })
          .catch(() => {})
      );

      // Query 2: userId field (fallback)
      fetchPromises.push(
        getDocs(query(collectionGroup(firestore, 'records'), where('userId', '==', idVal), limit(limitCount)))
          .then(snap => snap.docs.forEach(d => {
            const data = d.data();
            const dk = toDateKey(data.date, '');
            if (dk && (matchesRecord({ id: d.id, ...data }) || ids.has(data.userId))) {
              recordsMap.set(dk, { id: d.id, ...data, date: dk });
            }
          }))
          .catch(() => {})
      );
    }

    // Query 3: hikvisionId field (both numeric and string)
    const hikVal = target?.hikvisionId || (typeof target === 'object' && target?.hikvisionId);
    if (hikVal) {
      const candidates = [String(hikVal)];
      if (!isNaN(Number(hikVal))) candidates.push(Number(hikVal));
      candidates.forEach(hId => {
        fetchPromises.push(
          getDocs(query(collectionGroup(firestore, 'records'), where('hikvisionId', '==', hId), limit(limitCount)))
            .then(snap => snap.docs.forEach(d => {
              const data = d.data();
              const dk = toDateKey(data.date, '');
              if (dk && matchesRecord({ id: d.id, ...data })) {
                recordsMap.set(dk, { id: d.id, ...data, date: dk });
              }
            }))
            .catch(() => {})
        );
      });
    }

    await Promise.all(fetchPromises);

    // Fallback: Use multi-tier cached date range lookup (instant memory + localStorage cache)
    // Ensures Safa and all employees get their full real punch records even if collectionGroup index is absent
    if (recordsMap.size === 0) {
      try {
        const today = new Date();
        const endKey = format(today, 'yyyy-MM-dd');
        const startKey = format(subDays(today, 120), 'yyyy-MM-dd');
        const rangeMap = await this.getRecordsInRange(startKey, endKey);

        Object.entries(rangeMap).forEach(([dk, dailyRecs]) => {
          if (Array.isArray(dailyRecs)) {
            const matchedRec = dailyRecs.find(r => matchesRecord(r));
            if (matchedRec) {
              const cleanedDate = toDateKey(matchedRec.date, dk);
              recordsMap.set(cleanedDate, { id: matchedRec.id, ...matchedRec, date: cleanedDate });
            }
          }
        });
      } catch (e) {
        console.warn('[AttendanceService] date range fallback error:', e.message);
      }
    }

    // Guarantee 100% strict single-entry per date using plain JS object
    const finalMap = {};
    for (const r of recordsMap.values()) {
      const dKey = String(r.date || '').trim().slice(0, 10);
      if (dKey && dKey.length === 10) {
        finalMap[dKey] = r;
      }
    }

    // Fill missing days from July 27, 2026 (or employee's enrollment date if later) to today
    // Use employee's workSchedule to determine off-days (custom weekly holidays)
    const baseCutoff = new Date('2026-07-27T00:00:00');
    const empCreatedAt = target.createdAt?.toDate ? target.createdAt.toDate()
      : target.createdAt ? new Date(target.createdAt)
      : target.joinDate ? new Date(target.joinDate)
      : target.enrolledAt ? new Date(target.enrolledAt)
      : baseCutoff;
    let startDate = isNaN(empCreatedAt.getTime()) ? baseCutoff : empCreatedAt;
    const sortedRecordKeys = Array.from(recordsMap.keys()).sort();
    if (sortedRecordKeys.length > 0) {
      const earliestRec = new Date(`${sortedRecordKeys[0]}T00:00:00`);
      if (!isNaN(earliestRec.getTime()) && earliestRec < startDate) {
        startDate = earliestRec;
      }
    }
    if (startDate < baseCutoff) {
      startDate = baseCutoff;
    }

    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const isEmployeeOffDay = (d) => {
      const ws = target?.workSchedule;
      const dayName = dayNames[d.getDay()];
      if (ws?.useCustomSchedule && ws?.weeklySchedule?.[dayName]) {
        return ws.weeklySchedule[dayName].isOff === true;
      }
      // Default: Sunday off
      return d.getDay() === 0;
    };

    const endDate = new Date();
    if (startDate <= endDate) {
      const days = eachDayOfInterval({ start: startDate, end: endDate });
      days.forEach(d => {
        const dk = format(d, 'yyyy-MM-dd');
        if (!finalMap[dk]) {
          const hol = getDynamicHolidayDetails(d);
          if (hol || isDynamicHoliday(d)) {
            finalMap[dk] = {
              id: `holiday_${dk}_${target.employeeId || target.id || 'emp'}`,
              date: dk,
              dateKey: dk,
              status: 'holiday',
              workStatus: 'offline',
              checkInTime: null,
              checkOutTime: null,
              employeeId: target.employeeId || target.id,
              employeeName: target.name || 'Employee',
              holidayName: hol?.name || 'Holiday',
              isHoliday: true,
              isCustomHoliday: true
            };
          } else if (isEmployeeOffDay(d)) {
            finalMap[dk] = {
              id: `holiday_${dk}_${target.employeeId || target.id || 'emp'}`,
              date: dk,
              dateKey: dk,
              status: d.getDay() === 0 ? 'sunday' : 'holiday',
              workStatus: 'offline',
              checkInTime: null,
              checkOutTime: null,
              employeeId: target.employeeId || target.id,
              employeeName: target.name || 'Employee',
              isSundayHoliday: d.getDay() === 0,
              isCustomHoliday: d.getDay() !== 0
            };
          } else {
            finalMap[dk] = {
              id: `absent_${dk}_${target.employeeId || target.id || 'emp'}`,
              date: dk,
              dateKey: dk,
              status: 'absent',
              workStatus: 'offline',
              checkInTime: null,
              checkOutTime: null,
              employeeId: target.employeeId || target.id,
              employeeName: target.name || 'Employee',
              isSyntheticAbsent: true
            };
          }
        }
      });
    }


    let list = Object.values(finalMap);
    console.log('[DEBUG HISTORY DEDUPED LENGTH]:', list.length);

    // Sort in JS memory (newest first) — handles mixed types safely
    const toMs = (r) => {
      if (r.checkInTimeMs && typeof r.checkInTimeMs === 'number') return r.checkInTimeMs;
      const cit = r.checkInTime;
      if (!cit) return r.date ? new Date(r.date + 'T00:00:00Z').getTime() : 0;
      if (typeof cit === 'number') return cit;
      if (cit?.toMillis) return cit.toMillis();
      if (cit?.toDate) return cit.toDate().getTime();
      if (cit?.seconds) return cit.seconds * 1000;
      const parsed = new Date(cit).getTime();
      return isNaN(parsed) ? 0 : parsed;
    };
    list.sort((a, b) => toMs(b) - toMs(a));

    return list;
  }


  /**
   * Admin action: Convert Absent to Approved Leave (cannot convert to Present).
   */
  async convertAbsentToLeave(dateKey, employeeId, reason = '') {
    try {
      const fn = httpsCallable(functions, 'convertAbsentToLeave');
      const res = await fn({ dateKey, employeeId, reason });
      this.invalidateDate(dateKey);
      return res.data;
    } catch (cloudErr) {
      console.warn('[AttendanceService] Cloud function fallback, updating Firestore directly:', cloudErr);
      const recRef = doc(firestore, 'attendance', dateKey, 'records', employeeId);
      await setDoc(recRef, {
        date: dateKey,
        dateKey: dateKey,
        employeeId: employeeId,
        status: 'leave',
        workStatus: 'on_leave',
        approvedByAdmin: true,
        adminReason: reason || 'Absent converted to Approved Leave by Admin',
        convertedAt: new Date().toISOString()
      }, { merge: true });
      this.invalidateDate(dateKey);
      return { success: true, message: 'Absent converted to Approved Leave.' };
    }
  }

  /**

   * Admin: subscribe to today's attendance for all employees.
   * Uses the nested /attendance/{date}/records path (mobile-compatible).
   */
  subscribeToTodayAll(callback) {
    this.autoCloseStaleRecords().catch(() => {});
    const todayKey = getTodayKey();
    return onSnapshot(recordsRef(todayKey), (snap) => {
      const records = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.checkInTimeMs ?? 0) - (b.checkInTimeMs ?? 0));
      callback(records);
    });
  }

  /**
   * Admin: subscribe to attendance for a specific date.
   */
  subscribeToDate(dateKey, callback, onError) {
    const cached = this.getCachedRecords(dateKey);
    if (cached && cached.length > 0) {
      callback(cached);
    }

    return onSnapshot(
      recordsRef(dateKey),
      (snap) => {
        const records = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        this._dateRecordsCache.set(dateKey, { records, fetchedAt: Date.now() });
        this._todayRecordsCache[dateKey] = records;
        try { localStorage.setItem(`ambrits_att_${dateKey}`, JSON.stringify(records)); } catch (_) {}
        callback(records);
      },
      (err) => {
        if (onError) onError(err);
        else callback(cached || []);
      }
    );
  }

  /**
   * Admin: get all attendance for a specific date.
   */
  async getDateRecords(dateKey) {
    const cached = this.getCachedRecords(dateKey);
    if (cached) return cached;
    const snap = await getDocs(recordsRef(dateKey));
    const records = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    this._dateRecordsCache.set(dateKey, { records, fetchedAt: Date.now() });
    try { localStorage.setItem(`ambrits_att_${dateKey}`, JSON.stringify(records)); } catch (_) {}
    return records;
  }

  /**
   * Admin: get all attendance across a date range.
   * Utilizes 0ms multi-tier memory + storage cache for past dates.
   */
  async getRecordsInRange(startDateKey, endDateKey) {
    const todayKey = getTodayKey();
    const effectiveStart = startDateKey < '2026-07-27' ? '2026-07-27' : startDateKey;
    const days = eachDayOfInterval({
      start: new Date(effectiveStart + 'T00:00:00'),
      end:   new Date(endDateKey   + 'T00:00:00'),
    });

    const map = {};
    const missingDays = [];

    for (const d of days) {
      const dk = format(d, 'yyyy-MM-dd');
      if (dk > todayKey) {
        map[dk] = [];
      } else if (dk < todayKey) {
        // Don't trust cache for the last 7 days — biometric corrections and
        // late Hikvision punches can change recent data after the first fetch.
        const ageMs = new Date(todayKey).getTime() - new Date(dk).getTime();
        const isRecent = ageMs <= 7 * 86400000;
        const entry = isRecent ? null : this._dateRecordsCache.get(dk);
        const cached = isRecent ? null : this.getCachedRecords(dk);
        if (cached && cached.length > 0) {
          map[dk] = cached;
        } else if (entry && entry.records.length === 0 && Date.now() - entry.fetchedAt < 15 * 60 * 1000) {
          // Known-empty day (Sunday, holiday, before go-live), fetched this session. Re-querying
          // these is what made a 90-day range slow every time; the short TTL still lets a
          // backfilled record show up.
        } else {
          missingDays.push(dk);
        }
      } else {
        // Today
        if (this._todayRecordsCache[dk]) {
          map[dk] = this._todayRecordsCache[dk];
        } else {
          missingDays.push(dk);
        }
      }
    }

    if (missingDays.length > 0) {
      await Promise.all(missingDays.map(async (dk) => {
        try {
          const snap = await getDocs(recordsRef(dk));
          const recs = snap.docs.map((doc) => ({ id: doc.id, ...doc.data(), date: dk }));
          this._dateRecordsCache.set(dk, { records: recs, fetchedAt: Date.now() });
          if (dk < todayKey) {
            try { localStorage.setItem(`ambrits_att_${dk}`, JSON.stringify(recs)); } catch (_) {}
          }
          if (recs.length > 0) map[dk] = recs;
        } catch (_) {}
      }));
    }

    return map;
  }

  /**
   * Attendance that decides pay. A failed read rejects instead of looking like an empty, absent day. A day is re-read at most
   * every 5 minutes in a session, so HR editing the sheet does not re-read the month on each keystroke; invalidateDate makes a
   * correction here show at once. Across page opens a closed day (before yesterday) comes from a stored copy, but only while its
   * stamp in config/attendanceChanges, read from the server each time, still matches: functions-alerts moves the stamp on any
   * write to a past day, from any device. No stamps doc or no copy: the server. Paying re-reads regardless, see readOwnRecordsFresh.
   */
  async getRecordsForPay(startDateKey, endDateKey) {
    const todayKey = getTodayKey();
    const effectiveStart = startDateKey < '2026-07-27' ? '2026-07-27' : startDateKey;
    const days = eachDayOfInterval({ start: new Date(`${effectiveStart}T00:00:00`), end: new Date(`${endDateKey}T00:00:00`) });
    const firstOpenDay = format(subDays(new Date(`${todayKey}T00:00:00`), 1), 'yyyy-MM-dd');
    let stamps = null;
    const stampsOnce = () => (stamps ||= getDocFromServer(doc(firestore, 'config', 'attendanceChanges'))
      .then((s) => (s.exists() && s.data().live ? s.data() : null))
      .catch(() => null));
    const map = {};
    await Promise.all(days.map(async (d) => {
      const dk = format(d, 'yyyy-MM-dd');
      if (dk > todayKey) { map[dk] = []; return; }
      const known = this._freshReads.get(dk);
      if (known && Date.now() - known.at < FRESH_PAY_READ_MS) { map[dk] = known.records; return; }
      if (!this._payReadsInFlight.has(dk)) {
        const read = this._readPayDay(dk, dk < firstOpenDay ? stampsOnce : null, todayKey, () => this._payReadsInFlight.get(dk) === read)
          .finally(() => { if (this._payReadsInFlight.get(dk) === read) this._payReadsInFlight.delete(dk); });
        this._payReadsInFlight.set(dk, read);
      }
      map[dk] = await this._payReadsInFlight.get(dk);
    }));
    return map;
  }

  async _readPayDay(dk, stampsOnce, todayKey, stillWanted) {
    // The stamp is read before the records: a correction landing in between leaves an old stamp on new data, which only costs a re-read.
    const stamps = stampsOnce ? await stampsOnce() : null;
    const stamp = stamps ? (stamps[dk] || '') : null;
    if (stamps) {
      const copy = await getPayDay(dk);
      if (copy && copy.stamp === stamp && Date.now() - copy.at < CLOSED_COPY_MS) {
        if (stillWanted()) this._freshReads.set(dk, { records: copy.records, at: Date.now() });
        return copy.records;
      }
    }
    const snap = await getDocsFromServer(recordsRef(dk));
    const records = snap.docs.map((r) => plainRecord(r.id, r.data(), dk));
    if (!stillWanted()) return records; // the day was corrected while this read was out (invalidateDate), so it may be older than that: no cache gets it
    this._freshReads.set(dk, { records, at: Date.now() });
    this._dateRecordsCache.set(dk, { records, fetchedAt: Date.now() });
    if (stamps) putPayDay(dk, { records, stamp, at: Date.now() });
    if (dk < todayKey) { try { localStorage.setItem(`ambrits_att_${dk}`, JSON.stringify(records)); } catch (_) { /* cache only */ } }
    return records;
  }

  /**
   * One person's records straight from the server, nothing cached, for the moment of payment. A failed read rejects.
   * One query a day, so about 31 reads a payment.
   */
  async readOwnRecordsFresh(startDateKey, endDateKey, ids, name, hikvisionId) {
    const todayKey = getTodayKey();
    const effectiveStart = startDateKey < '2026-07-27' ? '2026-07-27' : startDateKey;
    const end = endDateKey > todayKey ? todayKey : endDateKey;
    if (effectiveStart > end) return {};
    const days = eachDayOfInterval({ start: new Date(`${effectiveStart}T00:00:00`), end: new Date(`${end}T00:00:00`) });
    const clauses = [where('employeeId', 'in', ids), where('userId', 'in', ids)];
    if (name) clauses.push(where('employeeName', '==', name));
    // ponytail: a legacy record carrying only an email is not seen here until its day's stamp moves; current writers all store these ids.
    if (hikvisionId != null && hikvisionId !== '') clauses.push(where('hikvisionId', 'in', [String(hikvisionId), Number(hikvisionId)].filter((h) => h === h)));
    const map = {};
    await Promise.all(days.map(async (d) => {
      const dk = format(d, 'yyyy-MM-dd');
      const snap = await getDocsFromServer(query(recordsRef(dk), or(...clauses)));
      map[dk] = snap.docs.map((r) => plainRecord(r.id, r.data(), dk));
    }));
    return map;
  }

  /** One whole day straight from the server, nothing cached. */
  async readDayFresh(dk) {
    const snap = await getDocsFromServer(recordsRef(dk));
    return snap.docs.map((r) => plainRecord(r.id, r.data(), dk));
  }

  /** HR changed this day: drop every cached copy so payroll, the calendar and the register all read it again. */
  invalidateDate(dateKey) {
    this._payReadsInFlight.delete(dateKey);
    this._freshReads.delete(dateKey);
    this._dateRecordsCache.delete(dateKey);
    deletePayDay(dateKey);
    delete this._todayRecordsCache[dateKey];
    try { localStorage.removeItem(`ambrits_att_${dateKey}`); } catch (_) { /* cache only */ }
  }

  /**
   * Auto-closes any open attendance record from past days at 11:59 PM (23:59:59)
   * and flags it so admin can inspect camera footage and correct the exact departure time.
   */
  async autoCloseStaleRecords() {
    try {
      const todayKey = getTodayKey();
      const q = query(
        collectionGroup(firestore, 'records'),
        where('workStatus', '!=', 'offline')
      );
      const snap = await getDocs(q);
      const updates = [];

      for (const d of snap.docs) {
        const rec = d.data();
        const recDate = rec.date || d.ref.parent?.parent?.id;
        const hasOut = !!(rec.checkOutTime || rec.checkOutTimeMs);
        const hasIn = !!(rec.checkInTime || rec.checkInTimeMs); // a leave day has no check-in, so nobody forgot to check out

        if (hasIn && !hasOut && recDate && recDate < todayKey) {
          const autoOutDate = new Date(recDate + 'T23:59:59');
          const updateObj = {
            checkOutTime: autoOutDate,
            checkOutTimeMs: autoOutDate.getTime(),
            isAutoCheckedOut: true,
            missedCheckout: true,
            missedCheckoutStatus: 'pending',
            workStatus: 'left',
          };
          if (rec.sessions && Array.isArray(rec.sessions) && rec.sessions.length > 0) {
            const updatedSessions = [...rec.sessions];
            const last = updatedSessions[updatedSessions.length - 1];
            if (!last.checkOutTime) {
              updatedSessions[updatedSessions.length - 1] = {
                ...last,
                checkOutTime: autoOutDate.toISOString(),
              };
              updateObj.sessions = updatedSessions;
            }
          }
          updates.push(updateDoc(d.ref, updateObj));

          const alertDocId = `autocheckout_${recDate}_${rec.employeeId || d.id}`;
          updates.push(setDoc(doc(firestore, 'adminAlerts', alertDocId), {
            type: 'missed_checkout_reason',
            employeeId: rec.employeeId || rec.userId || '',
            employeeName: rec.employeeName || rec.userName || 'Employee',
            date: recDate,
            message: `${rec.employeeName || 'Employee'} forgot to check out on ${recDate}. Auto-checked out at 11:59 PM.`,
            read: false,
            createdAt: serverTimestamp(),
          }));
        }
      }

      if (updates.length > 0) {
        await Promise.all(updates);
      }
    } catch (e) {
      console.warn('[AttendanceService] autoCloseStaleRecords error:', e);
    }
  }

  /**
   * Admin: Correct an employee's checkout time (e.g. after checking camera or asking employee).
   * Instantly updates Firestore, recalculating hours across Reports, Dashboard, and History.
   */
  async correctCheckoutTime(dateKey, recordId, newCheckOutTimeStr, correctionReason = 'Corrected by admin') {
    const recordRef = doc(firestore, COLLECTIONS.ATTENDANCE, dateKey, 'records', recordId);
    const snap = await getDoc(recordRef);
    if (!snap.exists()) throw new Error('Attendance record not found.');

    const data = snap.data();
    
    let dateObj;
    if (newCheckOutTimeStr.includes('T')) {
      dateObj = new Date(newCheckOutTimeStr);
    } else {
      const [h, m] = newCheckOutTimeStr.split(':').map(Number);
      dateObj = new Date(dateKey + 'T00:00:00');
      dateObj.setHours(h, m, 0, 0);
    }

    const updateObj = {
      checkOutTime: dateObj,
      checkOutTimeMs: dateObj.getTime(),
      isAutoCheckedOut: false,
      correctedByAdmin: true,
      correctionReason: correctionReason,
      missedCheckoutStatus: 'approved',
      workStatus: 'left',
    };

    if (data.sessions && Array.isArray(data.sessions) && data.sessions.length > 0) {
      const updatedSessions = [...data.sessions];
      const last = updatedSessions[updatedSessions.length - 1];
      updatedSessions[updatedSessions.length - 1] = {
        ...last,
        checkOutTime: dateObj.toISOString(),
      };
      updateObj.sessions = updatedSessions;
    }

    await updateDoc(recordRef, updateObj);
    this.invalidateDate(dateKey);
  }

  /**
   * Get office settings from Firestore.
   */
  async getOfficeSettings() {
    try {
      const d = await getDoc(doc(firestore, 'config', 'officeSettings'));
      if (d.exists()) return d.data();
    } catch (err) {
      console.warn('[AttendanceService] getOfficeSettings error, using defaults:', err);
    }
    return { startHour: 9, startMinute: 0, endHour: 18, endMinute: 0, lateGraceMinutes: 15, minWorkHours: 8 };
  }

  /**
   * Save office settings.
   */
  async saveOfficeSettings(settings) {
    await setDoc(doc(firestore, 'config', 'officeSettings'), settings);
  }

  /**
   * Get open checkout records (still checked in) for a date.
   * Searches the /attendance/{date}/records subcollection.
   */
  /**
   * Get open checkout records (still checked in) for a date.
   * Searches the /attendance/{date}/records subcollection.
   */
  async getOpenCheckoutRecords(dateKey) {
    try {
      const snap = await getDocs(recordsRef(dateKey));
      return snap.docs
        .filter((d) => !d.data().checkOutTime && !d.data().checkOutTimeMs)
        .map((d) => {
          const data = d.data();
          return {
            id:           d.id,
            employeeId:   data.employeeId || data.userId || d.id,
            employeeName: data.employeeName || data.userName || 'Employee',
            workStatus:   data.workStatus ?? 'working',
            checkInTime:  data.checkInTime || data.checkInTimeMs,
            status:       data.status,
          };
        });
    } catch (err) {
      console.warn('[AttendanceService] getOpenCheckoutRecords error:', err);
      return [];
    }
  }
  async getAutoCheckedOutRecords(dateKey) {
    try {
      const snap = await getDocs(
        query(recordsRef(dateKey), where('workStatus', '==', 'offline'))
      );
      return snap.docs
        .filter((d) => d.data().checkOutTime != null || d.data().checkOutTimeMs != null)
        .map((d) => {
          const data = d.data();
          return {
            id:              d.id,
            employeeId:      data.employeeId || data.userId || d.id,
            employeeName:    data.employeeName || data.userName || 'Employee',
            workStatus:      data.workStatus,
            checkInTime:     data.checkInTime,
            checkOutTime:    data.checkOutTime,
            checkOutTimeMs:  data.checkOutTimeMs,
            autoCloseReason: data.autoCloseReason ?? null,
            status:          data.status,
          };
        });
    } catch (err) {
      console.warn('[AttendanceService] getAutoCheckedOutRecords error:', err);
      return [];
    }
  }

  /**
   * Force checkout selected employees.
   */
  async adminForceCheckoutSelected(dateKey, employeeIds) {
    if (!employeeIds || employeeIds.length === 0) return { count: 0, employees: [] };

    try {
      const snap = await getDocs(recordsRef(dateKey));
      const open = snap.docs.filter(d => {
        const data = d.data();
        const empId = data.employeeId || data.userId || d.id;
        const matchesId = employeeIds.includes(data.employeeId) || employeeIds.includes(data.userId) || employeeIds.includes(d.id);
        const isOpen = !data.checkOutTime && !data.checkOutTimeMs;
        return matchesId && isOpen;
      });

      if (open.length === 0) return { count: 0, employees: [] };

      const nowISO = new Date().toISOString();
      const nowMs = Date.now();
      const batch = writeBatch(firestore);
      const employees = [];

      for (const docSnap of open) {
        const data = docSnap.data();
        const empUid = data.userId || data.employeeId || docSnap.id;
        const sessions = data.sessions ?? [];
        const updatedSessions = sessions.length > 0
          ? sessions.map((s, idx) =>
              idx === sessions.length - 1 && !s.checkOutTime
                ? { ...s, checkOutTime: nowISO }
                : s
            )
          : [{ checkInTime: data.checkInTime?.toDate?.()?.toISOString() ?? nowISO, checkOutTime: nowISO }];

        batch.update(docSnap.ref, {
          checkOutTime: serverTimestamp(),
          checkOutTimeMs: nowMs,
          workStatus: 'offline',
          sessions: updatedSessions,
          statusHistory: arrayUnion({ status: 'offline', timestamp: nowISO }),
          autoCloseReason: 'admin_force_checkout',
        });

        if (empUid) {
          const userRef = doc(firestore, COLLECTIONS.USERS, empUid);
          batch.update(userRef, {
            currentStatus: 'offline',
            statusUpdatedAt: serverTimestamp(),
          });
        }

        employees.push({ employeeId: data.employeeId || data.userId || docSnap.id, employeeName: data.employeeName || data.userName });
      }

      await batch.commit();
      this.invalidateDate(dateKey);

      await setDoc(doc(firestore, COLLECTIONS.ATTENDANCE, dateKey), {
        date: dateKey,
        updatedAt: serverTimestamp()
      }, { merge: true });

      return { count: employees.length, employees };
    } catch (err) {
      console.error('[AttendanceService] adminForceCheckoutSelected error:', err);
      throw err;
    }
  }

  /**
   * Revert checkouts for selected employees.
   */
  async adminRevertCheckouts(dateKey, employeeIds) {
    if (!employeeIds || employeeIds.length === 0) return { count: 0, employees: [] };

    try {
      const snap = await getDocs(recordsRef(dateKey));
      const closed = snap.docs.filter(d => {
        const data = d.data();
        const matchesId = employeeIds.includes(data.employeeId) || employeeIds.includes(data.userId) || employeeIds.includes(d.id);
        const isClosed = !!data.checkOutTime || !!data.checkOutTimeMs;
        return matchesId && isClosed;
      });

      if (closed.length === 0) return { count: 0, employees: [] };

      const nowISO = new Date().toISOString();
      const batch = writeBatch(firestore);
      const employees = [];

      for (const docSnap of closed) {
        const data = docSnap.data();
        const empUid = data.userId || data.employeeId || docSnap.id;

        const sessions = data.sessions ?? [];
        const revertedSessions = sessions.length > 0
          ? sessions.map((s, idx) =>
              idx === sessions.length - 1 ? { ...s, checkOutTime: null } : s
            )
          : sessions;

        batch.update(docSnap.ref, {
          checkOutTime: null,
          checkOutTimeMs: null,
          workStatus: 'working',
          autoCloseReason: deleteField(),
          sessions: revertedSessions,
          statusHistory: arrayUnion({
            status: 'working',
            timestamp: nowISO,
            autoSet: true,
            note: 'admin_revert',
          }),
        });

        if (empUid) {
          const userRef = doc(firestore, COLLECTIONS.USERS, empUid);
          batch.update(userRef, {
            currentStatus: 'working',
            statusUpdatedAt: serverTimestamp(),
          });
        }

        employees.push({ employeeId: data.employeeId || data.userId || docSnap.id, employeeName: data.employeeName || data.userName });
      }

      await batch.commit();
      this.invalidateDate(dateKey);

      await setDoc(doc(firestore, COLLECTIONS.ATTENDANCE, dateKey), {
        date: dateKey,
        updatedAt: serverTimestamp()
      }, { merge: true });

      return { count: employees.length, employees };
    } catch (err) {
      console.error('[AttendanceService] adminRevertCheckouts error:', err);
      throw err;
    }
  }

  /**
   * Export daily report as CSV.
   */
  exportDailyReport(date, enriched) {
    const dateStr = format(date, 'yyyy-MM-dd');
    const headers = ['Name', 'Status', 'Work Status', 'Department', 'Job Title', 'Check In', 'Check Out', 'Work Minutes', 'Break Minutes'];
    const rows = enriched.map(r => {
      const { workMins, breakMins } = computeWorkBreak(r);
      const checkIn  = r.checkInTimeMs  ? new Date(r.checkInTimeMs).toLocaleTimeString([], { hour12: true }) : '—';
      const checkOut = r.checkOutTimeMs ? new Date(r.checkOutTimeMs).toLocaleTimeString([], { hour12: true }) : '—';
      
      return [
        `"${r.empData?.name || r.userName || '—'}"`,
        r.status || '—',
        r.workStatus || 'offline',
        `"${r.empData?.department || '—'}"`,
        `"${r.empData?.jobTitle || '—'}"`,
        checkIn,
        checkOut,
        workMins,
        breakMins
      ];
    });

    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Ambrits_Report_${dateStr}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  /**
   * Return all previous-day records where the employee checked in but never
   * checked out AND has not yet submitted a missed-checkout reason.
   */
  async getMissedCheckouts(employeeId) {
    const todayKey = getTodayKey();
    try {
      const q = query(
        collectionGroup(firestore, 'records'),
        where('employeeId', '==', employeeId),
        where('checkOutTime', '==', null)
      );
      const snap = await getDocs(q);
      return snap.docs
        .map(d => ({ id: d.id, dateKey: d.ref.parent.parent.id, ...d.data() }))
        .filter(r => {
          if (r.date === todayKey) return false;           // never ask about today
          if (r.missedCheckout?.status) return false;      // already submitted/handled
          return true;
        })
        .sort((a, b) => (a.date < b.date ? -1 : 1));      // oldest first
    } catch (err) {
      console.warn('[AttendanceService] getMissedCheckouts error:', err.message);
      return [];
    }
  }

  /**
   * Employee submits a missed-checkout reason + claimed time.
   */
  async submitMissedCheckout(dateKey, recordId, payload) {
    const { claimedCheckoutTime, missedCheckoutReason, userId, userName } = payload;
    if (!missedCheckoutReason || missedCheckoutReason.trim().length === 0) {
      throw new Error('Reason must be a non-empty string.');
    }
    const cleanReason = missedCheckoutReason.trim();
    const submittedAt = new Date().toISOString();
    const ref = doc(firestore, COLLECTIONS.ATTENDANCE, dateKey, 'records', recordId);

    await updateDoc(ref, {
      missedCheckout: {
        reason: cleanReason,
        claimedCheckoutTime,
        submittedAt,
        status: 'pending_admin',
      },
      pendingVerification: true,
    });

    // Alert admin
    try {
      await addDoc(collection(firestore, 'adminAlerts'), {
        type:         'missed_checkout_reason',
        employeeId:   userId,
        employeeName: userName || 'Employee',
        date:         dateKey,
        message:      `${userName || 'Employee'} submitted a missed-checkout reason for ${dateKey} — awaiting your verification`,
        createdAt:    serverTimestamp(),
        read:         false,
      });
    } catch (err) {
      console.warn('[AttendanceService] missed checkout alert error:', err.message);
    }
  }

  async resolveDeviceMismatch(record, dateKey) {
    if (!record?.employeeId || !record?.checkInDeviceId) throw new Error('Missing device info.');
    await updateDoc(doc(firestore, COLLECTIONS.USERS, record.employeeId), {
      authorizedDeviceId: record.checkInDeviceId
    });
    await updateDoc(doc(firestore, COLLECTIONS.ATTENDANCE, dateKey, 'records', record.id), {
      deviceMismatch: false
    });
    const q = query(
      collection(firestore, 'adminAlerts'),
      where('employeeId', '==', record.employeeId),
      where('type', '==', 'device_change'),
      where('read', '==', false)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      const batch = writeBatch(firestore);
      snap.docs.forEach((docSnap) => {
        batch.update(docSnap.ref, { read: true });
      });
      await batch.commit();
    }
  }

  /**
   * Get duration string for a record.
   */
  getDuration(checkInTime, checkOutTime) {
    if (!checkInTime) return null;
    const inT  = new Date(checkInTime);
    const outT = checkOutTime ? new Date(checkOutTime) : new Date();
    const diff = Math.floor((outT - inT) / 60000);
    return fmtMins(diff);
  }

  /**
   * Admin Edit Check-Out / Check-In Time
   * Updates an employee's attendance document, recalculates worked hours,
   * clears autoCheckedOut flag, marks editedByAdmin, and notifies employee.
   */
  async updateAttendanceTimeByAdmin({ dateKey, docId, checkInTimeStr, checkOutTimeStr, adminNote = '', status = null, employee = null }) {
    try {
      // HRMS passes `employee` (+ `status`): an Absent day has no record to edit, so one is created under the employee's uid
      // (the id the biometric punch uses). Without `employee` a missing record is still an error, as the Attendance app expects.
      const uid = employee?.uid;
      const key = docId || uid;
      if (!key) throw new Error('Attendance record not found.');
      const docRef = doc(firestore, COLLECTIONS.ATTENDANCE, dateKey, 'records', key);
      const snap = await getDoc(docRef);
      const isNew = !snap.exists();
      if (isNew && !uid) throw new Error('Attendance record not found.');
      if (isNew && dateKey > getTodayKey()) throw new Error('Cannot add attendance for a future date.');

      const recordData = isNew ? {} : snap.data();
      const prev = String(recordData.status || '').toLowerCase();
      if (status && (prev === 'leave' || prev === 'on_leave' || recordData.workStatus === 'on_leave')) {
        throw new Error('This day is approved leave. Cancel the leave first, then correct the time.');
      }
      const inDate = checkInTimeStr ? new Date(checkInTimeStr) : new Date(recordData.checkInTime);
      const outDate = checkOutTimeStr ? new Date(checkOutTimeStr) : (recordData.checkOutTime ? new Date(recordData.checkOutTime) : null);

      const inMs = inDate.getTime();
      const outMs = outDate ? outDate.getTime() : null;
      if (!inMs) throw new Error('Check-in time is required.');
      if (outMs && outMs <= inMs) throw new Error('Check-out must be after check-in.');

      let grossHours = 0;
      if (inMs && outMs && outMs > inMs) {
        grossHours = parseFloat(((outMs - inMs) / 3600000).toFixed(2));
      }

      const updatePayload = {
        ...(isNew ? {
          userId: uid,
          employeeId: employee.employeeId || uid,
          employeeName: employee.name || '',
          userName: employee.name || '',
          ...(employee.hikvisionId ? { hikvisionId: String(employee.hikvisionId) } : {}),
          date: dateKey,
          platform: 'manual',
          source: 'Manual (Admin)',
          isVirtual: false,
          devicePunch: false,
          manualEntry: true,
        } : {}),
        checkInTime: inDate.toISOString(),
        checkInTimeMs: inMs,
        checkOutTime: outDate ? outDate.toISOString() : null,
        checkOutTimeMs: outMs,
        // Worked hours are summed from `sessions` when a record has them, so the admin's times must replace them or the old hours stay on screen.
        sessions: [{ checkInTime: inDate.toISOString(), checkOutTime: outDate ? outDate.toISOString() : null }],
        grossHours,
        totalHours: grossHours,
        // "checked out" is stored as OFFLINE. The member this used before does not exist, so the value was undefined, Firestore
        // rejected the write, and this admin tool could never save a change.
        workStatus: outDate ? WORK_STATUS.OFFLINE : WORK_STATUS.WORKING,
        autoCheckedOut: false,
        editedByAdmin: true,
        adminEditNote: adminNote,
        adminEditTimestamp: new Date().toISOString()
      };

      if (isNew) {
        // Written as present first: the late alert and push fire when a record is CREATED as late, and a back-dated entry
        // must not alert anyone. A late entry is flipped to late right after (updates raise no alert).
        await setDoc(docRef, { ...updatePayload, status: 'present' });
        if (status === 'late') await updateDoc(docRef, { status: 'late' });
      } else {
        await updateDoc(docRef, status ? { ...updatePayload, status } : updatePayload);
      }
      this.invalidateDate(dateKey);

      // Notify employee
      const targetUserId = recordData.userId || recordData.employeeId || uid || docId;
      if (targetUserId) {
        const notifRef = collection(firestore, 'notifications');
        const formattedIn = format(inDate, 'hh:mm a');
        const formattedOut = outDate ? format(outDate, 'hh:mm a') : 'N/A';
        await addDoc(notifRef, {
          userId: targetUserId,
          title: isNew ? 'Attendance Added by Admin' : 'Check-Out Time Adjusted by Admin',
          body: isNew
            ? `Your attendance for ${dateKey} was recorded by Admin: In ${formattedIn}, Out ${formattedOut}.${adminNote ? ' Note: ' + adminNote : ''}`
            : `Your check-out time for ${dateKey} was updated by Admin to ${formattedOut}.${adminNote ? ' Note: ' + adminNote : ''}`,
          type: 'time_adjusted',
          date: dateKey,
          read: false,
          createdAt: serverTimestamp()
        });
      }

      return { success: true };
    } catch (err) {
      console.error('Error updating attendance time by admin:', err);
      throw err;
    }
  }

  /**
   * Manager marks a flagged attendance record (late arrival, missing punch,
   * pending correction) as reviewed — no time change, just an audit flag.
   */
  async markAttendanceReviewed(dateKey, recordId, reviewedBy = '') {
    const docRef = doc(firestore, COLLECTIONS.ATTENDANCE, dateKey, 'records', recordId);
    await updateDoc(docRef, {
      reviewed: true,
      reviewedBy,
      reviewedAt: new Date().toISOString(),
    });
    return { success: true };
  }

  /**
   * Delete an employee record from Firestore users collection.
   */
  async deleteEmployee(employeeId) {
    if (!employeeId) return;
    const { deleteDoc, doc } = await import('firebase/firestore');
    await deleteDoc(doc(firestore, COLLECTIONS.USERS, employeeId));
  }
}

export default new AttendanceService();

