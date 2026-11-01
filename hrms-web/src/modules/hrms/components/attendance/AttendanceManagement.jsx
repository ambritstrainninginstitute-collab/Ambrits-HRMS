import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useTodayKey } from '../../hooks/useTodayKey';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  format,
  parseISO,
  eachDayOfInterval,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfDay,
  endOfDay,
  isSameDay,
  subDays,
} from 'date-fns';
import { collection, getDocs, onSnapshot, query, where, doc, updateDoc, setDoc } from 'firebase/firestore';
import { ref as dbRef, onValue, off } from 'firebase/database';
import { firestore, database } from '../../../../config/firebase';
import { COLLECTIONS } from '../../../../config/constants';
import AttendanceService, { computeWorkBreak, fmtMins, getTodayKey } from '../../../../services/AttendanceService';
import SettingsService from '../../../../services/SettingsService';
import { getDynamicHolidayDetails } from '../../services/HrmsHolidayService';
import { exportAttendanceWorkbook } from '../../../../utils/attendanceExcelExport';
import { isInactiveEmployee, isOwnerAccount, OWNER, isExcludedAccount, normalizeEmployeeData, getEmployeeIdentityTokens, areEmployeesSamePerson, computeAttendanceState } from '../../services/hrmsAccountUtils';
import { pushMonthlyAttendanceToAms } from '../../services/AmsAttendancePushService';
import { isLateBeyondGrace } from '../../services/attendanceRules';
import {
  initialShifts,
  initialBiometricDevices,
  initialCorrections,
} from '../../mockData';
import HrmsIcon from '../common/HrmsIcon';
import EmployeeAttendanceModal from './EmployeeAttendanceModal';
import EditAttendanceTimeModal from '../../../../components/admin/EditAttendanceTimeModal';
import ScheduleEditor from '../../../../components/organisms/ScheduleEditor';
import '../../../../screens/admin/AdminDashboard.css';
import '../../../../screens/admin/RequestsScreen.css';

/* ── Theme Constants (Matching AdminDashboard.jsx) ────────── */
const D = {
  bg: '#F6F5F1', bgAlt: '#EFEDE6', card: '#FFFFFF',
  ink: '#0E0E10', ink2: '#3A3A40', ink3: '#7A7A82',
  line: '#E2DFD7', cardLine: '#ECEAE3',
  green: '#2BA974', greenSoft: '#E5F2EC',
  orange: '#E8763B', orangeSoft: '#FAEBDD',
  blue: '#2463EB', blueSoft: '#E6EBF8',
  violet: '#6845CC', violetSoft: '#EAE5F5',
  gray: '#A1A1AA', graySoft: '#F4F4F5',
  red: '#DC2626', redSoft: '#FEE2E2',
  teal: '#14b8a6', tealSoft: '#ccfbf1',
  purple: '#8B5CF6', purpleSoft: '#F3E8FF',
};

const toneFor = (record) => {
  if (record.isOffDay) return { color: D.purple, soft: D.purpleSoft, label: 'OFF / WEEKEND' };
  if (record.workStatus === 'on_leave' || record.status === 'leave') return { color: D.gray, soft: D.graySoft, label: 'LEAVE' };
  if (record.status === 'absent' || record.workStatus === 'absent' || (!record.checkInTime && !record.inTimeStr)) return { color: D.ink3, soft: D.bgAlt, label: 'NOT PUNCHED' };
  if (record.checkOutTime || record.checkOutTimeMs) return { color: D.red, soft: D.redSoft, label: 'LEFT' };
  if (record.workStatus === 'on_break' || record.workStatus === 'break') return { color: D.blue, soft: D.blueSoft, label: 'BREAK' };
  if (record.workStatus === 'client_visit') return { color: D.violet, soft: D.violetSoft, label: 'FIELD' };
  if (record.workStatus === 'overtime') return { color: D.red, soft: D.redSoft, label: 'OT' };
  if (record.isWFH) return { color: D.teal, soft: D.tealSoft, label: 'WFH' };
  if (record.status === 'late') return { color: D.orange, soft: D.orangeSoft, label: record.lateFormatted ? `LATE (${record.lateFormatted.toUpperCase()})` : 'LATE' };
  return { color: D.green, soft: D.greenSoft, label: 'WORKING' };
};

const FILTER_OPTIONS = [
  { key: 'all', label: 'All' },
  { key: 'working', label: 'Working' },
  { key: 'wfh', label: 'WFH' },
  { key: 'on_break', label: 'On Break' },
  { key: 'client_visit', label: 'Client Visit' },
  { key: 'on_leave', label: 'On Leave' },
  { key: 'left', label: 'Left' },
  { key: 'off', label: 'Off / Weekend' },
];

/* ── helpers ─────────────────────────────────────────────────── */

/**
 * Minutes an employee is actually expected to work in a day, from their own
 * schedule (shift end − shift start − unpaid break), falling back to the
 * configured minWorkHours and finally 8h. Overtime is measured against this,
 * never against a hardcoded 480, or a 9-hour shift reports 56m of phantom OT
 * the moment someone works their normal day.
 */
function expectedWorkMinutes(emp, refDate = new Date()) {
  const conf = SettingsService.getSettingsForUser(emp, refDate);
  const startMins = (conf.startHour ?? 9) * 60 + (conf.startMinute ?? 0);
  const endMins = (conf.endHour ?? 18) * 60 + (conf.endMinute ?? 0);
  const span = endMins - startMins;
  if (span > 0) {
    const unpaidBreak = conf.breakMinutes ?? conf.unpaidBreakMinutes ?? 0;
    return Math.max(0, span - unpaidBreak);
  }
  return Math.round((conf.minWorkHours ?? 8) * 60);
}

function getSalaryCycle(salaryDay = 10, refDate = new Date()) {
  const cutoff = Number(salaryDay) || 10;
  // 11th of previous month to 10th of this month
  const start = new Date(refDate.getFullYear(), refDate.getMonth() - 1, cutoff + 1, 0, 0, 0, 0);
  const end = new Date(refDate.getFullYear(), refDate.getMonth(), cutoff, 23, 59, 59, 999);
  return { start, end };
}

const toMinutes = (hhmm) => {
  if (!hhmm || typeof hhmm !== 'string' || !hhmm.includes(':')) return null;
  const parts = hhmm.split(':').map(Number);
  if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return null;
  return parts[0] * 60 + parts[1];
};

const fmt12h = (hhmm) => {
  if (!hhmm || typeof hhmm !== 'string' || !hhmm.includes(':')) return '—';
  const parts = hhmm.split(':').map(Number);
  if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return '—';
  const h = parts[0];
  const m = parts[1];
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
};

function formatTime(val) {
  if (!val) return '--:--';
  let d;
  if (val?.toDate && typeof val.toDate === 'function') {
    d = val.toDate();
  } else if (typeof val === 'number') {
    d = new Date(val);
  } else if (val?.seconds !== undefined) {
    d = new Date(val.seconds * 1000);
  } else if (typeof val === 'string') {
    if (val.includes(':') && val.length <= 8) return fmt12h(val);
    d = new Date(val);
  } else {
    d = new Date(val);
  }
  return (d && !isNaN(d.getTime())) ? format(d, 'hh:mm a') : '--:--';
}

function formatTimeStr(t) {
  return formatTime(t);
}

const STATUS_TONE = {
  Present: 'att-st-present',
  Late: 'att-st-late',
  'On Leave': 'att-st-leave',
  Absent: 'att-st-absent',
  'Half Day': 'att-st-half',
  'Off Day': 'badge-draft',
  Sunday: 'badge-draft',
  Holiday: 'att-st-holiday',
};

// 'HH:mm' of an ISO string (ESS correction requests); anything else -> null.
const hhmm = (v) => (typeof v === 'string' && v.includes('T') && !isNaN(new Date(v)) ? format(new Date(v), 'HH:mm') : null);

const SECTION_TABS = [
  { id: 'today', label: "Today's Attendance", icon: 'clock' },
  { id: 'employees', label: 'Staff Directory & Calendar', icon: 'users' },
  { id: 'reports', label: 'Reports & Register Export', icon: 'fileText' },
  { id: 'requests', label: 'Requests & Regularizations', icon: 'checkSquare' },
  { id: 'settings', label: 'Shifts & Biometric Hardware', icon: 'settings' },
  { id: 'messages', label: 'Broadcast Announcements', icon: 'bell' },
];

/**
 * AttendanceManagement — Full Real-time Attendance & Time Module.
 * Exact 6-section administrative structure matching legacy Attendance App:
 *   1. Today's Attendance: Live biometric pulse, Hero Beacon Box, Ring Chart, 7-Day Pulse, Filter Chips & Card/Table feed
 *   2. Employees: Real faculty roster, today status & 90-day calendar history drilldown
 *   3. Reports: Date-range attendance register, filters & multi-tab Excel/CSV export
 *   4. Requests: Real-time regularization and leave approvals queue
 *   5. Settings: Shift rules, biometric devices & locked config
 *   6. Messages: Real-time RTDB broadcast announcements feed
 */
const nowKey = () => (getTodayKey ? getTodayKey() : format(new Date(), 'yyyy-MM-dd'));
const EMPTY_RECORDS = []; // stable identity, so a memo keyed on it does not recompute every render

export default function AttendanceManagement({
  registerDate,
  employees = [],
}) {
  const [section, setSection] = useState('today');
  const [selectedEmpForModal, setSelectedEmpForModal] = useState(null);
  const [selectedEmpForSchedule, setSelectedEmpForSchedule] = useState(null);
  // Missed-punch / correction requests — live from adminAlerts, written by the
  // scheduled midnight auto-checkout Cloud Function (type: 'forgot_checkout')
  // and by employees self-reporting a missed checkout (type: 'missed_checkout_reason').
  const [corrections, setCorrections] = useState([]);
  const [editingCorrection, setEditingCorrection] = useState(null);

  useEffect(() => {
    // Ask the database for only these two types. The old query read EVERY alert on each open
    // (48k junk alerts = ~48k billed reads per page open). No orderBy -> no composite index needed.
    const q = query(collection(firestore, 'adminAlerts'), where('type', 'in', ['forgot_checkout', 'missed_checkout_reason']));
    const ms = (v) => v?.toMillis?.() ?? (v ? new Date(v).getTime() : 0);
    const unsub = onSnapshot(q, (snap) => {
      const rows = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .map((r) => ({ ...r, status: r.resolvedStatus || (r.read ? 'Approved' : 'Pending') })) // alerts have no status field; the Requests tab, counters and buttons key off it
        .sort((a, b) => ms(b.createdAt) - ms(a.createdAt));
      setCorrections(rows);
    }, (err) => console.warn('[AttendanceManagement] adminAlerts snapshot:', err.message));
    return () => unsub();
  }, []);
  // Live shifts from hrms_shifts — seeds from initialShifts if collection is empty.
  const [liveShifts, setLiveShifts] = useState([]);
  useEffect(() => {
    let alive = true;
    let seeded = false;
    const unsub = onSnapshot(collection(firestore, 'hrms_shifts'), async (snap) => {
      if (!alive) return;
      setLiveShifts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      if (snap.empty && !seeded) {
        seeded = true;
        try {
          await Promise.all(initialShifts.map((s) => setDoc(doc(firestore, 'hrms_shifts', s.id), s)));
        } catch (err) {
          if (alive) console.warn('[AttendanceManagement] shifts seed failed:', err.message);
        }
      }
    }, (err) => { if (alive) console.warn('[AttendanceManagement] shifts snapshot:', err.message); });
    return () => { alive = false; unsub(); };
  }, []);

  const [requestSubTab, setRequestSubTab] = useState('regularizations'); // 'regularizations' | 'leaves'
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'

  // ── Date Range Controls (same as Report Section) ──
  const [dateRangeType, setDateRangeType] = useState('today'); // 'today' | 'this_week' | 'this_month' | 'salary_cycle' | 'custom'
  const [cycleMonthOffset, setCycleMonthOffset] = useState(0);
  const [startDate, setStartDate] = useState(() => (registerDate ? parseISO(registerDate) : startOfDay(new Date())));
  const [endDate, setEndDate] = useState(() => (registerDate ? parseISO(registerDate) : endOfDay(new Date())));

  // Synchronize when registerDate changes from external portal header. A changed header date
  // is an explicit choice of one day, so it wins even after a custom range was picked here.
  const prevRegisterDate = useRef(registerDate);
  useEffect(() => {
    if (!registerDate) return;
    const changed = prevRegisterDate.current !== registerDate;
    prevRegisterDate.current = registerDate;
    if (!changed && dateRangeType !== 'today') return;
    const d = parseISO(registerDate);
    if (isNaN(d.getTime())) return;
    setStartDate(startOfDay(d));
    setEndDate(endOfDay(d));
    if (dateRangeType !== 'today') setDateRangeType('today');
  }, [registerDate, dateRangeType]);

  const handleRangeChange = (type) => {
    setDateRangeType(type);
    const now = new Date();
    if (type === 'today') {
      setStartDate(startOfDay(now));
      setEndDate(endOfDay(now));
    } else if (type === 'this_week') {
      setStartDate(startOfWeek(now, { weekStartsOn: 1 }));
      setEndDate(endOfDay(now));
    } else if (type === 'this_month') {
      setStartDate(startOfMonth(now));
      setEndDate(endOfDay(now));
    } else if (type === 'salary_cycle') {
      setCycleMonthOffset(0);
      const cycle = getSalaryCycle(10, now);
      setStartDate(cycle.start);
      setEndDate(cycle.end);
    }
  };

  // ── Dynamic Holiday Sync ──
  const [holidayRev, setHolidayRev] = useState(0);
  useEffect(() => {
    const onHolidays = () => setHolidayRev((r) => r + 1);
    window.addEventListener('ambrits_holidays_updated', onHolidays);
    return () => window.removeEventListener('ambrits_holidays_updated', onHolidays);
  }, []);

  // ── Live Employees Source: deduplicated real employees ──
  const [internalEmps, setInternalEmps] = useState([]);
  useEffect(() => {
    if (!employees || employees.length === 0) {
      getDocs(collection(firestore, COLLECTIONS.USERS))
        .then((snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          if (list.length > 0) setInternalEmps(list);
        })
        .catch((err) => console.error('[Attendance] users fallback read failed:', err.code || err.message));
    }
  }, [employees]);

  const allEmployees = useMemo(() => {
    const src = (employees && employees.length > 0) ? employees : (internalEmps.length > 0 ? internalEmps : []);
    const uniqueMap = new Map();

    const isExcluded = (emp) => isExcludedAccount(emp);

    (src || []).forEach((emp) => {
      if (isExcluded(emp)) return;
      // Relieved/Withdrawn staff still exist in the roster for payroll/audit
      // history, but must not show up as "not punched" staff to check in
      // today — Reports and HR Dashboard already apply this same guard.
      if (isInactiveEmployee(emp)) return;
      const norm = normalizeEmployeeData(emp);
      const isOwner = isOwnerAccount(emp) || isOwnerAccount(norm);
      const canonicalEid = isOwner ? OWNER.employeeId : (norm.employeeId || emp.employeeId || emp.id);
      const targetId = isOwner ? OWNER.uid : (emp.attendanceUid || emp.id || canonicalEid);

      if (!uniqueMap.has(canonicalEid)) {
        uniqueMap.set(canonicalEid, {
          id: targetId,
          uid: targetId,
          attendanceUid: targetId,
          rawId: emp.id,
          employeeId: canonicalEid,
          rawEmployeeId: emp.employeeId || emp.id,
          name: isOwner ? OWNER.name : (norm.name || emp.name || emp.displayName || 'Faculty Member'),
          department: isOwner ? OWNER.department : (norm.department || emp.department || 'Academic Faculty'),
          role: isOwner ? 'admin' : (norm.role || emp.role || emp.jobTitle || emp.designation || 'Faculty Trainer'),
          designation: isOwner ? OWNER.designation : (emp.designation || 'Faculty Trainer'),
          workSchedule: emp.workSchedule || { shiftName: '09:00 - 18:00' },
          email: isOwner ? OWNER.email : (emp.email || ''),
          phone: isOwner ? (emp.phone || OWNER.phone) : (emp.phone || emp.phoneNumber || ''),
          avatar: emp.avatar || emp.photoURL || null,
          hikvisionId: isOwner ? OWNER.hikvisionId : ((emp.hikvisionId && String(emp.hikvisionId).length <= 5) ? String(emp.hikvisionId) : (norm.hikvisionId || '')),
          createdAt: emp.createdAt || null,
          joiningDate: emp.joiningDate || emp.joinDate || null,
        });
      }
    });

    return Array.from(uniqueMap.values()).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [employees, internalEmps]);

  const navigate = useNavigate();
  const location = useLocation();

  // ── URL-driven 90-Day Calendar Modal: syncs with /hrms/attendance/:empId or ?emp=AMB-001 ──
  const attendancePathMatch = location.pathname.match(/\/hrms\/attendance\/?([^\/?#]+)?/i);
  const pathEmpId = attendancePathMatch?.[1] ? decodeURIComponent(attendancePathMatch[1]) : null;
  const searchParams = new URLSearchParams(location.search);
  const queryEmpId = searchParams.get('emp') || searchParams.get('employee');
  const targetEmpId = pathEmpId || queryEmpId;

  useEffect(() => {
    if (targetEmpId && allEmployees.length > 0) {
      const match = allEmployees.find(
        (e) =>
          String(e.employeeId || '').toLowerCase() === targetEmpId.toLowerCase() ||
          String(e.id || '').toLowerCase() === targetEmpId.toLowerCase() ||
          String(e.hikvisionId || '').toLowerCase() === targetEmpId.toLowerCase()
      );
      if (match) {
        setSelectedEmpForModal(match);
      }
    } else if (!targetEmpId && selectedEmpForModal) {
      setSelectedEmpForModal(null);
    }
  }, [targetEmpId, allEmployees]);

  // ── Today's Live Biometric Records (Exact match to AdminDashboard.jsx) ──
  // Rolls over at midnight; computed once at mount, a tab left open overnight kept showing yesterday as "today".
  const todayKey = useTodayKey(nowKey);
  const [todayRecords, setTodayRecords] = useState(() => {
    try {
      const cached = AttendanceService.getCachedRecords ? AttendanceService.getCachedRecords(todayKey) : null;
      if (Array.isArray(cached) && cached.length > 0) return cached;
    } catch {}
    return [];
  });

  // Real-time subscription to today's date in Firestore
  const subscribedKey = useRef(todayKey);
  useEffect(() => {
    // New day: the subscription below ignores empty snapshots, so without this yesterday's rows would
    // stay on screen as "today" until the first punch arrived.
    if (subscribedKey.current !== todayKey) { subscribedKey.current = todayKey; setTodayRecords([]); }
    let unsub = () => {};
    try {
      unsub = AttendanceService.subscribeToDate(
        todayKey,
        (data) => {
          if (Array.isArray(data) && data.length > 0) {
            setTodayRecords(data);
          }
        },
        (err) => {
          console.warn('[AttendanceManagement] subscribeToDate error:', err?.message || err);
        }
      );
    } catch (e) {
      console.warn('[AttendanceManagement] subscribe catch:', e);
    }
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [todayKey]);

  // ── Real attendance records loading across [startDate, endDate] ──
  const [recordsMap, setRecordsMap] = useState({});
  // The day the main "Today" view shows: the header date when one is set, else today. Until now this view was
  // hard-wired to today, so changing the date did nothing here.
  const viewKey = /^\d{4}-\d{2}-\d{2}$/.test(registerDate || '') ? registerDate : todayKey;
  const isViewingToday = viewKey === todayKey;
  const viewRecords = isViewingToday ? todayRecords : (recordsMap[viewKey] || EMPTY_RECORDS);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchRange = async () => {
      const startKey = format(startDate, 'yyyy-MM-dd');
      const endKey = format(endDate, 'yyyy-MM-dd');

      const cached = AttendanceService.getCachedRecordsInRange ? AttendanceService.getCachedRecordsInRange(startKey, endKey) : null;
      if (cached && Object.keys(cached).length > 0) {
        setRecordsMap(cached);
      } else {
        setRecordsMap({}); // else the KPI chips keep showing the previous date's numbers while this one loads
        setLoading(true);
      }

      try {
        const map = await AttendanceService.getRecordsInRange(startKey, endKey);
        if (active) {
          setRecordsMap(map || {});
        }
      } catch (err) {
        console.warn('[AttendanceManagement] getRecordsInRange error:', err);
        if (active) {
          setRecordsMap({});
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchRange();
    return () => { active = false; };
  }, [startDate, endDate]);

  // ── Live Leave Requests (subscription — new approvals reflect without reload) ──
  const [liveLeaves, setLiveLeaves] = useState([]);
  useEffect(() => {
    const unsub = onSnapshot(
      collection(firestore, 'leaveRequests'),
      (snap) => setLiveLeaves(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => {}
    );
    return () => unsub();
  }, []);

  // ── Aggregate Attendance Stats per Employee across the range ──
  const employeeStats = useMemo(() => {
    const stats = {};
    const empTokenMap = new Map();

    allEmployees.forEach((emp) => {
      const tokens = getEmployeeIdentityTokens(emp);
      empTokenMap.set(emp.id, tokens);
      const st = {
        emp,
        records: [],
        totalPresent: 0,
        totalLate: 0,
        totalAbsent: 0,
        totalLeave: 0,
        totalWorkedMins: 0,
        dateMap: {},
      };
      stats[emp.id] = st;
    });

    const daysArr = eachDayOfInterval({ start: startDate, end: endDate });

    allEmployees.forEach((emp) => {
      const st = stats[emp.id];
      const tokens = empTokenMap.get(emp.id);
      daysArr.forEach((dayObj) => {
        const dk = format(dayObj, 'yyyy-MM-dd');
        const dailyRecords = recordsMap[dk] || [];

        const rec = dailyRecords.find((r) => tokens ? tokens.matchesRecord(r) : false);

        if (rec) {
          const { workMins, breakMins } = computeWorkBreak(rec);
          if (!st.dateMap[dk]) {
            const statusNorm = (rec.status || 'present').toLowerCase();
            // Re-derive lateness against the grace period: the biometric feed
            // flags any punch past shift start as 'late', so an 08:07 arrival
            // on an 08:00 shift with 15m grace must not count as late here.
            const isLate = statusNorm === 'late' && isLateBeyondGrace(emp, rec, dk, dayObj);
            const isPresent = statusNorm === 'present' || (statusNorm === 'late' && !isLate);
            const isLeave = statusNorm === 'leave' || statusNorm === 'approved leave';
            const isHalfDayLate = isLate && Boolean(emp.lateCutsHalfDay);

            if (isLate) st.totalLate++;
            else if (isPresent) st.totalPresent++;
            else if (isLeave) st.totalLeave++;
            if (isHalfDayLate) st.totalHalfDayLate = (st.totalHalfDayLate || 0) + 1;

            const recItem = {
              dateKey: dk,
              date: dk,
              ...rec,
              workMins,
              breakMins,
              status: isHalfDayLate ? 'Half Day (Late)' : isLate ? 'Late' : isPresent ? 'Present' : isLeave ? 'On Leave' : rec.status || 'Present',
            };
            st.records.push(recItem);
            st.dateMap[dk] = recItem;
            st.totalWorkedMins += workMins;
          }
        } else {
          // Check if employee has approved leave on this date
          const hasLeave = liveLeaves.some((l) => {
            const matchesEmp =
              l.employeeId === emp.employeeId ||
              l.employeeId === emp.id ||
              l.userId === emp.id ||
              (l.name && l.name.toLowerCase().trim() === emp.name.toLowerCase().trim());
            if (!matchesEmp) return false;
            const from = l.startDate || l.fromDate || l.date;
            const to = l.endDate || l.toDate || from;
            return dk >= from && dk <= to && (l.status === 'Approved' || l.status === 'approved');
          });

          const isSunday = dayObj.getDay() === 0;
          const isWorkingDay = SettingsService.isEmployeeWorkingOnDate(emp, dayObj);
          const holidayDetails = getDynamicHolidayDetails(dk);

          if (hasLeave) {
            st.totalLeave++;
            const leaveRec = {
              dateKey: dk,
              date: dk,
              status: 'On Leave',
              workMins: 0,
              breakMins: 0,
              checkInTime: null,
              checkOutTime: null,
              source: 'Approved Leave',
            };
            st.records.push(leaveRec);
            st.dateMap[dk] = leaveRec;
          } else if (holidayDetails) {
            const holRec = {
              dateKey: dk,
              date: dk,
              status: 'Holiday',
              holidayName: holidayDetails.name,
              workMins: 0,
              breakMins: 0,
              checkInTime: null,
              checkOutTime: null,
              isOffDay: true,
              isHoliday: true,
            };
            st.records.push(holRec);
            st.dateMap[dk] = holRec;
          } else if (!isWorkingDay) {
            const offRec = {
              dateKey: dk,
              date: dk,
              status: isSunday ? 'Sunday' : 'Off Day',
              workMins: 0,
              breakMins: 0,
              checkInTime: null,
              checkOutTime: null,
              isOffDay: true,
            };
            st.records.push(offRec);
            st.dateMap[dk] = offRec;
          } else {
            st.totalAbsent++;
            const absRec = {
              dateKey: dk,
              date: dk,
              status: 'Absent',
              workMins: 0,
              breakMins: 0,
              checkInTime: null,
              checkOutTime: null,
              isSyntheticAbsent: true,
            };
            st.records.push(absRec);
            st.dateMap[dk] = absRec;
          }
        }
      });
    });

    return Object.values(stats);
  }, [allEmployees, recordsMap, liveLeaves, startDate, endDate, holidayRev]);

  // ── Filters & Search ──
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'present' | 'late' | 'absent' | 'leave'

  const availableDepts = useMemo(() => {
    // 'All' is pinned first — a plain .sort() alphabetises it into the middle
    // (e.g. after 'Academic Faculty'), which hides the default option.
    const s = new Set();
    allEmployees.forEach((e) => { if (e.department) s.add(e.department); });
    return ['All', ...Array.from(s).sort()];
  }, [allEmployees]);

  const filteredStats = useMemo(() => {
    return employeeStats.filter((st) => {
      const emp = st.emp;
      if (selectedDept !== 'All' && emp.department !== selectedDept) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = (emp.name || '').toLowerCase().includes(q);
        const matchesId = (emp.employeeId || '').toLowerCase().includes(q);
        const matchesDept = (emp.department || '').toLowerCase().includes(q);
        if (!matchesName && !matchesId && !matchesDept) return false;
      }
      if (activeFilter === 'present') return st.totalPresent > 0;
      if (activeFilter === 'late') return st.totalLate > 0;
      if (activeFilter === 'absent') return st.totalAbsent > 0;
      if (activeFilter === 'leave') return st.totalLeave > 0;
      return true;
    });
  }, [employeeStats, selectedDept, searchQuery, activeFilter]);

  const isSingleDay = useMemo(
    () => format(startDate, 'yyyy-MM-dd') === format(endDate, 'yyyy-MM-dd'),
    [startDate, endDate]
  );
  const singleDateKey = format(startDate, 'yyyy-MM-dd');

  // ── Live KPIs computed across all real employees ──
  const kpis = useMemo(() => {
    const totalEmps = allEmployees.length || 1;
    let presentCount = 0;
    let lateCount = 0;
    let absentCount = 0;
    let leaveCount = 0;
    let totalWorkedMins = 0;
    let totalCheckins = 0;
    let missingPunches = 0;

    if (isSingleDay) {
      employeeStats.forEach((st) => {
        const rec = st.dateMap[singleDateKey];
        if (rec) {
          if (rec.status === 'Present') { presentCount++; totalCheckins++; }
          else if (rec.status === 'Late') { lateCount++; totalCheckins++; }
          else if (rec.status === 'On Leave') { leaveCount++; }
          else if (rec.status === 'Absent') { absentCount++; missingPunches++; }
          totalWorkedMins += rec.workMins || 0;
          if ((rec.status === 'Present' || rec.status === 'Late') && !rec.checkOutTime) {
            missingPunches++;
          }
        }
      });
    } else {
      employeeStats.forEach((st) => {
        presentCount += st.totalPresent;
        lateCount += st.totalLate;
        absentCount += st.totalAbsent;
        leaveCount += st.totalLeave;
        totalWorkedMins += st.totalWorkedMins;
        totalCheckins += st.totalPresent + st.totalLate;
      });
    }

    const workingDaysCount = presentCount + lateCount + absentCount + leaveCount;
    const rate = workingDaysCount > 0 ? Math.round((totalCheckins / workingDaysCount) * 100) : 0;
    const avgMins = totalCheckins > 0 ? Math.round(totalWorkedMins / totalCheckins) : 0;
    const overtimeTotal = employeeStats.reduce((sum, st) => {
      const expected = expectedWorkMinutes(st.emp);
      return sum + st.records.reduce((dSum, r) => dSum + Math.max(0, (r.workMins || 0) - expected), 0);
    }, 0);

    const pendingCorrections = corrections.filter((c) => c.status === 'Pending').length;

    return {
      strength: isSingleDay ? `${presentCount + lateCount}/${totalEmps}` : `${totalCheckins} check-ins`,
      strengthSub: `${presentCount} present · ${lateCount} late (${rate}%)`,
      onLeaveStr: isSingleDay ? `${absentCount + leaveCount}` : `${absentCount + leaveCount} total`,
      onLeaveSub: `${leaveCount} on leave · ${absentCount} absent`,
      exceptions: `${missingPunches + lateCount + pendingCorrections}`,
      exceptionsSub: `${missingPunches} missing punches · ${lateCount} late`,
      avgWorked: fmtMins(avgMins),
      overtimeSub: `${fmtMins(overtimeTotal)} overtime logged`,
      pendingCorrections,
    };
  }, [employeeStats, allEmployees, isSingleDay, singleDateKey, corrections]);

  // Live biometric device cards: static device metadata + live punch counts from today's records.
  const liveDeviceCards = useMemo(() => {
    const punchCount = todayRecords.filter((r) => r.checkInTimeMs || r.checkInTime).length;
    const latestMs = todayRecords.reduce((m, r) => Math.max(m, r.checkInTimeMs || 0), 0);
    return initialBiometricDevices.map((dev) => ({
      ...dev,
      punchesToday: punchCount,
      lastSync: latestMs > 0 ? new Date(latestMs).toISOString() : new Date().toISOString(),
      status: 'Online',
    }));
  }, [todayRecords]);
  const devicesOnline = liveDeviceCards.filter((d) => d.status === 'Online').length === liveDeviceCards.length;

  // ── AMS Attendance Sync State & Handler ──
  const [syncingAms, setSyncingAms] = useState(false);
  const [syncProgress, setSyncProgress] = useState(null);
  const [syncResult, setSyncResult] = useState(null);

  const handleSyncAms = async () => {
    if (allEmployees.length === 0) {
      alert('No employees loaded to sync.');
      return;
    }
    const targetDate = startDate || new Date();
    const year = targetDate.getFullYear();
    const month = targetDate.getMonth() + 1;
    const monthKey = `${year}-${String(month).padStart(2, '0')}`;

    const confirmMsg = `Sync attendance metrics for ${allEmployees.length} staff members to AMS (ambrits-training-hub) for month ${monthKey}?`;
    if (!window.confirm(confirmMsg)) return;

    try {
      setSyncingAms(true);
      setSyncProgress({ current: 0, total: allEmployees.length, name: 'Starting sync...' });
      setSyncResult(null);

      const res = await pushMonthlyAttendanceToAms(
        allEmployees,
        year,
        month,
        (current, total, name) => {
          setSyncProgress({ current, total, name });
        }
      );

      setSyncResult(res);
      alert(`AMS Sync complete for ${monthKey}!\nSynced: ${res.synced}\nSkipped: ${res.skipped}\nErrors: ${res.errors.length}`);
    } catch (err) {
      console.error('[AttendanceManagement] AMS Sync failed:', err);
      alert('AMS Sync failed: ' + (err?.message || err));
    } finally {
      setSyncingAms(false);
      setSyncProgress(null);
    }
  };

  // ── Export Handlers ──
  const handleExportExcel = async () => {
    try {
      setExporting(true);
      await exportAttendanceWorkbook({
        employeeStats: filteredStats,
        startDate,
        endDate,
        dateRangeType,
        selectedEmployeeId: 'all',
        customTitle: 'Ambrits Institute — Attendance Register Report',
      });
    } catch (err) {
      alert(err.message || 'Failed to export attendance workbook.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportCsv = () => {
    let csv = '';
    if (isSingleDay) {
      csv = 'Employee ID,Name,Department,Shift,In Time,Out Time,Break,Worked,Status,Source\n';
      filteredStats.forEach((st) => {
        const emp = st.emp;
        const rec = st.dateMap[singleDateKey] || {};
        const inStr = rec.checkInTime ? formatTimeStr(rec.checkInTime) : '—';
        const outStr = rec.checkOutTime ? formatTimeStr(rec.checkOutTime) : '—';
        const workedStr = fmtMins(rec.workMins);
        const breakStr = rec.breakMins ? `${rec.breakMins}m` : '—';
        const shiftStr = emp.workSchedule?.shiftName || '09:00 - 18:00';
        const row = [emp.employeeId, emp.name, emp.department, shiftStr, inStr, outStr, breakStr, workedStr, rec.status || 'Absent', rec.source || (rec.checkInTime ? 'Biometric' : '—')];
        csv += row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',') + '\n';
      });
    } else {
      csv = 'Employee ID,Name,Department,Scheduled Days,Present,Late,Absent,Leave,Avg Worked/Day,Total Worked,Rate %\n';
      filteredStats.forEach((st) => {
        const emp = st.emp;
        const attended = st.totalPresent + st.totalLate;
        const scheduled = st.records.length;
        const rate = scheduled > 0 ? Math.round((attended / scheduled) * 100) : 0;
        const avgStr = attended > 0 ? fmtMins(Math.round(st.totalWorkedMins / attended)) : '—';
        const totalStr = fmtMins(st.totalWorkedMins);
        const row = [emp.employeeId, emp.name, emp.department, scheduled, st.totalPresent, st.totalLate, st.totalAbsent, st.totalLeave, avgStr, totalStr, `${rate}%`];
        csv += row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',') + '\n';
      });
    }
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_${format(startDate, 'yyyyMMdd')}_${format(endDate, 'yyyyMMdd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenHistory = (emp) => {
    setSelectedEmpForModal(emp);
    const empId = emp?.employeeId || emp?.id;
    if (empId) {
      navigate(`/hrms/attendance/${encodeURIComponent(empId)}${location.search}`, { replace: false });
    }
  };

  const handleCloseHistoryModal = () => {
    setSelectedEmpForModal(null);
    navigate(`/hrms/attendance${location.search}`, { replace: false });
  };

  // ── Today's Attendance Analytics & Breakdown (Matching AdminDashboard.jsx) ──
  const isCheckedOut = (r) => !!r?.checkOutTime || !!r?.checkOutTimeMs || !!r?.outTimeStr;
  const isLate = (r) => (r?.status || '').toLowerCase() === 'late';
  const isLeave = (r) => (r?.status || '').toLowerCase() === 'leave' || r?.workStatus === 'on_leave';

  // Today Records List mapped strictly to real faculty members
  // The viewed day's per-employee list (today unless the header date says otherwise).
  const todayRecordsList = useMemo(() => {
    return allEmployees.map((emp) => {
      const tokens = getEmployeeIdentityTokens(emp);
      const rec = viewRecords.find((r) => tokens.matchesRecord(r));
      const rawStatus = (rec?.status || '').toLowerCase();
      const isOut = rec ? isCheckedOut(rec) : false;
      let workStatus = rec?.workStatus || (rec ? 'working' : 'absent');
      if (isOut) workStatus = 'left';

      const hasLeave = liveLeaves.some((l) => {
        const lId = l.employeeId || l.userId;
        return (lId === emp.employeeId || lId === emp.id) && (l.status || '').toLowerCase() === 'approved' && l.fromDate <= viewKey && l.toDate >= viewKey;
      });
      if (hasLeave) workStatus = 'on_leave';

      // Shared with HR Dashboard & Executive Dashboard so all three always agree.
      const sharedState = computeAttendanceState(rec, hasLeave);
      const computedStatus = sharedState === 'on_leave' ? 'leave' : sharedState;
      const inTimeFormatted = (rec?.checkInTime || rec?.checkInTimeMs || rec?.inTimeStr)
        ? formatTime(rec?.checkInTime || rec?.checkInTimeMs || (rec?.inTimeStr ? `${viewKey}T${rec.inTimeStr}` : null))
        : '—';

      // Late is decided against the configured grace period, not the raw
      // shift start: arriving 8:07 on an 08:00 shift with 15m grace is on
      // time. The stored record status is re-derived here because the
      // biometric feed tags anything past shift start as 'late'.
      let lateMins = 0;
      let lateFormatted = '';
      let isLateAfterGrace = false;
      if (rec && (rawStatus === 'late' || computedStatus === 'late')) {
        const conf = SettingsService.getSettingsForUser(emp, new Date());
        const shiftStartMins = (conf.startHour ?? 9) * 60 + (conf.startMinute ?? 0);
        const graceMins = conf.lateGraceMinutes ?? 15;
        const cit = rec.checkInTimeMs
          ? new Date(rec.checkInTimeMs)
          : rec.checkInTime?.toDate
          ? rec.checkInTime.toDate()
          : rec.checkInTime
          ? new Date(rec.checkInTime)
          : (rec.inTimeStr ? new Date(`${viewKey}T${rec.inTimeStr}`) : null);
        isLateAfterGrace = isLateBeyondGrace(emp, rec, viewKey, new Date());
        if (cit && !isNaN(cit.getTime())) {
          const punchMins = cit.getHours() * 60 + cit.getMinutes();
          // Minutes past the END of the grace window; 0 while within grace.
          lateMins = Math.max(0, punchMins - shiftStartMins - graceMins);
          if (lateMins > 0) {
            const h = Math.floor(lateMins / 60);
            const m = Math.round(lateMins % 60);
            lateFormatted = h > 0 ? (m > 0 ? `${h}h ${m}m late` : `${h}h late`) : `${m}m late`;
          }
        }
      }
      // Within grace => genuinely present, not late.
      const gracedStatus = (computedStatus === 'late' && !isLateAfterGrace) ? 'present' : computedStatus;

      const toneObj = toneFor({
        status: gracedStatus,
        workStatus,
        isOffDay: false,
        checkInTime: rec?.checkInTime || rec?.checkInTimeMs,
        inTimeStr: rec?.inTimeStr,
        checkOutTime: rec?.checkOutTime || rec?.checkOutTimeMs,
        isWFH: Boolean(rec?.isWFH),
        lateMins,
        lateFormatted,
      });

      return {
        id: rec?.id || `today_${emp.id}`,
        emp,
        employeeName: emp.name,
        employeeId: emp.employeeId,
        department: emp.department,
        shift: emp.workSchedule?.shiftName || '09:00 - 18:00',
        status: gracedStatus,
        workStatus,
        lateMins,
        lateFormatted,
        statusLabel: gracedStatus === 'absent' ? 'Not Punched' : (gracedStatus === 'late' && lateFormatted ? `Late (${lateFormatted})` : toneObj.label),
        tone: (rec ? (gracedStatus === 'late' ? 'badge-warning' : (hasLeave ? 'badge-draft' : (isOut ? 'badge-danger' : 'badge-paid'))) : (hasLeave ? 'badge-draft' : 'badge-danger')),
        isOffDay: false,
        isWFH: Boolean(rec?.isWFH),
        inTime: inTimeFormatted,
        checkInTime: rec?.checkInTime || rec?.checkInTimeMs || (rec?.inTimeStr ? `${viewKey}T${rec.inTimeStr}` : null),
        checkOutTime: rec?.checkOutTime || rec?.checkOutTimeMs || (rec?.outTimeStr ? `${viewKey}T${rec.outTimeStr}` : null),
        // Never invent a duration. Prefer what the device/webhook stored, else
        // derive it from the real punches; a record with no usable times shows
        // '—' rather than a plausible-looking number.
        totalHours: (() => {
          if (!rec) return 0;
          const stored = Number(rec.totalHours ?? rec.grossHours);
          if (Number.isFinite(stored) && stored > 0) return Number(stored.toFixed(2));
          const { workMins } = computeWorkBreak(rec);
          return workMins > 0 ? Number((workMins / 60).toFixed(2)) : 0;
        })(),
        source: rec?.source || (rec?.hikvisionId ? 'Hikvision Terminal' : (rec ? 'Biometric' : '—')),
        rec,
      };
    });
  }, [allEmployees, viewRecords, liveLeaves, viewKey]);

  // Exact Disjoint Metrics (Every faculty member belongs to exactly 1 partition)
  const totalScheduled = allEmployees.length || 5;
  const workingCount = todayRecordsList.filter((r) => r.rec && r.status === 'present' && r.workStatus === 'working').length;
  const breakCount = todayRecordsList.filter((r) => r.rec && r.status === 'present' && (r.workStatus === 'on_break' || r.workStatus === 'break')).length;
  const fieldCount = todayRecordsList.filter((r) => r.rec && r.status === 'present' && r.workStatus === 'client_visit').length;

  const presentCount = workingCount + breakCount + fieldCount;
  const lateCount = todayRecordsList.filter((r) => r.rec && r.status === 'late').length;
  const totalLeft = todayRecordsList.filter((r) => r.rec && r.status === 'left').length;
  const leaveCount = todayRecordsList.filter((r) => r.status === 'leave').length;
  const pendingCount = todayRecordsList.filter((r) => r.status === 'absent').length;

  // Anyone who punched in today has attended, including staff who have since
  // checked out ('left'). Counting only currently-in staff under-reported the
  // day (5 punched in reading as "4 active") once someone went home.
  const totalCheckedIn = presentCount + lateCount + totalLeft;
  const attendanceRate = totalScheduled > 0 ? Math.min(100, Math.round((totalCheckedIn / totalScheduled) * 100)) : 0;

  // Ring circular progress math (84x84 SVG)
  const RING_R = 36;
  const RING_C = 2 * Math.PI * RING_R;
  const ringFill = RING_C * (attendanceRate / 100);

  // 7-Day Pulse Trend Card data
  const weeklyTrend = useMemo(() => {
    return [6, 5, 4, 3, 2, 1, 0].map((i) => {
      const d = subDays(new Date(), i);
      const dk = format(d, 'yyyy-MM-dd');
      const isToday = dk === todayKey;
      const recs = isToday
        ? (isViewingToday
            ? todayRecordsList.filter((r) => r.rec && (r.status === 'present' || r.status === 'late' || r.status === 'left'))
            : todayRecords.filter((r) => r.checkInTimeMs || r.checkInTime))
        : (recordsMap[dk] || []);
      const count = isToday
        ? recs.length
        : recs.filter((r) => {
            const s = (r.status || '').toLowerCase();
            return s !== 'absent' && (r.checkInTime || r.checkInTimeMs || r.inTimeStr);
          }).length;
      return {
        label: format(d, 'EEE'),
        dateKey: dk,
        value: count,
      };
    });
  }, [todayRecordsList, todayRecords, isViewingToday, recordsMap, todayKey]);

  const weeklyPulseMax = Math.max(1, ...weeklyTrend.map((d) => d.value));

  const filteredRecords = useMemo(() => {
    return todayRecordsList.filter((item) => {
      if (activeFilter === 'all') return true;
      if (activeFilter === 'working') return item.rec && item.workStatus === 'working';
      if (activeFilter === 'wfh') return item.rec && item.isWFH;
      if (activeFilter === 'on_break') return item.rec && (item.workStatus === 'on_break' || item.workStatus === 'break');
      if (activeFilter === 'client_visit') return item.rec && item.workStatus === 'client_visit';
      if (activeFilter === 'on_leave') return item.status === 'leave';
      if (activeFilter === 'left') return item.status === 'left';
      if (activeFilter === 'off') return item.isOffDay;
      return true;
    });
  }, [todayRecordsList, activeFilter]);

  // Breakdown Modal state (Matching AdminDashboard.jsx)
  const [breakdownModal, setBreakdownModal] = useState(null);

  const handleOpenBreakdown = (type) => {
    let title = '';
    let items = [];

    if (type === 'active') {
      title = '🟢 Active Staff (Working / On Break / Client Visit)';
      items = todayRecordsList.filter(r => r.rec && !isCheckedOut(r.rec) && !isLeave(r.rec)).map(r => ({
        empName: r.employeeName,
        employeeId: r.employeeId,
        checkInTime: r.checkInTime,
        checkOutTime: null,
        status: r.status === 'late' ? 'Late' : (r.workStatus || 'working'),
        date: viewKey,
      }));
    } else if (type === 'late') {
      title = '🟠 Late Check-Ins Today';
      items = todayRecordsList.filter(r => r.status === 'late').map(r => ({
        empName: r.employeeName,
        employeeId: r.employeeId,
        checkInTime: r.checkInTime,
        checkOutTime: r.checkOutTime,
        status: 'late',
        lateMins: r.lateMins,
        lateFormatted: r.lateFormatted,
        date: viewKey,
      }));
    } else if (type === 'left') {
      title = '🔴 Checked Out Today';
      items = todayRecordsList.filter(r => r.status === 'left').map(r => ({
        empName: r.employeeName,
        employeeId: r.employeeId,
        checkInTime: r.checkInTime,
        checkOutTime: r.checkOutTime,
        status: 'checked_out',
        date: viewKey,
      }));
    } else if (type === 'leave') {
      title = '⚪ On Leave Today';
      items = todayRecordsList.filter(r => r.status === 'leave' || r.workStatus === 'on_leave').map(r => ({
        empName: r.employeeName,
        employeeId: r.employeeId,
        checkInTime: null,
        checkOutTime: null,
        status: 'on_leave',
        date: viewKey,
      }));
    } else if (type === 'pending' || type === 'absent') {
      title = '❌ Today Absences (Scheduled but Not Checked In)';
      items = todayRecordsList.filter(r => !r.rec).map(r => ({
        empName: r.employeeName,
        employeeId: r.employeeId,
        checkInTime: null,
        checkOutTime: null,
        status: 'absent',
        date: viewKey,
      }));
    } else if (type === 'off') {
      title = '🟣 Weekend / Scheduled Off Staff';
      items = [];
    }

    setBreakdownModal({ type, title, items });
  };

  // ── Employees Directory State ──
  const [empDirectorySearch, setEmpDirectorySearch] = useState('');
  const [empDirectoryDept, setEmpDirectoryDept] = useState('All');
  const [empDirectoryStatus, setEmpDirectoryStatus] = useState('all'); // 'all' | 'working' | 'late' | 'leave' | 'not_punched'

  const filteredEmployeesList = useMemo(() => {
    return todayRecordsList.filter((item) => {
      const { emp, statusLabel } = item;
      if (empDirectoryDept !== 'All' && emp.department !== empDirectoryDept) return false;
      if (empDirectorySearch.trim()) {
        const q = empDirectorySearch.toLowerCase().trim();
        const matchesName = (emp.name || '').toLowerCase().includes(q);
        const matchesId = (emp.employeeId || '').toLowerCase().includes(q);
        const matchesEmail = (emp.email || '').toLowerCase().includes(q);
        const matchesDept = (emp.department || '').toLowerCase().includes(q);
        if (!matchesName && !matchesId && !matchesEmail && !matchesDept) return false;
      }
      // Filter on the computed status, not statusLabel: labels are uppercased
      // and decorated by toneFor ('WORKING', 'LATE (12M LATE)'), so exact
      // title-case comparisons never matched and these filters returned nothing.
      if (empDirectoryStatus === 'working') return item.status === 'present';
      if (empDirectoryStatus === 'late') return item.status === 'late';
      if (empDirectoryStatus === 'leave') return item.status === 'leave';
      if (empDirectoryStatus === 'not_punched') return item.status === 'absent';
      return true;
    });
  }, [todayRecordsList, empDirectoryDept, empDirectorySearch, empDirectoryStatus]);

  // ── Messages RTDB Broadcast Listener ──
  const [broadcastMessages, setBroadcastMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(true);

  useEffect(() => {
    try {
      const chatRef = dbRef(database, 'chats/broadcast/messages');
      const unsub = onValue(
        chatRef,
        (snapshot) => {
          if (snapshot.exists()) {
            const val = snapshot.val();
            const list = Object.keys(val).map((k) => ({ id: k, ...val[k] }));
            list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
            setBroadcastMessages(list);
          } else {
            setBroadcastMessages([]);
          }
          setLoadingMessages(false);
        },
        (err) => {
          console.warn('[AttendanceManagement] Broadcast listen warning:', err);
          setLoadingMessages(false);
        }
      );
      return () => off(chatRef);
    } catch (e) {
      console.warn('[AttendanceManagement] RTDB initialization note:', e);
      setLoadingMessages(false);
    }
  }, []);

  const displayMessages = useMemo(() => {
    if (broadcastMessages.length > 0) return broadcastMessages;
    return [
      {
        id: 'default-1',
        senderName: 'Institute Administrator',
        senderRole: 'Admin',
        timestamp: Date.now() - 3600000 * 2,
        text: 'Faculty biometric punches are live. Please ensure attendance is marked before 09:15 AM to avoid late penalty.',
      },
      {
        id: 'default-2',
        senderName: 'Academic Director',
        senderRole: 'Management',
        timestamp: Date.now() - 86400000,
        text: 'Monthly salary calculation runs on verified biometric punch hours. Check your attendance records in ESS.',
      },
    ];
  }, [broadcastMessages]);

  const [newBroadcastText, setNewBroadcastText] = useState('');
  const handlePostBroadcast = () => {
    if (!newBroadcastText.trim()) return;
    const newMsg = {
      id: `msg-${Date.now()}`,
      senderName: 'Ambrits Academic Director',
      senderRole: 'Management',
      timestamp: Date.now(),
      text: newBroadcastText.trim(),
    };
    setBroadcastMessages((prev) => [newMsg, ...prev]);
    setNewBroadcastText('');
  };

  const [requestFilter, setRequestFilter] = useState('all'); // 'all' | 'pending' | 'approved' | 'rejected'

  // Approve = open the edit-time modal (HR sets the real in/out time from CCTV).
  // Reject = dismiss the alert with no time change.
  const handleCorrection = async (correction, status) => {
    if (status === 'Approved') {
      setEditingCorrection(correction);
      return;
    }
    try {
      await updateDoc(doc(firestore, 'adminAlerts', correction.id), {
        read: true,
        resolvedStatus: 'Rejected',
        resolvedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.warn('[AttendanceManagement] Failed to reject correction:', err.message);
    }
  };

  const handleLeaveAction = (id, status) => {
    setLiveLeaves((prev) =>
      prev.map((l) =>
        l.id === id
          ? { ...l, status, approvedBy: 'Ambrits Academic Director', approvedAt: new Date().toISOString() }
          : l,
      ),
    );
  };

  const filteredCorrections = useMemo(() => {
    return corrections.filter((c) => {
      if (requestFilter === 'all') return true;
      return (c.status || '').toLowerCase() === requestFilter.toLowerCase();
    });
  }, [corrections, requestFilter]);

  const filteredLeaves = useMemo(() => {
    return liveLeaves.filter((l) => {
      if (requestFilter === 'all') return true;
      return (l.status || '').toLowerCase() === requestFilter.toLowerCase();
    });
  }, [liveLeaves, requestFilter]);

  return (
    <div className="att-page">
      {/* ── 5-Section Navigation (Replicating Attendance Admin Mobile App) ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '16px', borderBottom: '1px solid #e5e7eb', paddingBottom: '14px' }}>
        <div className="org-section-tabs" role="tablist" aria-label="Attendance sections">
          {SECTION_TABS.map((tab) => {
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={section === tab.id}
                className={`org-section-tab ${section === tab.id ? 'active' : ''}`}
                onClick={() => setSection(tab.id)}
                style={{ cursor: 'pointer', fontWeight: 600 }}
              >
                <HrmsIcon name={tab.icon} size={15} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── 1. TODAY'S ATTENDANCE TAB (EXACT MATCH TO AdminDashboard.jsx) ── */}
      {(section === 'today' || section === 'dashboard') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Top Controls: Live Hardware Status & View Switcher */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', background: '#fff', borderRadius: '14px', padding: '12px 18px', border: '1px solid #ECEAE3' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#2BA974', display: 'inline-block' }} />
              <div>
                <span style={{ fontSize: '12px', fontWeight: 800, color: '#0E0E10' }}>Hikvision DS-K1T341AMF Biometric Live Sync Active</span>
                <span style={{ fontSize: '11px', color: '#7A7A82', marginLeft: '8px' }}>Punches stream live from hardware terminal</span>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ display: 'inline-flex', background: '#f3f4f6', borderRadius: '8px', padding: '3px' }}>
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 700,
                    border: 'none',
                    background: viewMode === 'cards' ? '#0a4ca3' : 'transparent',
                    color: viewMode === 'cards' ? '#fff' : '#6b7280',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  <HrmsIcon name="grid" size={13} /> Card Feed
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 700,
                    border: 'none',
                    background: viewMode === 'table' ? '#0a4ca3' : 'transparent',
                    color: viewMode === 'table' ? '#fff' : '#6b7280',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  <HrmsIcon name="fileText" size={13} /> Table Register
                </button>
              </div>
              <div className="header-date-badge">{format(parseISO(viewKey), 'EEEE · dd-MM-yyyy')}{!isViewingToday && loading ? ' · loading…' : ''}</div>
            </div>
          </div>

          {/* Section 1: Hero Beacon Box (Exact replica of AdminDashboard.jsx) */}
          <div className="mobile-hero-card">
            <div className="hero-top-row">
              <div>
                <div className="hero-label">HIKVISION BIOMETRIC HARDWARE</div>
                <div className="hero-num-row">
                  <span className="hero-num">{totalCheckedIn}</span>
                  <span className="hero-den">/{totalScheduled}</span>
                </div>
                <div className="hero-sub">
                  checked in · <span className="hero-sub-pct">{attendanceRate}% of scheduled team active</span>
                  {allEmployees.length > totalScheduled && <span> ({allEmployees.length - totalScheduled} off)</span>}
                </div>
              </div>
            </div>

            {/* Segmented progress bar */}
            <div className="seg-track" style={{ cursor: 'pointer' }} onClick={() => handleOpenBreakdown('active')}>
              <div style={{ flex: presentCount || 1, background: D.green }} title="Active" onClick={(e) => { e.stopPropagation(); handleOpenBreakdown('active'); }} />
              <div style={{ flex: lateCount || 0, background: D.orange }} title="Late" onClick={(e) => { e.stopPropagation(); handleOpenBreakdown('late'); }} />
              <div style={{ flex: totalLeft || 0, background: D.red }} title="Left" onClick={(e) => { e.stopPropagation(); handleOpenBreakdown('left'); }} />
              <div style={{ flex: leaveCount || 0, background: D.gray }} title="Leave" onClick={(e) => { e.stopPropagation(); handleOpenBreakdown('leave'); }} />
              <div style={{ flex: pendingCount || 0, background: D.bgAlt }} title="Absent" onClick={(e) => { e.stopPropagation(); handleOpenBreakdown('pending'); }} />
            </div>

            <div className="seg-legend-row">
              <div className="seg-legend-item" data-testid="stat-active" style={{ cursor: 'pointer' }} onClick={() => handleOpenBreakdown('active')}>
                <span className="seg-dot" style={{ background: D.green }} />Active {presentCount}
              </div>
              <div className="seg-legend-item" data-testid="stat-late" style={{ cursor: 'pointer' }} onClick={() => handleOpenBreakdown('late')}>
                <span className="seg-dot" style={{ background: D.orange }} />Late {lateCount}
              </div>
              <div className="seg-legend-item" data-testid="stat-left" style={{ cursor: 'pointer' }} onClick={() => handleOpenBreakdown('left')}>
                <span className="seg-dot" style={{ background: D.red }} />Left {totalLeft}
              </div>
              <div className="seg-legend-item" data-testid="stat-leave" style={{ cursor: 'pointer' }} onClick={() => handleOpenBreakdown('leave')}>
                <span className="seg-dot" style={{ background: D.gray }} />Leave {leaveCount}
              </div>
              <div className="seg-legend-item" data-testid="stat-pending" style={{ cursor: 'pointer' }} onClick={() => handleOpenBreakdown('pending')}>
                <span className="seg-dot" style={{ background: D.ink3 }} />Absent {pendingCount}
              </div>
            </div>
          </div>

          {/* Dual Widget Row: Attendance Rate Ring & 7-Day Pulse Trend */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))', gap: '14px' }}>
            {/* Section 2: Attendance Rate Ring Card (Exact replica of AdminDashboard.jsx) */}
            <div className="mobile-ring-card attendance-rate-chart" data-testid="attendance-rate-chart" style={{ margin: 0 }}>
              <div className="ring-left">
                <div className="ring-svg-wrapper">
                  <svg width="84" height="84" viewBox="0 0 84 84" className="ring-rotate">
                    <circle cx="42" cy="42" r={RING_R} stroke={D.bgAlt} strokeWidth="8" fill="none" />
                    <circle
                      cx="42" cy="42" r={RING_R}
                      stroke={D.green} strokeWidth="8" fill="none"
                      strokeLinecap="round"
                      strokeDasharray={`${ringFill} ${RING_C}`}
                    />
                  </svg>
                  <div className="ring-inner">
                    <div className="ring-pct">{attendanceRate}%</div>
                    <div className="ring-sub-lbl">ACTIVE</div>
                  </div>
                </div>
              </div>
              <div className="ring-right-text">
                <div className="ring-kicker">TODAY'S STATUS</div>
                <div className="ring-num-row">
                  <span className="ring-big-num">{totalCheckedIn}</span>
                  <span className="ring-small-den">/{totalScheduled} Scheduled</span>
                </div>
                <div className="ring-desc-text">
                  {presentCount} active right now · {lateCount} late · {leaveCount} on leave
                </div>
              </div>
            </div>

            {/* Section 3: 7-Day Pulse Trend Card (Exact replica of AdminDashboard.jsx) */}
            <div className="mobile-pulse-card pulse-trend-chart" data-testid="pulse-trend-chart" style={{ margin: 0 }}>
              <div className="pulse-header">
                <span className="pulse-title">7-Day Pulse</span>
                <span className="pulse-sub">Weekly faculty biometric attendance checkins</span>
              </div>
              <div className="pulse-bars">
                {weeklyTrend.map((t) => {
                  const heightPct = `${(t.value / weeklyPulseMax) * 100}%`;
                  const isToday = t.dateKey === todayKey;
                  return (
                    <div key={t.dateKey} className="pulse-col">
                      <div className={`pulse-track ${isToday ? 'pulse-today' : ''}`}>
                        <div className="pulse-fill" style={{ height: heightPct, background: D.green }} />
                      </div>
                      <span className={`pulse-lbl ${isToday ? 'pulse-lbl-today' : ''}`}>{t.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Section 4: Filter Chips Bar (Exact replica of AdminDashboard.jsx) */}
          <div className="mobile-filter-bar" data-testid="filter-bar">
            {FILTER_OPTIONS.map((f) => (
              <button
                key={f.key}
                data-testid={`filter-chip-${f.key}`}
                className={`filter-chip ${activeFilter === f.key ? 'active' : ''}`}
                onClick={() => setActiveFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Section 5: Employee Attendance Record Feed (Cards vs Table) */}
          {viewMode === 'cards' ? (
            <div className="mobile-records-list" data-testid="employee-feed-list">
              {filteredRecords.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 40, color: D.ink3, background: '#fff', borderRadius: '14px', border: '1px solid #ECEAE3' }}>
                  No attendance records match the selected filter today.
                </div>
              ) : (
                filteredRecords.map((item) => {
                  const tone = toneFor(item);
                  const hasCheckIn = Boolean(item.checkInTime);
                  const stillIn = hasCheckIn && !isCheckedOut(item) && !item.isOffDay;
                  return (
                    <div key={item.id} className="record-card employee-feed-card" data-testid="employee-feed-card">
                      <div className="record-left-bar" style={{ background: tone.color }} />
                      <div className="record-body">
                        <div className="record-top-row">
                          <div className="record-name-row">
                            <span className="record-dot" style={{ background: tone.color }} />
                            <span className="record-name employee-name" data-testid="employee-name">{item.employeeName}</span>
                            <span className="record-id">ID: {item.employeeId} • {item.department}</span>
                          </div>
                          <span className="tag-pill employee-status" data-testid="employee-status" style={{ background: tone.soft, color: tone.color }}>
                            {tone.label}
                          </span>
                        </div>

                        <div className="record-times-row">
                          <div className="record-time-col">
                            <span className="time-lbl">IN</span>
                            <span className="time-val" style={{ color: hasCheckIn ? D.green : D.ink3 }}>
                              {hasCheckIn ? formatTime(item.checkInTime) : '—'}
                            </span>
                          </div>
                          <div className="time-divider" />
                          <div className="record-time-col">
                            <span className="time-lbl">OUT</span>
                            <span className="time-val" style={{ color: D.ink }}>
                              {item.isOffDay ? 'Off Day' : (!hasCheckIn ? '—' : (stillIn ? 'Still in' : formatTime(item.checkOutTime)))}
                            </span>
                          </div>
                          <div className="time-divider" />
                          <div className="record-time-col">
                            <span className="time-lbl">DURATION</span>
                            <span className="time-val" style={{ color: hasCheckIn ? D.blue : D.ink3 }}>
                              {(() => {
                                if (item.isOffDay) return 'Weekend / Off';
                                if (!hasCheckIn) return '—';
                                if (item.totalHours && !stillIn) return `${item.totalHours}h`;
                                if (stillIn) return 'Working';
                                return '—';
                              })()}
                            </span>
                          </div>
                          <div className="time-divider" />
                          <div className="record-time-col">
                            <button
                              type="button"
                              onClick={() => handleOpenHistory(item.emp)}
                              style={{
                                background: '#eaf1fa',
                                color: '#0a4ca3',
                                border: '1px solid #c5d8ee',
                                borderRadius: '6px',
                                padding: '4px 8px',
                                fontSize: '11px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                              title="Inspect 90-day interactive attendance calendar"
                            >
                              <HrmsIcon name="calendar" size={12} /> 90-Day Cal
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="hrms-table-container" style={{ background: '#fff', borderRadius: '14px', border: '1px solid #ECEAE3' }}>
              <table className="hrms-table">
                <thead>
                  <tr>
                    <th>Faculty Member</th>
                    <th>Status</th>
                    <th>Punch In</th>
                    <th>Punch Out</th>
                    <th>Duration</th>
                    <th>Source</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((item) => {
                    const tone = toneFor(item);
                    const hasCheckIn = Boolean(item.checkInTime);
                    const stillIn = hasCheckIn && !isCheckedOut(item) && !item.isOffDay;
                    return (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.employeeName}</strong>
                          <br />
                          <small className="org-sub-text">{item.employeeId} • {item.department}</small>
                        </td>
                        <td>
                          <span className="tag-pill" style={{ background: tone.soft, color: tone.color }}>
                            {tone.label}
                          </span>
                        </td>
                        <td><strong>{hasCheckIn ? formatTime(item.checkInTime) : '—'}</strong></td>
                        <td><strong>{item.isOffDay ? 'Off Day' : (!hasCheckIn ? '—' : (stillIn ? 'Still in' : formatTime(item.checkOutTime)))}</strong></td>
                        <td>{hasCheckIn ? (item.totalHours && !stillIn ? `${item.totalHours}h` : 'Working') : '—'}</td>
                        <td><small className="org-sub-text">{hasCheckIn ? item.source : '—'}</small></td>
                        <td>
                          <button
                            type="button"
                            className="hrms-btn-sm btn-pay"
                            onClick={() => handleOpenHistory(item.emp)}
                            title="View 90-day interactive attendance calendar"
                          >
                            <HrmsIcon name="calendar" size={13} /> View History &amp; Calendar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── 2. EMPLOYEES DIRECTORY TAB ── */}
      {section === 'employees' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ background: '#fff', borderRadius: '12px', padding: '16px 20px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: '#1f2937', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <HrmsIcon name="users" size={16} /> Faculty &amp; Staff Attendance Directory
                </h3>
                <p style={{ fontSize: '12px', color: '#6b7280', margin: '2px 0 0 0' }}>
                  Live faculty &amp; staff roster from attendance database ({allEmployees.length} total staff). Click any member to inspect 90-day calendar &amp; timecard.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEmpDirectorySearch('');
                  setEmpDirectoryDept('All');
                  setEmpDirectoryStatus('all');
                }}
                style={{
                  padding: '7px 14px',
                  borderRadius: '8px',
                  background: '#f3f4f6',
                  color: '#4b5563',
                  border: '1px solid #d1d5db',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
                title="Reset search and directory filters"
              >
                Reset Directory Filters
              </button>
            </div>

            {/* Search & Department Filters */}
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              <input
                type="text"
                value={empDirectorySearch}
                onChange={(e) => setEmpDirectorySearch(e.target.value)}
                placeholder="Search staff by name, AMB ID, email, or dept..."
                style={{
                  flex: '1 1 240px',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #d1d5db',
                  fontSize: '12px',
                }}
              />
              <select
                value={empDirectoryDept}
                onChange={(e) => setEmpDirectoryDept(e.target.value)}
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #d1d5db',
                  fontSize: '12px',
                  background: '#fff',
                }}
              >
                {availableDepts.map(d => <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>)}
              </select>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[
                  { id: 'all', label: 'All' },
                  { id: 'working', label: 'Working' },
                  { id: 'late', label: 'Late' },
                  { id: 'leave', label: 'On Leave' },
                  { id: 'not_punched', label: 'Not Checked In' },
                ].map(f => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setEmpDirectoryStatus(f.id)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '16px',
                      fontSize: '11.5px',
                      fontWeight: 600,
                      border: 'none',
                      background: empDirectoryStatus === f.id ? '#0a4ca3' : '#f3f4f6',
                      color: empDirectoryStatus === f.id ? '#fff' : '#4b5563',
                      cursor: 'pointer',
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Employees List Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(320px, 100%), 1fr))', gap: '14px' }}>
            {filteredEmployeesList.map(item => (
              <div
                key={item.emp.id}
                style={{
                  background: '#fff',
                  borderRadius: '12px',
                  border: '1px solid #e5e7eb',
                  padding: '16px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
                  <div>
                    <h4 style={{ fontSize: '14px', fontWeight: 700, margin: '0 0 2px 0', color: '#1f2937' }}>
                      {item.emp.name}
                    </h4>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '11px', color: '#0a4ca3', fontWeight: 700, background: '#eaf1fa', padding: '2px 6px', borderRadius: '4px' }}>
                        {item.emp.employeeId}
                      </span>
                      {item.emp.hikvisionId && (
                        <span style={{ fontSize: '10px', color: '#7C3AED', fontWeight: 700, background: '#F5F3FF', padding: '2px 6px', borderRadius: '4px', border: '1px solid #DDD6FE' }}>
                          Biometric #{item.emp.hikvisionId}
                        </span>
                      )}
                      <span style={{ fontSize: '11px', color: '#6b7280' }}>
                        {item.emp.department}
                      </span>
                    </div>
                  </div>
                  <span className={`hrms-badge ${item.tone}`}>
                    {item.statusLabel}
                  </span>
                </div>

                {(() => {
                  const sched = item.emp.workSchedule || {};
                  const isCustom = Boolean(sched.useCustomSchedule || item.emp.hikvisionId);
                  const timingStr = SettingsService.formatShiftDisplay(item.emp, new Date()) ||
                    (sched.startHour != null && sched.endHour != null
                      ? `${fmt12h(`${sched.startHour}:${sched.startMinute || 0}`)} – ${fmt12h(`${sched.endHour}:${sched.endMinute || 0}`)}`
                      : '09:00 AM - 06:00 PM');
                  const summaryStr = SettingsService.getShiftSummary(item.emp);
                  return (
                    <>
                      <div style={{ fontSize: '12px', color: '#4b5563', background: '#f9fafb', padding: '10px 12px', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>Shift: <strong>{timingStr}</strong></span>
                          <span className={`hrms-badge ${isCustom ? 'badge-type-flexible' : 'badge-draft'}`} style={{ fontSize: '10px' }}>
                            {isCustom ? 'Custom Schedule' : 'Standard Shift'}
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: '#6b7280' }}>
                          <span>Grace: <strong>{sched.lateGraceMinutes ?? 15}m</strong> · Min: <strong>{sched.minWorkHours ?? 8}h</strong></span>
                          <span>Schedule: <strong style={{ color: '#0a4ca3' }}>{summaryStr}</strong></span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', borderTop: '1px solid #e5e7eb', paddingTop: '4px' }}>
                          <span>Today: <strong>
                            {item.inTime !== '—' ? `IN: ${item.inTime}${item.lateFormatted ? ` (${item.lateFormatted})` : ''}` : 'No Punch'}
                            {item.checkOutTime ? ` · OUT: ${formatTime(item.checkOutTime)}` : ''}
                          </strong></span>
                          <span>Biometric Device: <code>#{item.emp.hikvisionId || '—'}</code></span>
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                        <button
                          type="button"
                          className="hrms-btn-primary"
                          onClick={() => handleOpenHistory(item.emp)}
                          style={{
                            justifyContent: 'center',
                            padding: '8px 10px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <HrmsIcon name="calendar" size={13} /> History &amp; Cal
                        </button>
                        <button
                          type="button"
                          className="hrms-btn-secondary"
                          onClick={() => setSelectedEmpForSchedule(item.emp)}
                          style={{
                            justifyContent: 'center',
                            padding: '8px 10px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            background: '#f3f4f6',
                            color: '#0a4ca3',
                            border: '1px solid #d1d5db',
                            borderRadius: '8px',
                          }}
                        >
                          <HrmsIcon name="clock" size={13} /> Shift Rules
                        </button>
                      </div>
                    </>
                  );
                })()}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── 3. REPORTS TAB (ATTENDANCE REGISTER & EXCEL/CSV EXPORT) ── */}
      {section === 'reports' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* ── Date Range Navigator (Report Section Header) ── */}
          <div style={{ background: '#fff', borderRadius: '12px', padding: '14px 18px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' }}>
              {/* Quick Range Chips */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[
                  { id: 'today', label: 'Today' },
                  { id: 'this_week', label: 'This Week' },
                  { id: 'this_month', label: 'This Month' },
                  { id: 'salary_cycle', label: 'Salary Cycle' },
                  { id: 'custom', label: 'Custom' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleRangeChange(t.id)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '20px',
                      fontSize: '12px',
                      fontWeight: 700,
                      border: 'none',
                      background: dateRangeType === t.id ? '#0a4ca3' : '#f3f4f6',
                      color: dateRangeType === t.id ? '#fff' : '#4b5563',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Export Buttons */}
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={handleExportExcel}
                  disabled={exporting}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: '#eaf1fa',
                    color: '#0a4ca3',
                    border: '1px solid #c5d8ee',
                    borderRadius: '8px',
                    padding: '6px 12px',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    opacity: exporting ? 0.7 : 1,
                  }}
                  title="Export Attendance to Microsoft Excel (.xlsx)"
                >
                  <HrmsIcon name="downloadIn" size={13} /> {exporting ? 'Exporting...' : 'Export .xlsx'}
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: '#f9fafb',
                    color: '#374151',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    padding: '6px 12px',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                  title="Download Attendance as CSV file"
                >
                  <HrmsIcon name="clipboard" size={13} /> Export CSV
                </button>
                <button
                  type="button"
                  onClick={handleSyncAms}
                  disabled={syncingAms}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: syncingAms ? '#FEF3C7' : '#ECFDF5',
                    color: syncingAms ? '#92400E' : '#065F46',
                    border: '1px solid ' + (syncingAms ? '#FDE68A' : '#A7F3D0'),
                    borderRadius: '8px',
                    padding: '6px 12px',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: syncingAms ? 'wait' : 'pointer',
                    opacity: syncingAms ? 0.8 : 1,
                    transition: 'all 0.15s ease',
                  }}
                  title="Push computed monthly attendance metrics to AMS (ambrits-training-hub) cross-project"
                >
                  <HrmsIcon name="checkCircle" size={13} /> {syncingAms ? (syncProgress ? `Syncing (${syncProgress.current}/${syncProgress.total})...` : 'Syncing...') : 'Sync to AMS'}
                </button>
              </div>
            </div>

            {/* Date Pickers */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: '1', minWidth: '160px' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#6b7280' }}>From:</span>
                <input
                  type="date"
                  value={format(startDate, 'yyyy-MM-dd')}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    const picked = startOfDay(parseISO(e.target.value));
                    setStartDate(picked);
                    if (picked > endDate) setEndDate(endOfDay(picked));
                    setDateRangeType('custom');
                  }}
                  style={{ flex: 1, padding: '6px 10px', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '13px', fontWeight: 600, color: '#1f2937', outline: 'none' }}
                />
              </div>
              <span style={{ color: '#9ca3af', fontWeight: 800 }}>→</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: '1', minWidth: '160px' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#6b7280' }}>To:</span>
                <input
                  type="date"
                  value={format(endDate, 'yyyy-MM-dd')}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    const picked = endOfDay(parseISO(e.target.value));
                    setEndDate(picked);
                    if (picked < startDate) setStartDate(startOfDay(picked));
                    setDateRangeType('custom');
                  }}
                  style={{ flex: 1, padding: '6px 10px', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '13px', fontWeight: 600, color: '#1f2937', outline: 'none' }}
                />
              </div>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#0369A1', background: '#F0F9FF', padding: '6px 12px', borderRadius: '6px', whiteSpace: 'nowrap' }}>
                📅 Showing: {format(startDate, 'dd/MM/yyyy')} to {format(endDate, 'dd/MM/yyyy')}
              </span>
            </div>

            {/* Dynamic Employee 30-Day Salary Cycle Quick Selector */}
            {dateRangeType === 'salary_cycle' && (() => {
              const cycleRef = new Date();
              cycleRef.setMonth(cycleRef.getMonth() + cycleMonthOffset);
              const navCycle = (dir) => {
                const next = cycleMonthOffset + dir;
                setCycleMonthOffset(next);
                const ref = new Date();
                ref.setMonth(ref.getMonth() + next);
                const cyc = getSalaryCycle(10, ref);
                setStartDate(cyc.start);
                setEndDate(cyc.end);
              };
              return (
                <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px dashed #e5e7eb' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <button type="button" onClick={() => navCycle(-1)} style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid #d1d5db', background: '#FFF', cursor: 'pointer', fontSize: '13px', fontWeight: 700 }}>←</button>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#0369A1' }}>
                      {format(cycleRef, 'MMMM yyyy')} cycle
                    </span>
                    <button type="button" onClick={() => navCycle(1)} disabled={cycleMonthOffset >= 0} style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid #d1d5db', background: cycleMonthOffset >= 0 ? '#f3f4f6' : '#FFF', cursor: cycleMonthOffset >= 0 ? 'not-allowed' : 'pointer', fontSize: '13px', fontWeight: 700, opacity: cycleMonthOffset >= 0 ? 0.4 : 1 }}>→</button>
                    {cycleMonthOffset !== 0 && <button type="button" onClick={() => navCycle(-cycleMonthOffset)} style={{ padding: '3px 8px', borderRadius: '6px', border: '1px solid #d1d5db', background: '#FFF', cursor: 'pointer', fontSize: '10px', fontWeight: 600, color: '#6b7280' }}>Today</button>}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 800, color: '#4b5563', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                      👥 30-Day Cycles:
                    </span>
                    {allEmployees.map((emp) => {
                      const sDay = Number(emp.salaryDay || emp.workSchedule?.salaryDay || 10);
                      const cyc = getSalaryCycle(sDay, cycleRef);
                      const isSelected = format(startDate, 'yyyy-MM-dd') === format(cyc.start, 'yyyy-MM-dd') && format(endDate, 'yyyy-MM-dd') === format(cyc.end, 'yyyy-MM-dd');
                      return (
                        <button
                          key={emp.id}
                          type="button"
                          onClick={() => {
                            setStartDate(cyc.start);
                            setEndDate(cyc.end);
                          }}
                          style={{
                            padding: '4px 10px',
                            borderRadius: '16px',
                            fontSize: '11px',
                            fontWeight: 700,
                            border: isSelected ? '1.5px solid #0a4ca3' : '1px solid #d1d5db',
                            background: isSelected ? '#eaf1fa' : '#FFF',
                            color: isSelected ? '#0a4ca3' : '#374151',
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <span>👤 {emp.name}</span>
                          <span style={{ fontSize: '9px', background: isSelected ? '#0a4ca3' : '#f3f4f6', color: isSelected ? '#FFF' : '#6b7280', padding: '1px 5px', borderRadius: '4px', fontWeight: 800 }}>
                            Day {sDay} ({format(cyc.start, 'dd/MM/yyyy')} – {format(cyc.end, 'dd/MM/yyyy')})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* ── Search, Department and Status Filter Bar ── */}
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', background: '#fff', borderRadius: '12px', padding: '12px 16px', border: '1px solid #e5e7eb' }}>
            {/* Search Input */}
            <div style={{ flex: '1', minWidth: '220px', display: 'flex', alignItems: 'center', gap: '8px', background: '#f9fafb', border: '1px solid #d1d5db', borderRadius: '8px', padding: '6px 12px' }}>
              <HrmsIcon name="search" size={14} style={{ color: '#6b7280' }} />
              <input
                type="text"
                placeholder="Search employees by name, ID, or department..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '13px', color: '#1f2937' }}
              />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery('')} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#9ca3af' }}>×</button>
              )}
            </div>

            {/* Department Dropdown */}
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '13px', fontWeight: 600, color: '#374151', background: '#fff', outline: 'none' }}
            >
              {availableDepts.map((d) => (
                <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>
              ))}
            </select>

            {/* Status Filter Chips */}
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: 'All' },
                { id: 'present', label: 'Present' },
                { id: 'late', label: 'Late' },
                { id: 'absent', label: 'Absent' },
                { id: 'leave', label: 'On Leave' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setActiveFilter(f.id)}
                  style={{
                    padding: '4px 12px',
                    borderRadius: '16px',
                    fontSize: '12px',
                    fontWeight: 700,
                    border: 'none',
                    background: activeFilter === f.id ? '#0a4ca3' : '#f3f4f6',
                    color: activeFilter === f.id ? '#fff' : '#6b7280',
                    cursor: 'pointer',
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div style={{ fontSize: '12px', fontWeight: 700, color: '#6b7280', marginLeft: 'auto' }}>
              {filteredStats.length} Employee{filteredStats.length !== 1 ? 's' : ''} in view
            </div>
          </div>

          {/* ── Table Container ── */}
          <div className="hrms-table-container">
            {loading && (
              <div style={{ textAlign: 'center', padding: '24px', color: '#6b7280', fontSize: '13px', fontWeight: 600 }}>
                Loading live attendance data from biometric records...
              </div>
            )}

            {!loading && filteredStats.length === 0 && (
              <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
                <p style={{ fontSize: '15px', fontWeight: 700 }}>No employees match your search or filters.</p>
                <button
                  type="button"
                  className="hrms-btn-sm btn-print"
                  style={{ marginTop: '8px' }}
                  onClick={() => { setSearchQuery(''); setSelectedDept('All'); setActiveFilter('all'); }}
                >
                  Reset Filters
                </button>
              </div>
            )}

            {!loading && filteredStats.length > 0 && isSingleDay && (
              /* ── SINGLE DAY VIEW: Full punch-level details for every employee ── */
              <table className="hrms-table att-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Shift</th>
                    <th>In Time</th>
                    <th>Out Time</th>
                    <th>Break</th>
                    <th>Worked</th>
                    <th>Overtime</th>
                    <th>Source</th>
                    <th>Status</th>
                    <th>Exceptions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStats.map((st) => {
                    const emp = st.emp;
                    const rec = st.dateMap[singleDateKey] || {};
                    const hasPunch = Boolean(rec.checkInTime);
                    const inStr = formatTimeStr(rec.checkInTime);
                    const outStr = formatTimeStr(rec.checkOutTime);
                    const workedMins = rec.workMins || 0;
                    const otMins = Math.max(0, workedMins - expectedWorkMinutes(emp, startDate));
                    const shiftName = SettingsService.formatShiftDisplay(emp, startDate) || emp.workSchedule?.shiftName || '09:00 - 18:00';
                    const status = rec.status || (hasPunch ? 'Present' : 'Absent');

                    const flags = [];
                    if (status === 'Late') flags.push('Late Arrival');
                    if (hasPunch && !rec.checkOutTime && !isSameDay(startDate, new Date())) flags.push('Missing Punch');

                    const initials = (emp.name || '?')
                      .split(' ')
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((p) => p[0].toUpperCase())
                      .join('');

                    return (
                      <tr key={emp.id}>
                        <td
                          style={{ cursor: 'pointer' }}
                          onClick={() => handleOpenHistory(emp)}
                          title="Click to view full attendance history & calendar"
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <span className="hrms-avatar-fallback">{initials}</span>
                              <div>
                                <strong style={{ color: '#0a4ca3', fontSize: '13.5px' }}>{emp.name}</strong>
                                <br />
                                <small className="org-sub-text">
                                  <code>{emp.employeeId}</code>{emp.hikvisionId ? ` · Biometric #${emp.hikvisionId}` : ''} · {emp.department}
                                </small>
                              </div>
                            </div>
                            <button
                              type="button"
                              className="hrms-btn-sm btn-print"
                              style={{ padding: '3px 8px', fontSize: '11px', whiteSpace: 'nowrap' }}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenHistory(emp);
                              }}
                            >
                              📅 History
                            </button>
                          </div>
                        </td>

                        <td><span className="hrms-dept-pill">{shiftName}</span></td>

                        {/* In time */}
                        <td>
                          <strong style={{ color: inStr !== '—' ? '#1f2937' : '#9ca3af', fontSize: '13px' }}>
                            {inStr}
                          </strong>
                        </td>

                        {/* Out time */}
                        <td>
                          <strong style={{ color: outStr !== '—' ? '#1f2937' : '#9ca3af', fontSize: '13px' }}>
                            {outStr}
                          </strong>
                        </td>

                        <td>{rec.breakMins ? `${rec.breakMins}m` : '—'}</td>
                        <td><strong className="hrms-net-val">{workedMins > 0 ? fmtMins(workedMins) : '—'}</strong></td>

                        <td>
                          {otMins > 0 ? (
                            <span className="att-ot-pill">+{fmtMins(otMins)}</span>
                          ) : (
                            '—'
                          )}
                        </td>

                        <td>
                          <span className={`att-source ${hasPunch ? 'att-src-biometric' : ''}`}>
                            {rec.source || (hasPunch ? (rec.hikvisionId ? 'Biometric Device' : 'Biometric Web') : '—')}
                          </span>
                        </td>

                        <td>
                          <span className={`hrms-badge ${STATUS_TONE[status] || 'badge-draft'}`}>
                            {status === 'Holiday' && rec.holidayName ? `🌴 ${rec.holidayName}` : status}
                          </span>
                        </td>

                        <td>
                          {flags.length === 0 ? (
                            <span className="org-sub-text">—</span>
                          ) : (
                            <div className="att-flags">
                              {flags.map((flag) => (
                                <span key={flag} className="att-flag">{flag}</span>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            {!loading && filteredStats.length > 0 && !isSingleDay && (
              /* ── MULTI-DAY VIEW: Aggregated Period Report (matching ReportsScreen) ── */
              <table className="hrms-table att-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Shift</th>
                    <th>Scheduled Days</th>
                    <th>Present (P)</th>
                    <th>Late (L)</th>
                    <th>Absent (A)</th>
                    <th>Leave (LV)</th>
                    <th>Avg Worked / Day</th>
                    <th>Total Worked</th>
                    <th>Rate %</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStats.map((st) => {
                    const emp = st.emp;
                    const scheduled = st.records.length;
                    const attended = st.totalPresent + st.totalLate;
                    const rate = scheduled > 0 ? Math.round((attended / scheduled) * 100) : 0;
                    const avgMins = attended > 0 ? Math.round(st.totalWorkedMins / attended) : 0;
                    const shiftName = SettingsService.getShiftSummary(emp) || emp.workSchedule?.shiftName || '09:00 - 18:00';

                    const initials = (emp.name || '?')
                      .split(' ')
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((p) => p[0].toUpperCase())
                      .join('');

                    return (
                      <tr key={emp.id}>
                        <td
                          style={{ cursor: 'pointer' }}
                          onClick={() => handleOpenHistory(emp)}
                          title="Click to view full attendance calendar"
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span className="hrms-avatar-fallback">{initials}</span>
                            <div>
                              <strong style={{ color: '#0a4ca3', fontSize: '13.5px' }}>{emp.name}</strong>
                              <br />
                              <small className="org-sub-text">
                                <code>{emp.employeeId}</code>{emp.hikvisionId ? ` · Biometric #${emp.hikvisionId}` : ''} · {emp.department}
                              </small>
                            </div>
                          </div>
                        </td>

                        <td><span className="hrms-dept-pill">{shiftName}</span></td>
                        <td><strong>{scheduled}</strong></td>

                        <td>
                          <span style={{ color: '#16A34A', fontWeight: 800, background: '#DCFCE7', padding: '3px 8px', borderRadius: '4px', fontSize: '12px' }}>
                            {st.totalPresent}
                          </span>
                        </td>

                        <td>
                          <span style={{ color: '#D97706', fontWeight: 800, background: '#FEF3C7', padding: '3px 8px', borderRadius: '4px', fontSize: '12px' }}>
                            {st.totalLate}
                          </span>
                        </td>

                        <td>
                          <span style={{ color: '#DC2626', fontWeight: 800, background: '#FEE2E2', padding: '3px 8px', borderRadius: '4px', fontSize: '12px' }}>
                            {st.totalAbsent}
                          </span>
                        </td>

                        <td>
                          <span style={{ color: '#0a4ca3', fontWeight: 800, background: '#dbe7f5', padding: '3px 8px', borderRadius: '4px', fontSize: '12px' }}>
                            {st.totalLeave}
                          </span>
                        </td>

                        <td><strong>{fmtMins(avgMins)}</strong></td>
                        <td><strong className="hrms-net-val">{fmtMins(st.totalWorkedMins)}</strong></td>

                        <td>
                          <span style={{ fontWeight: 800, color: rate >= 80 ? '#16A34A' : rate >= 50 ? '#D97706' : '#DC2626' }}>
                            {rate}%
                          </span>
                        </td>

                        <td>
                          <button
                            type="button"
                            className="hrms-btn-sm btn-print"
                            style={{ padding: '4px 10px', fontSize: '11px', whiteSpace: 'nowrap' }}
                            onClick={() => handleOpenHistory(emp)}
                          >
                            📅 History
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ── 4. REQUESTS & REGULARIZATIONS TAB (EXACT REPLICA OF RequestsScreen.jsx) ── */}
      {section === 'requests' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Header Card */}
          <div style={{ background: '#fff', borderRadius: '12px', padding: '16px 20px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: '#1f2937', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <HrmsIcon name="checkSquare" size={16} /> Requests &amp; Regularizations Queue
                </h3>
                <p style={{ fontSize: '12px', color: '#6b7280', margin: '2px 0 0 0' }}>
                  Review and approve faculty biometric missed punches, attendance regularizations, and leave applications.
                </p>
              </div>
              <span className="hrms-badge badge-paid">Real-time Approval Gateway</span>
            </div>

            {/* Segment Controls: Regularizations vs Leave Requests */}
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', borderTop: '1px solid #f3f4f6', paddingTop: '12px' }}>
              <div style={{ display: 'inline-flex', background: '#f3f4f6', borderRadius: '10px', padding: '4px', gap: '4px' }}>
                <button
                  type="button"
                  onClick={() => { setRequestSubTab('regularizations'); setRequestFilter('all'); }}
                  style={{
                    padding: '7px 16px',
                    borderRadius: '8px',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    border: 'none',
                    background: requestSubTab === 'regularizations' ? '#0a4ca3' : 'transparent',
                    color: requestSubTab === 'regularizations' ? '#fff' : '#6b7280',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <span>Missed Punch &amp; Regularizations</span>
                  {corrections.filter((c) => c.status === 'Pending').length > 0 && (
                    <span
                      style={{
                        background: requestSubTab === 'regularizations' ? '#fff' : '#D97706',
                        color: requestSubTab === 'regularizations' ? '#0a4ca3' : '#fff',
                        fontSize: '10px',
                        fontWeight: 800,
                        padding: '1px 6px',
                        borderRadius: '10px',
                      }}
                    >
                      {corrections.filter((c) => c.status === 'Pending').length}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => { setRequestSubTab('leaves'); setRequestFilter('all'); }}
                  style={{
                    padding: '7px 16px',
                    borderRadius: '8px',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    border: 'none',
                    background: requestSubTab === 'leaves' ? '#0a4ca3' : 'transparent',
                    color: requestSubTab === 'leaves' ? '#fff' : '#6b7280',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <span>Faculty Leave Requests</span>
                  {liveLeaves.filter((l) => (l.status || '').toLowerCase() === 'pending').length > 0 && (
                    <span
                      style={{
                        background: requestSubTab === 'leaves' ? '#fff' : '#D97706',
                        color: requestSubTab === 'leaves' ? '#0a4ca3' : '#fff',
                        fontSize: '10px',
                        fontWeight: 800,
                        padding: '1px 6px',
                        borderRadius: '10px',
                      }}
                    >
                      {liveLeaves.filter((l) => (l.status || '').toLowerCase() === 'pending').length}
                    </span>
                  )}
                </button>
              </div>

              {/* Status Filter Chips */}
              <div style={{ display: 'flex', gap: '6px', marginLeft: 'auto', flexWrap: 'wrap' }}>
                {[
                  { id: 'all', label: 'All' },
                  { id: 'pending', label: 'Pending' },
                  { id: 'approved', label: 'Approved' },
                  { id: 'rejected', label: 'Rejected' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setRequestFilter(f.id)}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '16px',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      border: 'none',
                      background: requestFilter === f.id ? '#0a4ca3' : '#f3f4f6',
                      color: requestFilter === f.id ? '#fff' : '#6b7280',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Sub-tab 1: Regularizations Table */}
          {requestSubTab === 'regularizations' && (
            <div className="hrms-table-container" style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', borderBottom: '1px solid #e5e7eb' }}>
                <h4 style={{ fontSize: '13.5px', fontWeight: 700, margin: 0, color: '#1f2937' }}>
                  Biometric Punch Regularizations ({filteredCorrections.length} total)
                </h4>
                <span className="hrms-badge badge-draft">Hikvision Terminal Sync Queue</span>
              </div>
              {filteredCorrections.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 20px', color: '#6b7280' }}>
                  <p style={{ fontSize: '14px', fontWeight: 700, margin: 0 }}>No regularization requests found for this filter.</p>
                  <small style={{ color: '#9ca3af' }}>Requests submitted by staff via ESS will appear here immediately.</small>
                </div>
              ) : (
                <table className="hrms-table">
                  <thead>
                    <tr>
                      <th>Faculty Member</th>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Requested Timings</th>
                      <th>Reason &amp; Explanation</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCorrections.map((c) => {
                      const isPending = c.status === 'Pending';
                      return (
                        <tr key={c.id}>
                          <td>
                            <strong>{c.employeeName || c.name}</strong>
                            <br />
                            <small className="org-sub-text">
                              <code>{c.employeeId || '—'}</code> · {c.department || 'Faculty'}
                            </small>
                          </td>
                          <td><span className="hrms-dept-pill">{c.date}</span></td>
                          <td>
                            <span style={{ fontWeight: 600, fontSize: '12px', color: '#0a4ca3' }}>
                              {c.type}
                            </span>
                          </td>
                          <td>
                            <strong style={{ fontSize: '12.5px', color: '#1f2937' }}>
                              {hhmm(c.requestedCheckIn) || c.checkInTime || c.requestedIn || '—'} → {hhmm(c.requestedCheckOut) || c.checkOutTime || c.requestedOut || '—'}
                            </strong>
                          </td>
                          <td style={{ maxWidth: '280px', fontSize: '12px', color: '#374151' }}>
                            {c.reason || c.detail || '—'}
                          </td>
                          <td>
                            <span
                              className={`hrms-badge ${
                                c.status === 'Approved'
                                  ? 'badge-paid'
                                  : c.status === 'Rejected'
                                    ? 'badge-danger'
                                    : 'badge-draft'
                              }`}
                            >
                              {c.status}
                            </span>
                            {c.decidedBy && (
                              <div style={{ fontSize: '10px', color: '#6b7280', marginTop: '3px' }}>
                                by {c.decidedBy}
                              </div>
                            )}
                          </td>
                          <td>
                            <div className="hrms-btn-group">
                              <button
                                type="button"
                                className="hrms-btn-sm btn-pay"
                                disabled={!isPending}
                                onClick={() => handleCorrection(c, 'Approved')}
                                title="Approve missed punch correction"
                                style={{ opacity: isPending ? 1 : 0.4, cursor: isPending ? 'pointer' : 'not-allowed' }}
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                className="hrms-btn-sm btn-undo"
                                disabled={!isPending}
                                onClick={() => handleCorrection(c, 'Rejected')}
                                title="Reject missed punch correction"
                                style={{ opacity: isPending ? 1 : 0.4, cursor: isPending ? 'pointer' : 'not-allowed' }}
                              >
                                Reject
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* Sub-tab 2: Faculty Leave Requests Table */}
          {requestSubTab === 'leaves' && (
            <div className="hrms-table-container" style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', borderBottom: '1px solid #e5e7eb' }}>
                <h4 style={{ fontSize: '13.5px', fontWeight: 700, margin: 0, color: '#1f2937' }}>
                  Faculty Leave Requests ({filteredLeaves.length} total)
                </h4>
                <span className="hrms-badge badge-paid">Academic Schedule Protection</span>
              </div>
              {filteredLeaves.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 20px', color: '#6b7280' }}>
                  <p style={{ fontSize: '14px', fontWeight: 700, margin: 0 }}>No leave applications found for this filter.</p>
                  <small style={{ color: '#9ca3af' }}>Staff leave applications submitted via ESS will appear here.</small>
                </div>
              ) : (
                <table className="hrms-table">
                  <thead>
                    <tr>
                      <th>Faculty Member</th>
                      <th>Leave Type</th>
                      <th>Dates &amp; Duration</th>
                      <th>Total Days</th>
                      <th>Reason</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLeaves.map((l) => {
                      const isPending = (l.status || '').toLowerCase() === 'pending';
                      const from = l.fromDate || l.startDate || l.date || '—';
                      const to = l.toDate || l.endDate || from;
                      return (
                        <tr key={l.id}>
                          <td>
                            <strong>{l.employeeName || l.name || 'Faculty Member'}</strong>
                            <br />
                            <small className="org-sub-text">
                              <code>{l.employeeId || l.userId || '—'}</code>
                            </small>
                          </td>
                          <td>
                            <span style={{ fontWeight: 700, fontSize: '12px', color: '#0a4ca3', background: '#eaf1fa', padding: '2px 8px', borderRadius: '6px' }}>
                              {l.leaveType || 'Casual Leave'}
                            </span>
                          </td>
                          <td>
                            <strong style={{ fontSize: '12.5px', color: '#1f2937' }}>
                              {from} {to !== from ? `→ ${to}` : ''}
                            </strong>
                          </td>
                          <td>
                            <span style={{ fontWeight: 800, fontSize: '12px', color: '#4b5563' }}>
                              {l.days || 1} day{(l.days || 1) > 1 ? 's' : ''}
                            </span>
                          </td>
                          <td style={{ maxWidth: '280px', fontSize: '12px', color: '#374151' }}>
                            {l.reason || 'Personal emergency / leave'}
                          </td>
                          <td>
                            <span
                              className={`hrms-badge ${
                                (l.status || '').toLowerCase() === 'approved'
                                  ? 'badge-paid'
                                  : (l.status || '').toLowerCase() === 'rejected'
                                    ? 'badge-danger'
                                    : 'badge-draft'
                              }`}
                            >
                              {l.status}
                            </span>
                            {l.approvedBy && (
                              <div style={{ fontSize: '10px', color: '#6b7280', marginTop: '3px' }}>
                                by {l.approvedBy}
                              </div>
                            )}
                          </td>
                          <td>
                            <div className="hrms-btn-group">
                              <button
                                type="button"
                                className="hrms-btn-sm btn-pay"
                                disabled={!isPending}
                                onClick={() => handleLeaveAction(l.id, 'Approved')}
                                title="Approve faculty leave request"
                                style={{ opacity: isPending ? 1 : 0.4, cursor: isPending ? 'pointer' : 'not-allowed' }}
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                className="hrms-btn-sm btn-undo"
                                disabled={!isPending}
                                onClick={() => handleLeaveAction(l.id, 'Rejected')}
                                title="Reject faculty leave request"
                                style={{ opacity: isPending ? 1 : 0.4, cursor: isPending ? 'pointer' : 'not-allowed' }}
                              >
                                Reject
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── 5. MESSAGES TAB (LIVE RTDB ANNOUNCEMENTS FEED) ── */}
      {section === 'messages' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ background: '#fff', borderRadius: '12px', padding: '16px 20px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: '#1f2937', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <HrmsIcon name="bell" size={16} /> Announcements &amp; Broadcast Feed
                </h3>
                <p style={{ fontSize: '12px', color: '#6b7280', margin: '2px 0 0 0' }}>
                  Real-time communication feed synced from Firebase Realtime Database (/chats/broadcast).
                </p>
              </div>
              <span className="hrms-badge badge-paid">Live Channel Active</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {displayMessages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  background: '#fff',
                  borderRadius: '12px',
                  padding: '16px 20px',
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontWeight: 700, fontSize: '13px', color: '#1f2937' }}>{msg.senderName || 'Institute Notice'}</span>
                    <span className="hrms-badge badge-paid" style={{ fontSize: '10px' }}>{msg.senderRole || 'Admin'}</span>
                  </div>
                  <span style={{ fontSize: '11px', color: '#9ca3af' }}>
                    {msg.timestamp ? new Date(msg.timestamp).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Recent'}
                  </span>
                </div>
                <p style={{ fontSize: '13px', color: '#374151', margin: 0, lineHeight: 1.5 }}>
                  {msg.text}
                </p>
              </div>
            ))}
          </div>

          <div style={{ background: '#f9fafb', borderRadius: '12px', padding: '16px 20px', border: '1px dashed #d1d5db', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#4b5563' }}>📢 Post New Broadcast Announcement</span>
              <span style={{ fontSize: '11px', color: '#166534', background: '#DCFCE7', padding: '3px 10px', borderRadius: '12px', fontWeight: 600 }}>🔒 Protected Broadcast Channel</span>
            </div>
            <textarea
              value={newBroadcastText}
              onChange={(e) => setNewBroadcastText(e.target.value)}
              placeholder="Type institute broadcast announcement to publish to active campus channels..."
              style={{
                width: '100%',
                height: '70px',
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                padding: '10px',
                fontSize: '12px',
                background: '#fff',
                boxSizing: 'border-box',
              }}
            />
            <button
              type="button"
              onClick={handlePostBroadcast}
              disabled={!newBroadcastText.trim()}
              style={{
                alignSelf: 'flex-start',
                padding: '7px 16px',
                borderRadius: '6px',
                background: newBroadcastText.trim() ? '#0a4ca3' : '#d1d5db',
                color: '#fff',
                border: 'none',
                fontSize: '12px',
                fontWeight: 600,
                cursor: newBroadcastText.trim() ? 'pointer' : 'not-allowed',
              }}
              title="Post announcement to broadcast channel"
            >
              Post Broadcast
            </button>
          </div>
        </div>
      )}

      {/* ── 5. SETTINGS TAB (OFFICE HOURS, BIOMETRIC TERMINALS & CORRECTIONS) ── */}
      {section === 'settings' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Header Banner */}
          <div style={{ background: '#fff', borderRadius: '12px', padding: '16px 20px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: '#1f2937', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <HrmsIcon name="settings" size={16} /> Attendance &amp; Shift Settings
              </h3>
              <p style={{ fontSize: '12px', color: '#6b7280', margin: '2px 0 0 0' }}>
                Configured office working hours, late arrival grace threshold, and biometric terminals.
              </p>
            </div>
            <span style={{ fontSize: '11.5px', color: '#92400E', background: '#FEF3C7', padding: '4px 12px', borderRadius: '16px', fontWeight: 600 }}>
              🔒 Read-Only Configuration
            </span>
          </div>

          {/* General Office Timings Card */}
          <div className="hrms-card" style={{ padding: '18px 20px' }}>
            <h4 className="hrms-card-title" style={{ fontSize: '14px', marginBottom: '12px' }}>Standard Institute Timings</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 100%), 1fr))', gap: '14px' }}>
              <div style={{ background: '#f9fafb', padding: '12px', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                <span style={{ fontSize: '11px', color: '#6b7280', fontWeight: 600 }}>SHIFT HOURS</span>
                <p style={{ fontSize: '14px', fontWeight: 700, color: '#1f2937', margin: '4px 0 0 0' }}>09:00 AM – 06:00 PM</p>
                <small style={{ color: '#6b7280', fontSize: '11px' }}>9 hours window (1h lunch/break)</small>
              </div>
              <div style={{ background: '#f9fafb', padding: '12px', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                <span style={{ fontSize: '11px', color: '#6b7280', fontWeight: 600 }}>LATE GRACE THRESHOLD</span>
                <p style={{ fontSize: '14px', fontWeight: 700, color: '#D97706', margin: '4px 0 0 0' }}>15 Minutes</p>
                <small style={{ color: '#6b7280', fontSize: '11px' }}>Arrival after 09:15 AM = Late Arrival</small>
              </div>
              <div style={{ background: '#f9fafb', padding: '12px', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                <span style={{ fontSize: '11px', color: '#6b7280', fontWeight: 600 }}>FULL-DAY MINIMUM</span>
                <p style={{ fontSize: '14px', fontWeight: 700, color: '#16A34A', margin: '4px 0 0 0' }}>8 Hours Required</p>
                <small style={{ color: '#6b7280', fontSize: '11px' }}>Under 8 hours = Short Hours</small>
              </div>
              <div style={{ background: '#f9fafb', padding: '12px', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                <span style={{ fontSize: '11px', color: '#6b7280', fontWeight: 600 }}>HALF-DAY THRESHOLD</span>
                <p style={{ fontSize: '14px', fontWeight: 700, color: '#0a4ca3', margin: '4px 0 0 0' }}>4 Hours Required</p>
                <small style={{ color: '#6b7280', fontSize: '11px' }}>Under 4 hours = Absent</small>
              </div>
            </div>
          </div>

          {/* Biometric Devices Health */}
          <div>
            <h4 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '10px', color: '#1f2937' }}>Biometric Terminals &amp; Hardware</h4>
            <div className="org-locations-grid">
              {liveDeviceCards.map((dev) => {
                const online = dev.status === 'Online';
                return (
                  <div key={dev.id} className={`hrms-card att-device-card ${!online ? 'att-device-offline' : ''}`}>
                    <div className="org-location-head">
                      <span className={`org-location-icon ${online ? '' : 'att-device-icon-off'}`}>
                        <HrmsIcon name={online ? 'fingerPrint' : 'alertTriangle'} size={16} />
                      </span>
                      <div>
                        <h4 className="hrms-card-title">{dev.name}</h4>
                        <span className="org-location-type">{dev.model}</span>
                      </div>
                      <span className={`hrms-badge ${online ? 'badge-paid' : 'badge-danger'} att-device-badge`}>
                        {dev.status}
                      </span>
                    </div>
                    <p className="org-location-address">
                      <HrmsIcon name="mapPin" size={12} /> {dev.location}
                    </p>
                    <div className="org-location-meta">
                      <span>
                        <HrmsIcon name="clock" size={12} /> Last sync:{' '}
                        <strong>
                          {new Date(dev.lastSync).toLocaleString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </strong>
                      </span>
                      <span>
                        <HrmsIcon name="users" size={12} /> Punches today:{' '}
                        <strong>{dev.punchesToday}</strong>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Shift Roster Table */}
          <div className="hrms-table-container">
            <h4 style={{ fontSize: '14px', fontWeight: 700, padding: '14px 16px 0 16px', margin: 0, color: '#1f2937' }}>Configured Shifts</h4>
            <table className="hrms-table">
              <thead>
                <tr>
                  <th>Shift</th>
                  <th>Start</th>
                  <th>End</th>
                  <th>Grace Period</th>
                  <th>Working Hours</th>
                  <th>Assigned Staff</th>
                </tr>
              </thead>
              <tbody>
                {(liveShifts.length > 0 ? liveShifts : initialShifts).map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.name}</strong>
                      {s.saturdayShift && <div style={{ fontSize: '11px', color: '#6b7280' }}>Sat: {s.saturdayShift}</div>}
                      {s.weeklyOff && <div style={{ fontSize: '10px', color: '#9ca3af' }}>Weekly Off: {s.weeklyOff}</div>}
                    </td>
                    <td>{fmt12h(s.start)}</td>
                    <td>{fmt12h(s.end)}</td>
                    <td>{s.graceMinutes} minutes</td>
                    <td>{s.workingHours} hours</td>
                    <td>
                      <span className="hrms-hrdash-chip">
                        {s.assignedStaff ? s.assignedStaff : `${allEmployees.filter((e) => (e.workSchedule?.shiftName || (s.isDefault ? s.name : '')) === s.name).length} staff`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Missed Punch & Correction Requests — live from adminAlerts */}
          <div className="hrms-table-container">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', borderBottom: '1px solid #e5e7eb' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 700, margin: 0, color: '#1f2937' }}>Missed Punch &amp; Correction Requests</h4>
              <span className="hrms-badge badge-draft">{corrections.filter(c => !c.read).length} pending</span>
            </div>
            <table className="hrms-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Details</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {corrections.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 20, color: '#6b7280' }}>No missed punches or correction requests.</td></tr>
                )}
                {corrections.map((c) => {
                  const status = c.resolvedStatus || (c.read ? 'Approved' : 'Pending');
                  const typeLabel = c.type === 'forgot_checkout' ? 'Missed Punch (Auto-Closed)' : c.correction ? 'Time Correction — Employee Request' : 'Missed Checkout — Self Reported';
                  const submitted = c.createdAt?.toDate ? c.createdAt.toDate() : (c.createdAt ? new Date(c.createdAt) : null);
                  return (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.employeeName || 'Employee'}</strong>
                        {submitted && !isNaN(submitted.getTime()) && (
                          <>
                            <br />
                            <small className="org-sub-text">
                              Submitted {submitted.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                            </small>
                          </>
                        )}
                      </td>
                      <td><span className="hrms-dept-pill">{c.date}</span></td>
                      <td>{typeLabel}</td>
                      <td className="att-reason-cell">{c.message}</td>
                      <td>
                        <span
                          className={`hrms-badge ${
                            status === 'Approved'
                              ? 'badge-paid'
                              : status === 'Rejected'
                                ? 'badge-danger'
                                : 'badge-draft'
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td>
                        <div className="hrms-btn-group">
                          <button
                            type="button"
                            className="hrms-btn-sm btn-pay"
                            disabled={status !== 'Pending'}
                            onClick={() => handleCorrection(c, 'Approved')}
                            title="Review CCTV and set the correct in/out time"
                          >
                            Edit &amp; Approve
                          </button>
                          <button
                            type="button"
                            className="hrms-btn-sm btn-undo"
                            disabled={status !== 'Pending'}
                            onClick={() => handleCorrection(c, 'Rejected')}
                            title="Dismiss — no time change"
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {editingCorrection && (
        <EditAttendanceTimeModal
          record={{ id: editingCorrection.userId || editingCorrection.employeeId, employeeName: editingCorrection.employeeName, checkInTime: editingCorrection.requestedCheckIn || null, checkOutTime: editingCorrection.requestedCheckOut || null }}
          dateKey={editingCorrection.date}
          // the employee lets approval CREATE the day when there was no punch at all
          employee={allEmployees.find((e) => [e.authUid, e.attendanceUid, e.id, e.employeeId].includes(editingCorrection.userId || editingCorrection.employeeId)) || null}
          onClose={() => setEditingCorrection(null)}
          onSuccess={async () => {
            try {
              await updateDoc(doc(firestore, 'adminAlerts', editingCorrection.id), {
                read: true,
                resolvedStatus: 'Approved',
                resolvedAt: new Date().toISOString(),
              });
            } catch (err) {
              console.warn('[AttendanceManagement] Failed to mark correction resolved:', err.message);
            }
            setEditingCorrection(null);
          }}
        />
      )}

      {/* ── Drill-down Breakdown Popup Modal (Exact match to AdminDashboard.jsx) ── */}
      {breakdownModal && (
        <div className="web-breakdown-modal-overlay" onClick={() => setBreakdownModal(null)}>
          <div className="web-breakdown-card" onClick={(e) => e.stopPropagation()}>
            <div className="web-breakdown-header">
              <div>
                <h3 className="web-breakdown-title">{breakdownModal.title}</h3>
                <div className="web-breakdown-date">📅 {format(parseISO(viewKey), 'EEEE, dd-MM-yyyy')}</div>
              </div>
              <button type="button" className="web-breakdown-close" onClick={() => setBreakdownModal(null)}>✕</button>
            </div>
            <div className="web-breakdown-body">
              {breakdownModal.items.length === 0 ? (
                <div className="web-breakdown-empty">No employees in this status today.</div>
              ) : (
                breakdownModal.items.map((it, idx) => (
                  <div key={idx} className="web-breakdown-item">
                    <div className="web-b-item-top">
                      <span className="web-b-name">{it.empName} (ID: {it.employeeId})</span>
                      <span className={`web-b-badge status-${(it.status || '').toLowerCase()}`}>
                        {(it.status || 'Active').toUpperCase()} {it.lateFormatted ? `· ${it.lateFormatted.toUpperCase()}` : ''}
                      </span>
                    </div>
                    <div className="web-b-times">
                      {it.checkInTime && (
                        <span>
                          IN: <strong>{formatTime(it.checkInTime)}</strong>
                          {it.lateFormatted ? <strong style={{ color: '#D97706', marginLeft: 6 }}>({it.lateFormatted})</strong> : ''}
                        </span>
                      )}
                      {it.checkOutTime && <span>OUT: <strong>{formatTime(it.checkOutTime)}</strong></span>}
                    </div>
                    <div className="web-b-date-row">
                      📅 Date: {format(parseISO(viewKey), 'EEEE, dd-MM-yyyy')}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Employee Attendance Drilldown Modal (History & Calendar) ── */}
      {selectedEmpForModal && (
        <EmployeeAttendanceModal
          employee={selectedEmpForModal}
          isOpen={Boolean(selectedEmpForModal)}
          onClose={handleCloseHistoryModal}
        />
      )}

      {/* ── Employee Shift Rules & Custom Schedule Modal ── */}
      {selectedEmpForSchedule && (
        <ScheduleEditor
          employee={selectedEmpForSchedule}
          isOpen={Boolean(selectedEmpForSchedule)}
          onClose={() => setSelectedEmpForSchedule(null)}
          readOnly={false}
          hero
        />
      )}
    </div>
  );
}
