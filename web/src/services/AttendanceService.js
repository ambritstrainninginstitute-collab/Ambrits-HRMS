/**
 * AttendanceService (Web PWA)
 *
 * Manual check-in/out using the web interface.
 * Since the PWA cannot use BLE, attendance is triggered manually.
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
  getDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  
} from 'firebase/firestore';
import { format } from 'date-fns';
import { firestore } from '../config/firebase';
import { COLLECTIONS, ATTENDANCE_STATUS, WORK_STATUS } from '../config/constants';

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

function computeWorkBreak(record) {
  const sessions      = record.sessions      ?? [];
  const statusHistory = record.statusHistory ?? [];
  const now           = new Date();

  let totalMins = 0;
  if (sessions.length > 0) {
    for (const s of sessions) {
      if (!s.checkInTime) continue;
      const inT  = new Date(s.checkInTime);
      const outT = s.checkOutTime
        ? new Date(s.checkOutTime)
        : (record.checkOutTime ? null : now);
      if (!outT) continue;
      const diff = Math.floor((outT - inT) / 60000);
      if (diff > 0) totalMins += diff;
    }
  } else if (record.checkInTimeMs || record.checkInTime) {
    const inMs  = record.checkInTimeMs || (record.checkInTime?.toDate ? record.checkInTime.toDate().getTime() : new Date(record.checkInTime).getTime());
    const outMs = record.checkOutTimeMs || (record.checkOutTime?.toDate ? record.checkOutTime.toDate().getTime() : record.checkOutTime ? new Date(record.checkOutTime).getTime() : null);
    const outT  = outMs ? outMs : now.getTime();
    totalMins   = Math.max(0, Math.floor((outT - inMs) / 60000));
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
export { fmtMins, computeWorkBreak, buildTimeline, workStatusColor, workStatusLabel, getTodayKey };

class AttendanceService {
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

    const record = {
      userId,
      employeeId:    userId,
      employeeName:  userName,
      userName,
      date:           todayKey,
      checkInTime:    serverTimestamp(),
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

    // Write to /attendance/{date}/records (mobile-compatible structure)
    const ref = await addDoc(recordsRef(todayKey), record);

    // (device history recording intentionally not implemented for web)
    return { id: ref.id, ...record };
  }

  /**
   * Check-out for today.
   */
  async checkOut(userId) {
    const record = await this.getTodayRecord(userId);
    if (!record)             throw new Error('No check-in found for today.');
    if (record.checkOutTime) throw new Error('Already checked out today.');

    const now      = new Date();
    const checkIn  = new Date(record.checkInTimeMs);
    const diffMs   = now.getTime() - checkIn.getTime();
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
  subscribeToTodayRecord(userId, callback) {
    const todayKey = getTodayKey();
    const q = query(
      recordsRef(todayKey),
      where('employeeId', '==', userId),
      limit(1),
    );
    return onSnapshot(q, (snap) => {
      if (snap.empty) { callback(null); return; }
      callback({ id: snap.docs[0].id, ...snap.docs[0].data() });
    });
  }

  // Alias
  subscribeTodayRecord(userId, callback) {
    return this.subscribeToTodayRecord(userId, callback);
  }

  /**
   * Get attendance history for a user (last N records).
   */
  async getHistory(userId, limitCount = 30) {
    try {
      const q = query(
        collectionGroup(firestore, 'records'),
        where('employeeId', '==', userId),
        orderBy('checkInTime', 'desc'),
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
        orderBy('checkInTime', 'desc'),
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
   * Admin: get history for a specific employee using collectionGroup
   * (matches mobile app pattern — searches across all date subcollections).
   */
  async getEmployeeHistory(employeeId, limitCount = 60) {
    try {
      const q = query(
        collectionGroup(firestore, 'records'),
        where('employeeId', '==', employeeId),
        orderBy('checkInTime', 'desc'),
        limit(limitCount),
      );
      const snap = await getDocs(q);
      if (!snap.empty) return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (e) {
      console.warn('[AttendanceService] getEmployeeHistory collectionGroup error:', e.message);
    }
    // Fallback: try userId field
    try {
      const q2 = query(
        collectionGroup(firestore, 'records'),
        where('userId', '==', employeeId),
        orderBy('checkInTime', 'desc'),
        limit(limitCount),
      );
      const snap2 = await getDocs(q2);
      return snap2.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (e) {
      console.warn('[AttendanceService] getEmployeeHistory fallback error:', e.message);
      return [];
    }
  }

  /**
   * Admin: subscribe to today's attendance for all employees.
   * Uses the nested /attendance/{date}/records path (mobile-compatible).
   */
  subscribeToTodayAll(callback) {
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
  subscribeToDate(dateKey, callback) {
    return onSnapshot(recordsRef(dateKey), (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }

  /**
   * Admin: get all attendance for a specific date.
   */
  async getDateRecords(dateKey) {
    const snap = await getDocs(recordsRef(dateKey));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }

  /**
   * Get office settings from Firestore.
   */
  async getOfficeSettings() {
    try {
      const d = await getDoc(doc(firestore, 'config', 'officeSettings'));
      if (d.exists()) return d.data();
    } catch {}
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
  async getOpenCheckoutRecords(dateKey) {
    const snap = await getDocs(
      query(recordsRef(dateKey), where('checkOutTime', '==', null))
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }

  /**
   * Force-checkout selected employees by record ID.
   * Records live at /attendance/{date}/records/{id}.
   */
  async forceCheckoutEmployees(records, dateKey = null) {
    const targetDate = dateKey || getTodayKey();
    const now    = new Date();
    const batch  = writeBatch(firestore);

    for (const rec of records) {
      const id = typeof rec === 'object' ? rec.id : rec;
      const empId = typeof rec === 'object' ? (rec.employeeId || rec.userId) : null;
      
      const ref = doc(firestore, COLLECTIONS.ATTENDANCE, targetDate, 'records', id);
      batch.update(ref, {
        checkOutTime:    serverTimestamp(),
        checkOutTimeMs:  now.getTime(),
        workStatus:      WORK_STATUS.OFFLINE,
        autoCloseReason: 'admin_force_checkout',
      });

      if (empId) {
        const userRef = doc(firestore, COLLECTIONS.USERS, empId);
        batch.update(userRef, {
          currentStatus:   WORK_STATUS.OFFLINE,
          statusUpdatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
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
}

export default new AttendanceService();
