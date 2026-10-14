/**
 * AttendanceService — all Firestore read/write operations for attendance.
 *
 * Firestore structure:
 *   /attendance/{YYYY-MM-DD}                   ← parent doc
 *   /attendance/{YYYY-MM-DD}/records/{autoId}
 *     employeeId    : string
 *     employeeName  : string
 *     checkInTime   : Timestamp  (first check-in of the day)
 *     checkOutTime  : Timestamp | null  (last checkout; null = currently in)
 *     status        : 'present' | 'late'  (based on first check-in time)
 *     workStatus    : string  (current work status)
 *     date          : string (YYYY-MM-DD)
 *     sessions      : Array<{ checkInTime: ISO, checkOutTime: ISO|null }>
 *     statusHistory : Array<{ status: string, timestamp: ISO }>
 */

import { firestore } from '../config/firebase';
import { COLLECTIONS, ATTENDANCE_STATUS, HARDWARE_START_DATE } from '../utils/constants';
import { getTodayKey } from '../utils/helpers';
import SettingsService from './SettingsService';
import LeaveService from './LeaveService';

const attendanceRef = (dateKey) =>
  firestore()
    .collection(COLLECTIONS.ATTENDANCE)
    .doc(dateKey)
    .collection('records');

class AttendanceService {
  /**
   * Mark attendance for an employee — single session per day.
   *
   * - First check-in of the day → create new record
   * - Already has a record (checked in or checked out) → no-op
   */
  /**
   * @param {string}      employeeId
   * @param {string}      employeeName
   * @param {object|null} userProfile  Pass the employee's Firestore profile so
   *                                   per-user office schedule overrides apply.
   *                                   Falls back to global settings when null.
   */
  async markCheckIn(employeeId, employeeName, arg3 = null, arg4 = null, arg5 = null, arg6 = false, arg7 = null) {
    let beaconId = null;
    let rssi = null;
    let userProfile = null;
    let isWfh = false;
    let localDeviceId = null;

    if (typeof arg3 === 'string') {
      beaconId = arg3;
      rssi = arg4;
      userProfile = arg5;
      isWfh = Boolean(arg6);
      localDeviceId = arg7;
    } else {
      userProfile = arg3;
      isWfh = Boolean(arg4);
      localDeviceId = arg5;
    }

    const dateKey = getTodayKey();
    const ref = attendanceRef(dateKey);
    const nowISO = new Date().toISOString();

    const existing = await ref
      .where('employeeId', '==', employeeId)
      .limit(1)
      .get();

    if (!existing.empty) {
      // Record already exists for today (checked in or checked out) — single session only
      return { alreadyCheckedIn: true, record: existing.docs[0].data() };
    }

    // ── First check-in of the day ────────────────────────────────────────
    const now = new Date();
    const { startHour, startMinute, lateGraceMinutes } = SettingsService.getSettingsForUser(userProfile);
    const lateThresholdMinutes = startHour * 60 + startMinute + lateGraceMinutes;
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const status = nowMinutes > lateThresholdMinutes
      ? ATTENDANCE_STATUS.LATE
      : ATTENDANCE_STATUS.PRESENT;

    const deviceMismatch = userProfile?.authorizedDeviceId 
      ? (localDeviceId !== null && localDeviceId !== userProfile.authorizedDeviceId)
      : false;

    const record = {
      employeeId,
      employeeName,
      beaconId:       beaconId ?? null,
      beaconDeviceId: beaconId ?? null,
      rssi:           rssi !== undefined ? rssi : null,
      checkInTime:    firestore.FieldValue.serverTimestamp(),
      checkOutTime:   null,
      status,
      workStatus:     'working',
      date:           dateKey,
      sessions:       [{ checkInTime: nowISO, checkOutTime: null }],
      statusHistory:  [{ status: 'working', timestamp: nowISO }],
      wfh:            isWfh,
      deviceMismatch,
      checkInDeviceId: localDeviceId ?? null,
    };

    await ref.add(record);

    await firestore()
      .collection(COLLECTIONS.ATTENDANCE)
      .doc(dateKey)
      .set(
        { date: dateKey, updatedAt: firestore.FieldValue.serverTimestamp() },
        { merge: true },
      );

    try {
      await firestore().collection('users').doc(employeeId).update({
        currentStatus: 'working',
        statusUpdatedAt: firestore.FieldValue.serverTimestamp(),
      });
    } catch (err) {
      console.error('[AttendanceService] markCheckIn profile update error:', err.message);
    }

    // (device history recording intentionally not implemented here)

    // ── Check-in alert (always) — late arrivals get a 'late_arrival' type ──
    const lateByMins = nowMinutes - lateThresholdMinutes;
    LeaveService.createAdminAlert({
      type:         status === ATTENDANCE_STATUS.LATE ? 'late_arrival' : 'check_in',
      employeeId,
      employeeName,
      date:         dateKey,
      message:      status === ATTENDANCE_STATUS.LATE
        ? `${employeeName} checked in ${lateByMins} min late`
        : `${employeeName} has checked in`,
    }).catch(err => console.warn('[AttendanceService] check-in alert:', err));

    if (deviceMismatch) {
      LeaveService.createAdminAlert({
        type:         'device_change',
        employeeId,
        employeeName,
        date:         dateKey,
        message:      `🚨 DEVICE CHANGE FLAGGED: ${employeeName} checked in from a different device!`,
      }).catch(err => console.warn('[AttendanceService] device mismatch alert:', err));
    }

    console.log('[Attendance] Checked in:', employeeId, status);
    return { alreadyCheckedIn: false, record };
  }

  /**
   * Mark check-out. Closes the active session and appends to statusHistory.
   *
   * @param {string}      employeeId
   * @param {object|null} userProfile  Pass the employee's Firestore profile so
   *                                   per-user office schedule overrides apply.
   */
  async markCheckOut(employeeId, userProfile = null) {
    const dateKey = getTodayKey();
    const ref = attendanceRef(dateKey);
    const nowISO = new Date().toISOString();

    const snapshot = await ref
      .where('employeeId', '==', employeeId)
      .where('checkOutTime', '==', null)
      .limit(1)
      .get();

    if (snapshot.empty) return;

    const doc = snapshot.docs[0];
    const data = doc.data();

    // ── Checkout alerts ──────────────────────────────────────────────────
    const { endHour, endMinute } = SettingsService.getSettingsForUser(userProfile);
    const now          = new Date();
    const nowMins      = now.getHours() * 60 + now.getMinutes();
    const officeEndMin = endHour * 60 + endMinute;
    if (nowMins < officeEndMin) {
      // Early checkout — left before end of shift
      const remainingMins = officeEndMin - nowMins;
      LeaveService.createAdminAlert({
        type:         'early_checkout',
        employeeId,
        employeeName: data.employeeName,
        date:         dateKey,
        message:      `${data.employeeName} checked out ${remainingMins} min before end of shift`,
      }).catch(err => console.warn('[AttendanceService] early checkout alert:', err));
    } else {
      // Normal checkout after shift end
      LeaveService.createAdminAlert({
        type:         'check_out',
        employeeId,
        employeeName: data.employeeName,
        date:         dateKey,
        message:      `${data.employeeName} has checked out`,
      }).catch(err => console.warn('[AttendanceService] checkout alert:', err));
    }

    // Close the last open session in the sessions array
    const sessions = data.sessions ?? [];
    const updatedSessions = sessions.length > 0
      ? sessions.map((s, idx) =>
          idx === sessions.length - 1 && !s.checkOutTime
            ? { ...s, checkOutTime: nowISO }
            : s
        )
      : [{ checkInTime: data.checkInTime?.toDate?.()?.toISOString() ?? nowISO, checkOutTime: nowISO }];

    await doc.ref.update({
      checkOutTime: firestore.FieldValue.serverTimestamp(),
      workStatus: 'offline',
      sessions: updatedSessions,
      statusHistory: firestore.FieldValue.arrayUnion({ status: 'offline', timestamp: nowISO }),
    });

    try {
      await firestore()
        .collection(COLLECTIONS.ATTENDANCE)
        .doc(dateKey)
        .set(
          { date: dateKey, updatedAt: firestore.FieldValue.serverTimestamp() },
          { merge: true },
        );
    } catch (err) {
      // Non-critical: parent timestamp update is optional for employee self-checkout
      console.warn('[AttendanceService] markCheckOut parent doc update:', err.message);
    }

    try {
      await firestore().collection('users').doc(employeeId).update({
        workStatus: 'offline',
      });
    } catch (err) {
      console.error('[AttendanceService] markCheckOut profile update error:', err.message);
    }

    console.log('[Attendance] Checked out:', employeeId);
  }

  /**
   * Update a user's work status — also appends timestamped entry to statusHistory.
   */
  async updateWorkStatus(employeeId, status, { autoSet = false } = {}) {
    const nowISO = new Date().toISOString();
    try {
      await firestore().collection('users').doc(employeeId).update({
        currentStatus: status,
        statusUpdatedAt: firestore.FieldValue.serverTimestamp(),
      });
      const dateKey = getTodayKey();
      const snap = await firestore()
        .collection(COLLECTIONS.ATTENDANCE).doc(dateKey)
        .collection('records')
        .where('employeeId', '==', employeeId).limit(1).get();
      if (!snap.empty) {
        const prevStatus = snap.docs[0].data().workStatus;
        const historyEntry = { status, timestamp: nowISO };
        if (autoSet) historyEntry.autoSet = true;
        await snap.docs[0].ref.update({
          workStatus: status,
          statusHistory: firestore.FieldValue.arrayUnion(historyEntry),
        });

        // ── Client Visit alert (only on transition TO client_visit) ───────
        if (status === 'client_visit' && prevStatus !== 'client_visit') {
          const empName = snap.docs[0].data().employeeName ?? 'Unknown';
          LeaveService.createAdminAlert({
            type:         'client_visit',
            employeeId,
            employeeName: empName,
            date:         dateKey,
            message:      `${empName} has left the office for a client visit`,
          }).catch(err => console.warn('[AttendanceService] client visit alert:', err));
        }
      }
    } catch (err) {
      console.error('[AttendanceService] updateWorkStatus error:', err.message);
    }
  }

  _dateRecordsCache = new Map();
  _employeesCache = [];
  _historyCache = new Map();
  _todayRecordsCache = {};

  getCachedRecords(dateKey) {
    if (!dateKey) return null;
    if (this._todayRecordsCache && this._todayRecordsCache[dateKey]) {
      return this._todayRecordsCache[dateKey];
    }
    const cached = this._dateRecordsCache.get(dateKey);
    return cached ? cached.records : null;
  }

  getCachedRecordsForDateRange(startDateKey, endDateKey) {
    const todayKey = getTodayKey();
    const effectiveStart = startDateKey < HARDWARE_START_DATE ? HARDWARE_START_DATE : startDateKey;
    const dateKeys = [];
    const cursor = new Date(effectiveStart + 'T00:00:00');
    const end    = new Date(endDateKey   + 'T00:00:00');
    
    while (cursor <= end) {
      const y = cursor.getFullYear();
      const m = String(cursor.getMonth() + 1).padStart(2, '0');
      const d = String(cursor.getDate()).padStart(2, '0');
      dateKeys.push(`${y}-${m}-${d}`);
      cursor.setDate(cursor.getDate() + 1);
    }

    const map = {};
    let hasAny = false;
    for (const dk of dateKeys) {
      if (dk > todayKey) {
        map[dk] = [];
      } else {
        const recs = this.getCachedRecords(dk);
        if (recs) {
          map[dk] = recs;
          hasAny = true;
        }
      }
    }
    return hasAny ? map : null;
  }

  /**
   * Real-time listener for all attendance records on a given date (admin dashboard).
   */
  subscribeToDate(dateKey, callback) {
    // 0ms cache return if already in memory
    const cached = this.getCachedRecords(dateKey);
    if (cached && cached.length > 0) {
      callback(cached);
    }

    return attendanceRef(dateKey)
      .onSnapshot(
        (snapshot) => {
          const records = snapshot.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => {
              const aTime = a.checkInTime?.toMillis?.() ?? 0;
              const bTime = b.checkInTime?.toMillis?.() ?? 0;
              return bTime - aTime; // latest check-in first
            });
          this._dateRecordsCache.set(dateKey, { records, fetchedAt: Date.now() });
          if (!this._todayRecordsCache) this._todayRecordsCache = {};
          this._todayRecordsCache[dateKey] = records;
          callback(records);
        },
        (error) => {
          console.error('[AttendanceService] subscribeToDate error:', error.message);
          callback(cached || []);
        }
      );
  }

  /**
   * Fetch the last N attendance records for one employee.
   *
   * Uses a Firestore Collection Group Query — a SINGLE round-trip across all
   * /attendance/{date}/records subcollections instead of N parallel date queries.
   *
   * Requires a composite index in Firestore:
   *   Collection group : records
   *   Fields           : employeeId ASC, checkInTime DESC
   *   Scope            : Collection group
   */
  async getEmployeeHistory(userOrId, limitCount = 30) {
    const uid = typeof userOrId === 'object' ? userOrId?.id : userOrId;
    const empId = typeof userOrId === 'object' ? userOrId?.employeeId : null;
    const hikId = typeof userOrId === 'object' ? String(userOrId?.hikvisionId) : null;
    const idsToSearch = Array.from(new Set([uid, empId, hikId].filter(Boolean)));
    const cacheKey = idsToSearch.join('_');

    if (this._historyCache.has(cacheKey)) {
      const entry = this._historyCache.get(cacheKey);
      if (Date.now() - entry.fetchedAt < 3 * 60 * 1000) {
        return entry.records;
      }
    }

    try {
      const snap = await firestore()
        .collectionGroup('records')
        .where('userId', 'in', idsToSearch.length > 0 ? idsToSearch : [uid])
        .limit(limitCount)
        .get();
      let list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      this._historyCache.set(cacheKey, { records: list, fetchedAt: Date.now() });
      return list;
    } catch (_) {
      try {
        const snap = await firestore()
          .collectionGroup('records')
          .where('employeeId', 'in', idsToSearch.length > 0 ? idsToSearch : [uid])
          .limit(limitCount)
          .get();
        let list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        this._historyCache.set(cacheKey, { records: list, fetchedAt: Date.now() });
        return list;
      } catch (err) {
        console.warn('[AttendanceService] getEmployeeHistory error:', err);
        return [];
      }
    }
  }

  subscribeEmployeeHistory(userOrId, limitCount = 60, callback) {
    const uid = typeof userOrId === 'object' ? userOrId?.id : userOrId;
    const empId = typeof userOrId === 'object' ? userOrId?.employeeId : null;
    const hikId = typeof userOrId === 'object' ? String(userOrId?.hikvisionId) : null;
    const idsToSearch = Array.from(new Set([uid, empId, hikId].filter(Boolean)));
    const cacheKey = idsToSearch.join('_');

    // 0ms cache return
    if (this._historyCache.has(cacheKey)) {
      callback(this._historyCache.get(cacheKey).records);
    }

    return firestore()
      .collectionGroup('records')
      .where('userId', 'in', idsToSearch.length > 0 ? idsToSearch : [uid])
      .limit(limitCount)
      .onSnapshot(
        snap => {
          let list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
          this._historyCache.set(cacheKey, { records: list, fetchedAt: Date.now() });
          callback(list);
        },
        err => {
          firestore()
            .collectionGroup('records')
            .where('employeeId', 'in', idsToSearch.length > 0 ? idsToSearch : [uid])
            .limit(limitCount)
            .get()
            .then(snap => {
              let list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
              list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
              this._historyCache.set(cacheKey, { records: list, fetchedAt: Date.now() });
              callback(list);
            })
            .catch(() => callback([]));
        },
      );
  }

  subscribeTodayRecord(userOrId, callback) {
    const dateKey = getTodayKey();
    const isObj = typeof userOrId === 'object' && userOrId !== null;
    const uid = isObj ? (userOrId?.id || userOrId?.uid) : userOrId;
    const empId = isObj ? userOrId?.employeeId : null;
    const hikId = isObj ? String(userOrId?.hikvisionId || '') : null;
    const enrollmentId = isObj ? String(userOrId?.enrollmentId || '') : null;
    const name = isObj ? userOrId?.name?.toLowerCase()?.trim() : null;

    const searchSet = new Set([uid, empId, hikId, enrollmentId].filter(Boolean));

    // 1. Instant Cache Return (0ms latency!)
    if (this._todayRecordsCache && this._todayRecordsCache[dateKey]) {
      const cachedMatch = this._todayRecordsCache[dateKey].find(data => {
        return (
          (data.userId && searchSet.has(data.userId)) ||
          (data.employeeId && searchSet.has(data.employeeId)) ||
          (data.hikvisionId && searchSet.has(String(data.hikvisionId))) ||
          searchSet.has(data.id) ||
          (name && data.employeeName?.toLowerCase()?.trim() === name)
        );
      });
      if (cachedMatch) {
        callback(cachedMatch);
      }
    }

    // 2. Real-time Firestore snapshot listener
    return attendanceRef(dateKey).onSnapshot(
      { includeMetadataChanges: false },
      snapshot => {
        if (!snapshot || snapshot.empty) {
          callback(null);
          return;
        }
        const records = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        if (!this._todayRecordsCache) this._todayRecordsCache = {};
        this._todayRecordsCache[dateKey] = records;
        this._dateRecordsCache.set(dateKey, { records, fetchedAt: Date.now() });

        const docMatch = records.find(data => {
          return (
            (data.userId && searchSet.has(data.userId)) ||
            (data.employeeId && searchSet.has(data.employeeId)) ||
            (data.hikvisionId && searchSet.has(String(data.hikvisionId))) ||
            searchSet.has(data.id) ||
            (name && data.employeeName?.toLowerCase()?.trim() === name)
          );
        });

        if (docMatch) {
          callback(docMatch);
        } else {
          callback(null);
        }
      },
      error => {
        console.warn('[AttendanceService] subscribeTodayRecord snapshot error:', error.message);
        callback(null);
      }
    );
  }

  /**
   * Summary stats for admin dashboard.
   */
  async getTodayStats() {
    const dateKey = getTodayKey();
    const snapshot = await attendanceRef(dateKey).get();
    const records = snapshot.docs.map((d) => d.data());
    return {
      total:   records.length,
      present: records.filter((r) => r.status === ATTENDANCE_STATUS.PRESENT).length,
      late:    records.filter((r) => r.status === ATTENDANCE_STATUS.LATE).length,
    };
  }

  /**
   * Return all previous-day records where the employee checked in but never
   * checked out AND has not yet submitted a missed-checkout reason.
   *
   * Sorted oldest-first so the UI always asks about the earliest missed day.
   *
   * @param {string} employeeId
   * @returns {Promise<Array<{id, dateKey, date, checkInTime, employeeName}>>}
   */
  async getMissedCheckouts(employeeId) {
    const todayKey = getTodayKey();
    try {
      const snap = await firestore()
        .collectionGroup('records')
        .where('employeeId', '==', employeeId)
        .where('checkOutTime', '==', null)
        .get();

      return snap.docs
        .map(d => {
          const data = d.data() || {};
          const parentId = d.ref?.parent?.parent?.id || '';
          return { id: d.id, dateKey: data.dateKey || data.date || parentId, ...data };
        })
        .filter(r => {
          if (r.date === todayKey) return false;           // never ask about today
          if (r.missedCheckout?.status) return false;      // already submitted/handled
          return true;
        })
        .sort((a, b) => ((a.date || a.dateKey || '').localeCompare(b.date || b.dateKey || '')));      // oldest first
    } catch (err) {
      console.warn('[AttendanceService] getMissedCheckouts error:', err.message);
      return [];
    }
  }

  /**
   * Employee submits a missed-checkout reason + claimed time.
   * The official checkOutTime stays null until admin verifies.
   *
   * @param {string} employeeId
   * @param {string} dateKey          YYYY-MM-DD of the missed day
   * @param {string} recordId         Firestore doc ID of the record
   * @param {string} reason           Free-text reason from employee
   * @param {string} claimedCheckoutTime  ISO string of the time they claim to have left
   */
  async submitMissedCheckoutReason(employeeId, dateKey, recordId, reason, claimedCheckoutTime) {
    if (typeof reason !== 'string' || reason.trim().length === 0) {
      throw new Error('Reason must be a non-empty string.');
    }
    if (reason.length > 500) {
      throw new Error('Reason must be 500 characters or less.');
    }
    if (typeof claimedCheckoutTime !== 'string' || Number.isNaN(Date.parse(claimedCheckoutTime))) {
      throw new Error('Invalid claimed checkout time format.');
    }
    const cleanReason = reason.trim();
    const submittedAt = new Date().toISOString();
    const ref = attendanceRef(dateKey).doc(recordId);

    await ref.update({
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
      const snap = await ref.get();
      const empName = snap.data()?.employeeName ?? 'Employee';
      await firestore().collection('adminAlerts').add({
        type:         'missed_checkout_reason',
        employeeId,
        employeeName: empName,
        date:         dateKey,
        message:      `${empName} submitted a missed-checkout reason for ${dateKey} — awaiting your verification`,
        createdAt:    firestore.FieldValue.serverTimestamp(),
        read:         false,
      });
    } catch (err) {
      console.warn('[AttendanceService] missed checkout alert error:', err.message);
    }

    console.log('[AttendanceService] Missed checkout reason submitted:', employeeId, dateKey);
  }

  /**
   * Admin verifies a missed-checkout claim.
   *
   * action === 'approve':
   *   - Sets checkOutTime to the employee's claimed time
   *   - Closes the last open session with that time
   *
   * action === 'reject':
   *   - Sets checkOutTime to adminOverrideTime (admin's corrected time)
   *   - Saves an optional adminRemark on the record
   *
   * @param {string} dateKey
   * @param {string} recordId
   * @param {'approve'|'reject'} action
   * @param {string} adminId
   * @param {object} opts  { adminRemark?: string, adminOverrideTime?: string (ISO) }
   */
  async adminVerifyMissedCheckout(dateKey, recordId, action, adminId, opts = {}) {
    const ref = attendanceRef(dateKey).doc(recordId);
    const snap = await ref.get();
    if (!snap.exists) throw new Error('Record not found');

    const data = snap.data();
    const verifiedAt = new Date().toISOString();

    const finalCheckoutISO = action === 'approve'
      ? data.missedCheckout?.claimedCheckoutTime
      : opts.adminOverrideTime;

    if (!finalCheckoutISO) throw new Error('No checkout time available to set');

    const finalCheckoutDate = new Date(finalCheckoutISO);

    // Close the last open session with the final time
    const sessions = data.sessions ?? [];
    const updatedSessions = sessions.length > 0
      ? sessions.map((s, idx) =>
          idx === sessions.length - 1 && !s.checkOutTime
            ? { ...s, checkOutTime: finalCheckoutISO }
            : s
        )
      : [{
          checkInTime: data.checkInTime?.toDate?.()?.toISOString() ?? finalCheckoutISO,
          checkOutTime: finalCheckoutISO,
        }];

    const missedCheckoutUpdate = {
      ...data.missedCheckout,
      status: action === 'approve' ? 'approved' : 'rejected',
      adminId,
      verifiedAt,
      ...(action === 'reject' && opts.adminOverrideTime
        ? { adminOverrideTime: opts.adminOverrideTime }
        : {}),
      ...(opts.adminRemark ? { adminRemark: opts.adminRemark } : {}),
    };

    await ref.update({
      checkOutTime:      firestore.Timestamp.fromDate(finalCheckoutDate),
      workStatus:        'offline',
      sessions:          updatedSessions,
      statusHistory:     firestore.FieldValue.arrayUnion({
        status:    'offline',
        timestamp: finalCheckoutISO,
        note:      action === 'approve' ? 'verified_by_admin' : 'corrected_by_admin',
      }),
      missedCheckout:    missedCheckoutUpdate,
      pendingVerification: firestore.FieldValue.delete(),
    });

    // Sync user profile — also writes a notification field so the employee's
    // device (which subscribes to the user document) can show an in-app alert.
    try {
      await firestore().collection('users').doc(data.employeeId).update({
        currentStatus:   'offline',
        statusUpdatedAt: firestore.FieldValue.serverTimestamp(),
        lastMissedCheckoutVerification: {
          date:        dateKey,
          action,
          adminRemark: opts.adminRemark ?? null,
          verifiedAt,
        },
      });
    } catch (_) {}

    console.log('[AttendanceService] Missed checkout verified:', action, recordId);
  }

  /**
   * Admin: fetch all records across all dates that have a pending employee
   * missed-checkout submission awaiting verification.
   *
   * @returns {Promise<Array<{id, dateKey, employeeId, employeeName, checkInTime, missedCheckout}>>}
   */
  async getPendingVerifications() {
    try {
      const snap = await firestore()
        .collectionGroup('records')
        .where('pendingVerification', '==', true)
        .get();

      return snap.docs.map(d => ({
        id:      d.id,
        dateKey: d.ref.parent.parent.id,
        ...d.data(),
      }));
    } catch (err) {
      console.warn('[AttendanceService] getPendingVerifications error:', err.message);
      return [];
    }
  }

  /**
   * Human-readable duration between two timestamps.
   */
  getDuration(checkInTime, checkOutTime) {
    if (!checkInTime) return null;
    const start = checkInTime?.toDate ? checkInTime.toDate() : new Date(checkInTime);
    const end = checkOutTime
      ? (checkOutTime?.toDate ? checkOutTime.toDate() : new Date(checkOutTime))
      : new Date();
    const mins = Math.floor((end - start) / 60000);
    if (mins < 0) return null;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  }

  /**
   * Fetch all open (no checkout) records for a given date.
   * Used by admin to preview who hasn't checked out yet.
   *
   * @param {string} dateKey  YYYY-MM-DD
   * @returns {Promise<Array<{id, employeeId, employeeName, workStatus, checkInTime}>>}
   */
  async getOpenCheckoutRecords(dateKey) {
    try {
      const snap = await attendanceRef(dateKey)
        .where('checkOutTime', '==', null)
        .get();
      return snap.docs.map(d => {
        const data = d.data();
        return {
          id:           d.id,
          employeeId:   data.employeeId,
          employeeName: data.employeeName,
          workStatus:   data.workStatus ?? 'working',
          checkInTime:  data.checkInTime,
          status:       data.status,
        };
      });
    } catch (err) {
      console.warn('[AttendanceService] getOpenCheckoutRecords error:', err.message);
      return [];
    }
  }

  /**
   * Admin force-checkout: close open records for SELECTED employees on a given date.
   * Closes only the records whose employeeId is in the provided array.
   * Sets autoCloseReason = 'admin_force_checkout'.
   *
   * @param {string}   dateKey      YYYY-MM-DD
   * @param {string[]} employeeIds  IDs of employees to force-checkout
   * @returns {Promise<{count: number, employees: Array<{employeeId, employeeName}>}>}
   */
  async adminForceCheckoutSelected(dateKey, employeeIds) {
    if (!employeeIds || employeeIds.length === 0) return { count: 0, employees: [] };

    try {
      // Firestore 'in' queries are limited to 30 items — chunk if needed
      const CHUNK = 30;
      const allDocs = [];
      for (let i = 0; i < employeeIds.length; i += CHUNK) {
        const chunk = employeeIds.slice(i, i + CHUNK);
        const snap = await attendanceRef(dateKey)
          .where('employeeId', 'in', chunk)
          .where('checkOutTime', '==', null)
          .get();
        allDocs.push(...snap.docs);
      }

      if (allDocs.length === 0) return { count: 0, employees: [] };

      const nowISO  = new Date().toISOString();
      const batch   = firestore().batch();
      const employees = [];

      for (const doc of allDocs) {
        const data = doc.data();
        const sessions = data.sessions ?? [];
        const updatedSessions = sessions.length > 0
          ? sessions.map((s, idx) =>
              idx === sessions.length - 1 && !s.checkOutTime
                ? { ...s, checkOutTime: nowISO }
                : s
            )
          : [{ checkInTime: data.checkInTime?.toDate?.()?.toISOString() ?? nowISO, checkOutTime: nowISO }];

        batch.update(doc.ref, {
          checkOutTime:    firestore.FieldValue.serverTimestamp(),
          workStatus:      'offline',
          sessions:        updatedSessions,
          statusHistory:   firestore.FieldValue.arrayUnion({ status: 'offline', timestamp: nowISO }),
          autoCloseReason: 'admin_force_checkout',
        });

        const userRef = firestore().collection(COLLECTIONS.USERS).doc(data.employeeId);
        batch.update(userRef, {
          currentStatus:   'offline',
          statusUpdatedAt: firestore.FieldValue.serverTimestamp(),
        });

        employees.push({ employeeId: data.employeeId, employeeName: data.employeeName });
      }

      await batch.commit();

      await firestore()
        .collection(COLLECTIONS.ATTENDANCE)
        .doc(dateKey)
        .set({ date: dateKey, updatedAt: firestore.FieldValue.serverTimestamp() }, { merge: true });

      console.log(`[AttendanceService] Admin force-checkout (selected): closed ${employees.length} record(s) for ${dateKey}`);
      return { count: employees.length, employees };
    } catch (err) {
      console.warn('[AttendanceService] adminForceCheckoutSelected error:', err.message);
      throw err;
    }
  }

  /**
   * Admin force-checkout: close ALL open records for a given date immediately.
   * Sets autoCloseReason = 'admin_force_checkout'.
   *
   * @param {string} dateKey  YYYY-MM-DD
   * @returns {Promise<{count: number, employees: Array<{employeeId, employeeName}>}>}
   */
  async adminForceCheckoutAll(dateKey) {
    try {
      const snap = await attendanceRef(dateKey)
        .where('checkOutTime', '==', null)
        .get();

      if (snap.empty) return { count: 0, employees: [] };

      const nowISO = new Date().toISOString();
      const employees = [];

      // Firestore batch() hard limit = 500 ops.
      // Each employee = 2 ops (attendance record + user doc) → max 250 per batch.
      const BATCH_SIZE = 250;
      const chunks = [];
      for (let i = 0; i < snap.docs.length; i += BATCH_SIZE) {
        chunks.push(snap.docs.slice(i, i + BATCH_SIZE));
      }

      for (const chunk of chunks) {
        const batch = firestore().batch();

        for (const doc of chunk) {
          const data = doc.data();
          const sessions = data.sessions ?? [];
          const updatedSessions = sessions.length > 0
            ? sessions.map((s, idx) =>
                idx === sessions.length - 1 && !s.checkOutTime
                  ? { ...s, checkOutTime: nowISO }
                  : s
              )
            : [{ checkInTime: data.checkInTime?.toDate?.()?.toISOString() ?? nowISO, checkOutTime: nowISO }];

          batch.update(doc.ref, {
            checkOutTime:    firestore.FieldValue.serverTimestamp(),
            workStatus:      'offline',
            sessions:        updatedSessions,
            statusHistory:   firestore.FieldValue.arrayUnion({ status: 'offline', timestamp: nowISO }),
            autoCloseReason: 'admin_force_checkout',
          });

          const userRef = firestore().collection(COLLECTIONS.USERS).doc(data.employeeId);
          batch.update(userRef, {
            currentStatus:   'offline',
            statusUpdatedAt: firestore.FieldValue.serverTimestamp(),
          });

          employees.push({ employeeId: data.employeeId, employeeName: data.employeeName });
        }

        await batch.commit();
      }

      await firestore()
        .collection(COLLECTIONS.ATTENDANCE)
        .doc(dateKey)
        .set({ date: dateKey, updatedAt: firestore.FieldValue.serverTimestamp() }, { merge: true });

      console.log(`[AttendanceService] Admin force-checkout: closed ${employees.length} record(s) for ${dateKey}`);
      return { count: employees.length, employees };
    } catch (err) {
      console.warn('[AttendanceService] adminForceCheckoutAll error:', err.message);
      throw err;
    }
  }


  /**
   * Fetch all checked-out records for a given date (manual + auto-closed).
   * Used by admin to review and revert any checkout.
   *
   * @param {string} dateKey  YYYY-MM-DD
   * @returns {Promise<Array<{id, employeeId, employeeName, workStatus, checkInTime, checkOutTime, autoCloseReason}>>}
   */
  async getAutoCheckedOutRecords(dateKey) {
    try {
      const snap = await attendanceRef(dateKey)
        .where('workStatus', '==', 'offline')
        .get();
      return snap.docs
        .filter(d => d.data().checkOutTime != null)
        .map(d => {
          const data = d.data();
          return {
            id:              d.id,
            employeeId:      data.employeeId,
            employeeName:    data.employeeName,
            workStatus:      data.workStatus,
            checkInTime:     data.checkInTime,
            checkOutTime:    data.checkOutTime,
            autoCloseReason: data.autoCloseReason ?? null,
            status:          data.status,
          };
        })
        .sort((a, b) => {
          const aMs = a.checkOutTime?.toDate?.()?.getTime() ?? 0;
          const bMs = b.checkOutTime?.toDate?.()?.getTime() ?? 0;
          return bMs - aMs; // most recently checked out first
        });
    } catch (err) {
      console.warn('[AttendanceService] getAutoCheckedOutRecords error:', err.message);
      return [];
    }
  }

  /**
   * Revert auto-closed attendance records back to checked-in / working state.
   * Only operates on records with autoCloseReason = 'admin_recheck' or 'admin_force_checkout'.
   *
   * @param {string}   dateKey      YYYY-MM-DD
   * @param {string[]} employeeIds  IDs of employees whose records should be restored
   * @returns {Promise<{count: number, employees: Array<{employeeId, employeeName}>}>}
   */
  async adminRevertCheckouts(dateKey, employeeIds) {
    if (!employeeIds || employeeIds.length === 0) return { count: 0, employees: [] };

    try {
      const CHUNK = 30;
      const allDocs = [];
      for (let i = 0; i < employeeIds.length; i += CHUNK) {
        const chunk = employeeIds.slice(i, i + CHUNK);
        const snap  = await attendanceRef(dateKey)
          .where('employeeId', 'in', chunk)
          .where('workStatus', '==', 'offline')
          .get();
        // Only revert records that are actually checked out
        const eligible = snap.docs.filter(d => d.data().checkOutTime != null);
        allDocs.push(...eligible);
      }

      if (allDocs.length === 0) return { count: 0, employees: [] };

      const nowISO  = new Date().toISOString();
      const batch   = firestore().batch();
      const employees = [];

      for (const doc of allDocs) {
        const data = doc.data();

        // Reopen the last session by clearing its checkOutTime
        const sessions = data.sessions ?? [];
        const revertedSessions = sessions.length > 0
          ? sessions.map((s, idx) =>
              idx === sessions.length - 1 ? { ...s, checkOutTime: null } : s
            )
          : sessions;

        batch.update(doc.ref, {
          checkOutTime:    null,
          workStatus:      'working',
          autoCloseReason: firestore.FieldValue.delete(),
          sessions:        revertedSessions,
          statusHistory:   firestore.FieldValue.arrayUnion({
            status:    'working',
            timestamp: nowISO,
            autoSet:   true,
            note:      'admin_revert',
          }),
        });

        const userRef = firestore().collection(COLLECTIONS.USERS).doc(data.employeeId);
        batch.update(userRef, {
          currentStatus:   'working',
          statusUpdatedAt: firestore.FieldValue.serverTimestamp(),
        });

        employees.push({ employeeId: data.employeeId, employeeName: data.employeeName });
      }

      await batch.commit();

      await firestore()
        .collection(COLLECTIONS.ATTENDANCE)
        .doc(dateKey)
        .set({ date: dateKey, updatedAt: firestore.FieldValue.serverTimestamp() }, { merge: true });

      console.log(`[AttendanceService] Admin revert: restored ${employees.length} record(s) for ${dateKey}`);
      return { count: employees.length, employees };
    } catch (err) {
      console.warn('[AttendanceService] adminRevertCheckouts error:', err.message);
      throw err;
    }
  }

  // In-memory cache for past attendance records { dateKey: { records: [...], fetchedAt: timestamp } }
  _dateRecordsCache = new Map();

  /**
   * Fetch all attendance records for an inclusive date range.
   * Returns { [YYYY-MM-DD]: records[] } — dates with no records get an empty array.
   * Cached for past dates to give 0ms instant load across Dashboard, Employees, and Reports.
   *
   * @param {string} startDateKey  'YYYY-MM-DD'
   * @param {string} endDateKey    'YYYY-MM-DD'
   */
  async getRecordsForDateRange(startDateKey, endDateKey) {
    const todayKey = getTodayKey();
    // Biometric device was set up on HARDWARE_START_DATE ('2026-07-27'). All dates prior are invalid.
    const effectiveStart = startDateKey < HARDWARE_START_DATE ? HARDWARE_START_DATE : startDateKey;
    const dateKeys = [];
    const cursor = new Date(effectiveStart + 'T00:00:00');
    const end    = new Date(endDateKey   + 'T00:00:00');
    
    while (cursor <= end) {
      const y = cursor.getFullYear();
      const m = String(cursor.getMonth() + 1).padStart(2, '0');
      const d = String(cursor.getDate()).padStart(2, '0');
      dateKeys.push(`${y}-${m}-${d}`);
      cursor.setDate(cursor.getDate() + 1);
    }

    const now = Date.now();
    const CACHE_TTL = 3 * 60 * 1000; // 3 minutes cache for past dates

    // Fetch in parallel, skipping future dates and using cache for recent past dates
    const results = await Promise.all(
      dateKeys.map(async (dateKey) => {
        // If date is in the future beyond today, return empty array immediately (0ms)
        if (dateKey > todayKey) {
          return { dateKey, records: [] };
        }

        // Check in-memory cache for past dates
        if (dateKey < todayKey && this._dateRecordsCache.has(dateKey)) {
          const cached = this._dateRecordsCache.get(dateKey);
          if (now - cached.fetchedAt < CACHE_TTL) {
            return { dateKey, records: cached.records };
          }
        }

        try {
          const snap = await attendanceRef(dateKey).get();
          const records = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          if (dateKey < todayKey) {
            this._dateRecordsCache.set(dateKey, { records, fetchedAt: now });
          }
          return { dateKey, records };
        } catch {
          return { dateKey, records: [] };
        }
      })
    );

    const map = {};
    results.forEach(({ dateKey, records }) => { map[dateKey] = records; });
    return map;
  }

  async resolveDeviceMismatch(record, dateKey) {
    if (!record?.employeeId || !record?.checkInDeviceId) throw new Error('Missing device info.');
    await firestore().collection('users').doc(record.employeeId).update({ authorizedDeviceId: record.checkInDeviceId });
    await firestore().collection('attendance').doc(dateKey).collection('records').doc(record.id).update({ deviceMismatch: false });
    const alerts = await firestore().collection('adminAlerts').where('employeeId', '==', record.employeeId).where('type', '==', 'device_change').where('read', '==', false).get();
    if (!alerts.empty) {
      const batch = firestore().batch();
      alerts.docs.forEach(doc => batch.update(doc.ref, { read: true }));
      await batch.commit();
    }
  }

  async updateAttendanceTimeByAdmin({ dateKey, docId, checkInTimeStr, checkOutTimeStr, adminNote }) {
    const ref = attendanceRef(dateKey).doc(docId);
    const snap = await ref.get();
    if (!snap.exists) throw new Error('Record not found');

    const checkInDate = new Date(checkInTimeStr);
    const checkOutDate = checkOutTimeStr ? new Date(checkOutTimeStr) : null;

    const updateObj = {
      checkInTime: firestore.Timestamp.fromDate(checkInDate),
      checkOutTime: checkOutDate ? firestore.Timestamp.fromDate(checkOutDate) : null,
      correctionReason: adminNote || 'Verified by Admin',
      correctedAt: firestore.FieldValue.serverTimestamp()
    };

    if (checkOutDate) {
      updateObj.workStatus = 'offline';
    }

    await ref.update(updateObj);
  }

  /** @private Fetch office settings (for admin re-check, where SettingsService may be ready) */
  async _getOfficeSettings() {
    try {
      const settings = SettingsService.getSettings();
      if (settings.endHour != null) return settings;
    } catch {}
    const defaults = { endHour: 18, endMinute: 0, minWorkHours: 8 };
    try {
      const doc = await firestore().collection('config').doc('officeSettings').get();
      return doc.exists ? { ...defaults, ...doc.data() } : defaults;
    } catch {
      return defaults;
    }
  }
}

export default new AttendanceService();
