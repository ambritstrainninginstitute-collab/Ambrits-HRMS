import React, { useState, useEffect, useMemo } from 'react';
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
import { collection, getDocs } from 'firebase/firestore';
import { ref as dbRef, onValue, off } from 'firebase/database';
import { firestore, database } from '../../../../config/firebase';
import { COLLECTIONS } from '../../../../config/constants';
import AttendanceService, { computeWorkBreak, fmtMins } from '../../../../services/AttendanceService';
import SettingsService from '../../../../services/SettingsService';
import { getDynamicHolidayDetails } from '../../services/HrmsHolidayService';
import { exportAttendanceWorkbook } from '../../../../utils/attendanceExcelExport';
import {
  initialShifts,
  initialBiometricDevices,
  initialCorrections,
} from '../../mockData';
import HrmsIcon from '../common/HrmsIcon';
import EmployeeAttendanceModal from './EmployeeAttendanceModal';
import ScheduleEditor from '../../../../components/organisms/ScheduleEditor';

/* ── helpers ─────────────────────────────────────────────────── */

function getSalaryCycle(salaryDay = 10, refDate = new Date()) {
  const day = Number(salaryDay) || 10;
  const start = new Date(refDate.getFullYear(), refDate.getMonth() - 1, day);
  const end = new Date(refDate.getFullYear(), refDate.getMonth(), day - 1);
  end.setHours(23, 59, 59, 999);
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

function formatTimeStr(t) {
  if (!t) return '—';
  let d = null;
  if (t?.toDate && typeof t.toDate === 'function') d = t.toDate();
  else if (typeof t === 'number') d = new Date(t);
  else if (typeof t === 'string') {
    if (t.includes(':') && t.length <= 8) return fmt12h(t);
    d = new Date(t);
  }
  if (!d || isNaN(d.getTime())) return '—';
  let h = d.getHours();
  const m = d.getMinutes();
  const period = h >= 12 ? 'PM' : 'AM';
  h = h % 12 === 0 ? 12 : h % 12;
  return `${h}:${String(m).padStart(2, '0')} ${period}`;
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

const SECTION_TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'barChart' },
  { id: 'employees', label: 'Employees', icon: 'users' },
  { id: 'reports', label: 'Reports', icon: 'fileText' },
  { id: 'messages', label: 'Messages', icon: 'bell' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

/**
 * AttendanceManagement — Full Real-time Attendance & Time Module.
 * Exact 5-section administrative structure:
 *   1. Dashboard: Live biometric pulse, today's active punches & summary
 *   2. Employees: Real faculty roster, today status & 90-day calendar history drilldown
 *   3. Reports: Date-range attendance register, filters & Excel/CSV export
 *   4. Messages: Real-time RTDB broadcast announcements feed
 *   5. Settings: Shift rules, biometric devices & locked config
 */
export default function AttendanceManagement({
  registerDate,
  employees = [],
}) {
  const [section, setSection] = useState('dashboard');
  const [selectedEmpForModal, setSelectedEmpForModal] = useState(null);
  const [selectedEmpForSchedule, setSelectedEmpForSchedule] = useState(null);
  const [corrections, setCorrections] = useState(initialCorrections);

  // ── Date Range Controls (same as Report Section) ──
  const [dateRangeType, setDateRangeType] = useState('today'); // 'today' | 'this_week' | 'this_month' | 'salary_cycle' | 'custom'
  const [startDate, setStartDate] = useState(() => (registerDate ? parseISO(registerDate) : startOfDay(new Date())));
  const [endDate, setEndDate] = useState(() => (registerDate ? parseISO(registerDate) : endOfDay(new Date())));

  // Synchronize when registerDate changes from external portal header
  useEffect(() => {
    if (registerDate && dateRangeType === 'today') {
      const d = parseISO(registerDate);
      if (!isNaN(d.getTime())) {
        setStartDate(startOfDay(d));
        setEndDate(endOfDay(d));
      }
    }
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
    if (!employees || employees.length <= 5) {
      getDocs(collection(firestore, COLLECTIONS.USERS))
        .then((snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          if (list.length > 0) setInternalEmps(list);
        })
        .catch(() => {});
    }
  }, [employees]);

  const allEmployees = useMemo(() => {
    const src = (employees && employees.length > 5) ? employees : (internalEmps.length > 0 ? internalEmps : employees);
    const uniqueMap = new Map();
    (src || []).forEach((emp) => {
      if (!emp || emp.name === 'Seed Admin') return;
      const key = emp.employeeId || emp.email || emp.id;
      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, {
          id: emp.id,
          employeeId: emp.employeeId || emp.id,
          name: emp.name || emp.displayName || 'Faculty Member',
          department: emp.department || 'Academic Faculty',
          role: emp.role || emp.jobTitle || emp.designation || 'Faculty Trainer',
          workSchedule: emp.workSchedule || {},
          email: emp.email || '',
          phone: emp.phone || emp.phoneNumber || '',
          avatar: emp.avatar || emp.photoURL || null,
          hikvisionId: emp.hikvisionId || '',
        });
      }
    });
    return Array.from(uniqueMap.values()).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [employees, internalEmps]);

  // ── Real attendance records loading across [startDate, endDate] ──
  const [recordsMap, setRecordsMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchRange = async () => {
      const startKey = format(startDate, 'yyyy-MM-dd');
      const endKey = format(endDate, 'yyyy-MM-dd');

      const cached = AttendanceService.getCachedRecordsInRange(startKey, endKey);
      if (cached && Object.keys(cached).length > 0) {
        setRecordsMap(cached);
      } else {
        setLoading(true);
      }

      try {
        const map = await AttendanceService.getRecordsInRange(startKey, endKey);
        if (active) setRecordsMap(map || {});
      } catch (err) {
        console.warn('[AttendanceManagement] getRecordsInRange error:', err);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchRange();
    return () => { active = false; };
  }, [startDate, endDate]);

  // ── Live Leave Requests ──
  const [liveLeaves, setLiveLeaves] = useState([]);
  useEffect(() => {
    let active = true;
    getDocs(collection(firestore, 'leaveRequests'))
      .then((snap) => {
        if (active && !snap.empty) {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          setLiveLeaves(list);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  // ── Aggregate Attendance Stats per Employee across the range ──
  const employeeStats = useMemo(() => {
    const stats = {};
    const empLookup = {};

    allEmployees.forEach((emp) => {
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
      [
        emp.id,
        emp.uid,
        emp.employeeId,
        String(emp.hikvisionId || ''),
        emp.email,
        emp.email?.toLowerCase(),
        emp.name,
        emp.name?.toLowerCase(),
      ].forEach((k) => {
        if (k) empLookup[k] = st;
      });
    });

    const daysArr = eachDayOfInterval({ start: startDate, end: endDate });

    allEmployees.forEach((emp) => {
      const st = stats[emp.id];
      daysArr.forEach((dayObj) => {
        const dk = format(dayObj, 'yyyy-MM-dd');
        const dailyRecords = recordsMap[dk] || [];

        const rec = dailyRecords.find((r) => {
          const matchedSt =
            empLookup[r.employeeId] ||
            empLookup[r.userId] ||
            empLookup[r.id] ||
            empLookup[r.employeeName] ||
            empLookup[r.userEmail?.toLowerCase()];
          return matchedSt && matchedSt.emp.id === emp.id;
        });

        if (rec) {
          const { workMins, breakMins } = computeWorkBreak(rec);
          if (!st.dateMap[dk]) {
            const statusNorm = (rec.status || 'present').toLowerCase();
            const isLate = statusNorm === 'late';
            const isPresent = statusNorm === 'present';
            const isLeave = statusNorm === 'leave' || statusNorm === 'approved leave';

            if (isLate) st.totalLate++;
            else if (isPresent) st.totalPresent++;
            else if (isLeave) st.totalLeave++;

            const recItem = {
              dateKey: dk,
              date: dk,
              ...rec,
              workMins,
              breakMins,
              status: isLate ? 'Late' : isPresent ? 'Present' : isLeave ? 'On Leave' : rec.status || 'Present',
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
    const s = new Set(['All']);
    allEmployees.forEach((e) => { if (e.department) s.add(e.department); });
    return Array.from(s).sort();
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
      return sum + st.records.reduce((dSum, r) => dSum + Math.max(0, (r.workMins || 0) - 480), 0);
    }, 0);

    const pendingCorrections = corrections.filter((c) => c.status === 'Pending').length;
    const devicesOnline = initialBiometricDevices.filter((d) => d.status === 'Online').length;

    return {
      strength: isSingleDay ? `${presentCount + lateCount}/${totalEmps}` : `${totalCheckins} check-ins`,
      strengthSub: `${presentCount} present · ${lateCount} late (${rate}%)`,
      onLeaveStr: isSingleDay ? `${absentCount + leaveCount}` : `${absentCount + leaveCount} total`,
      onLeaveSub: `${leaveCount} on leave · ${absentCount} absent`,
      exceptions: `${missingPunches + lateCount + pendingCorrections}`,
      exceptionsSub: `${missingPunches} missing punches · ${lateCount} late`,
      avgWorked: fmtMins(avgMins),
      overtimeSub: `${fmtMins(overtimeTotal)} overtime logged`,
      devicesOnline,
      totalDevices: initialBiometricDevices.length,
      pendingCorrections,
    };
  }, [employeeStats, allEmployees, isSingleDay, singleDateKey, corrections]);

  const devicesOnline = kpis.devicesOnline === kpis.totalDevices;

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
  };

  // ── Dashboard Today Feed & Pulse ──
  const [dashboardFilter, setDashboardFilter] = useState('all'); // 'all' | 'working' | 'late' | 'left' | 'on_break' | 'leave' | 'absent'
  const todayKey = useMemo(() => format(new Date(), 'yyyy-MM-dd'), []);
  
  const todayRecordsList = useMemo(() => {
    return allEmployees.map((emp) => {
      const dailyRecords = recordsMap[todayKey] || recordsMap[singleDateKey] || [];
      const rec = dailyRecords.find((r) => {
        return (
          r.employeeId === emp.employeeId ||
          r.userId === emp.id ||
          r.id === emp.id ||
          (r.employeeName && emp.name && r.employeeName.toLowerCase() === emp.name.toLowerCase()) ||
          (r.userEmail && emp.email && r.userEmail.toLowerCase() === emp.email.toLowerCase())
        );
      });
      const rawStatus = (rec?.status || '').toLowerCase();
      let statusLabel = 'Not Punched';
      let tone = 'badge-draft';
      if (rec) {
        if (rec.checkOutTime) {
          statusLabel = 'Left';
          tone = 'att-st-absent';
        } else if (rawStatus === 'late') {
          statusLabel = 'Late';
          tone = 'att-st-late';
        } else if (rawStatus === 'break' || rawStatus === 'on_break') {
          statusLabel = 'On Break';
          tone = 'att-st-half';
        } else if (rawStatus === 'leave' || rawStatus === 'on_leave') {
          statusLabel = 'On Leave';
          tone = 'att-st-leave';
        } else {
          statusLabel = 'Working';
          tone = 'att-st-present';
        }
      } else {
        const hasLeave = liveLeaves.some((l) => {
          const lId = l.employeeId || l.userId;
          return (lId === emp.employeeId || lId === emp.id) && l.status === 'Approved' && l.fromDate <= todayKey && l.toDate >= todayKey;
        });
        if (hasLeave) {
          statusLabel = 'On Leave';
          tone = 'att-st-leave';
        }
      }
      return {
        emp,
        rec,
        statusLabel,
        tone,
        inTime: rec?.checkInTime ? formatTimeStr(rec.checkInTime) : '—',
        outTime: rec?.checkOutTime ? formatTimeStr(rec.checkOutTime) : '—',
        workDuration: rec ? fmtMins(computeWorkBreak(rec).workMins) : '0m',
        source: rec?.hikvisionId ? 'Biometric Terminal' : rec ? 'Web / Mobile Check-in' : '—',
      };
    });
  }, [allEmployees, recordsMap, todayKey, singleDateKey, liveLeaves]);

  // Weekly pulse (last 7 days team check-in bar representation)
  const weeklyPulse = useMemo(() => {
    const days = [6, 5, 4, 3, 2, 1, 0].map((i) => {
      const d = subDays(new Date(), i);
      const dk = format(d, 'yyyy-MM-dd');
      const recs = recordsMap[dk] || [];
      const presentCount = recs.filter((r) => {
        const s = (r.status || 'present').toLowerCase();
        return s === 'present' || s === 'late';
      }).length;
      return {
        dayName: format(d, 'EEE'),
        dateStr: format(d, 'dd MMM'),
        count: presentCount,
      };
    });
    const maxVal = Math.max(1, ...days.map((d) => d.count));
    return { days, maxVal };
  }, [recordsMap]);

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
      if (empDirectoryStatus === 'working') return statusLabel === 'Working';
      if (empDirectoryStatus === 'late') return statusLabel === 'Late';
      if (empDirectoryStatus === 'leave') return statusLabel === 'On Leave';
      if (empDirectoryStatus === 'not_punched') return statusLabel === 'Not Punched';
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

  const handleCorrection = (id, status) => {
    setCorrections((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, status, decidedBy: 'Ambrits Academic Director', decidedAt: new Date().toISOString() }
          : c,
      ),
    );
  };

  return (
    <div className="att-page">
      {/* ── 5-Section Navigation (Replicating Attendance Admin Mobile App) ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '16px', borderBottom: '1px solid #e2e8f0', paddingBottom: '14px' }}>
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

        {/* Global Read-Only Testing Mode Badge */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#FEF3C7', color: '#92400E', padding: '6px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: 600, border: '1px solid #FDE68A' }}>
          <span>🔒 Read-Only Testing Safeguard Active</span>
        </div>
      </div>

      {/* ── 1. DASHBOARD TAB ── */}
      {section === 'dashboard' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* KPI Strip (Live Analytics) */}
          <div className="hrms-grid-4">
            <div className="hrms-kpi-card">
              <span className="hrms-kpi-label">{isSingleDay ? "Today's Strength" : "Period Strength"}</span>
              <span className="hrms-kpi-val">{kpis.strength}</span>
              <span className="hrms-kpi-sub">{kpis.strengthSub}</span>
            </div>
            <div className="hrms-kpi-card">
              <span className="hrms-kpi-label">On Leave / Absent</span>
              <span className="hrms-kpi-val">{kpis.onLeaveStr}</span>
              <span className="hrms-kpi-sub">{kpis.onLeaveSub}</span>
            </div>
            <div className="hrms-kpi-card">
              <span className="hrms-kpi-label">Exceptions</span>
              <span className="hrms-kpi-val">{kpis.exceptions}</span>
              <span className="hrms-kpi-sub">{kpis.exceptionsSub}</span>
            </div>
            <div className="hrms-kpi-card">
              <span className="hrms-kpi-label">Avg Working Hours</span>
              <span className="hrms-kpi-val">{kpis.avgWorked}</span>
              <span className="hrms-kpi-sub">{kpis.overtimeSub}</span>
            </div>
          </div>

          {/* Biometric integration banner */}
          <div className={`hrms-emergency-card ${!devicesOnline ? 'warning-active' : ''}`}>
            <div className="hrms-emergency-info">
              <div className="hrms-emergency-icon">
                <HrmsIcon
                  name={devicesOnline ? 'fingerPrint' : 'alertTriangle'}
                  size={32}
                  strokeWidth={1.6}
                  style={{ color: devicesOnline ? '#16a34a' : '#dc2626' }}
                />
              </div>
              <div>
                <h3 className="hrms-emergency-title">
                  Biometric Integration: {devicesOnline ? `${kpis.devicesOnline}/${kpis.totalDevices} Devices Online` : 'DEVICE OFFLINE — WEB/MOBILE FALLBACK IN USE'}
                </h3>
                <p className="hrms-emergency-desc">
                  {devicesOnline
                    ? 'Punches stream live from biometric hardware. Web & mobile punch are fallback-only channels.'
                    : 'One or more devices are offline. Affected staff can punch via Web Punch or Mobile GPS; those punches are flagged for HR review.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              className={`hrms-toggle-btn ${devicesOnline ? 'btn-primary' : 'btn-danger'}`}
              onClick={() => setSection('settings')}
            >
              View Settings &amp; Devices
            </button>
          </div>

          {/* 7-Day Pulse Weekly Attendance Bar Chart */}
          <div className="hrms-card" style={{ padding: '16px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
              <div>
                <h4 className="hrms-card-title" style={{ fontSize: '14px', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <HrmsIcon name="barChart" size={16} /> 7-Day Attendance Pulse
                </h4>
                <p className="hrms-card-desc" style={{ margin: '2px 0 0 0' }}>Daily faculty biometric punch trend across the last 7 days</p>
              </div>
              <span className="hrms-badge badge-paid">Live Biometric Feed</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '12px', height: '110px', paddingTop: '10px' }}>
              {weeklyPulse.days.map((d, idx) => {
                const heightPct = Math.max(12, Math.round((d.count / weeklyPulse.maxVal) * 100));
                const isToday = idx === weeklyPulse.days.length - 1;
                return (
                  <div key={d.dateStr} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', height: '100%', justifyContent: 'flex-end' }}>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: isToday ? '#004AAD' : '#334155' }}>
                      {d.count}
                    </span>
                    <div
                      style={{
                        width: '100%',
                        maxWidth: '42px',
                        height: `${heightPct}%`,
                        background: isToday ? 'linear-gradient(180deg, #004AAD 0%, #2563eb 100%)' : '#E2E8F0',
                        borderRadius: '6px 6px 2px 2px',
                        transition: 'height 0.2s ease',
                      }}
                      title={`${d.dateStr} (${d.dayName}): ${d.count} staff present`}
                    />
                    <span style={{ fontSize: '11px', fontWeight: isToday ? 700 : 500, color: isToday ? '#004AAD' : '#64748b' }}>
                      {d.dayName}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Today's Live Attendance Feed */}
          <div className="hrms-card" style={{ padding: '16px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
              <div>
                <h4 className="hrms-card-title" style={{ fontSize: '14px', margin: 0 }}>
                  Today's Live Punches ({todayRecordsList.filter(r => r.rec).length} / {allEmployees.length} Staff Checked In)
                </h4>
                <p className="hrms-card-desc" style={{ margin: '2px 0 0 0' }}>Real-time punches from Hikvision terminal &amp; web portal</p>
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[
                  { id: 'all', label: 'All' },
                  { id: 'working', label: 'Working' },
                  { id: 'late', label: 'Late' },
                  { id: 'left', label: 'Left' },
                  { id: 'on_break', label: 'On Break' },
                  { id: 'leave', label: 'On Leave' },
                  { id: 'not_punched', label: 'Not Punched' },
                ].map(f => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setDashboardFilter(f.id)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '16px',
                      fontSize: '11.5px',
                      fontWeight: 600,
                      border: 'none',
                      background: dashboardFilter === f.id ? '#004AAD' : '#F1F5F9',
                      color: dashboardFilter === f.id ? '#fff' : '#475569',
                      cursor: 'pointer',
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="hrms-table-container">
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
                  {todayRecordsList
                    .filter(item => {
                      if (dashboardFilter === 'working') return item.statusLabel === 'Working';
                      if (dashboardFilter === 'late') return item.statusLabel === 'Late';
                      if (dashboardFilter === 'left') return item.statusLabel === 'Left';
                      if (dashboardFilter === 'on_break') return item.statusLabel === 'On Break';
                      if (dashboardFilter === 'leave') return item.statusLabel === 'On Leave';
                      if (dashboardFilter === 'not_punched') return item.statusLabel === 'Not Punched';
                      return true;
                    })
                    .map(item => (
                      <tr key={item.emp.id}>
                        <td>
                          <strong>{item.emp.name}</strong>
                          <br />
                          <small className="org-sub-text">{item.emp.employeeId} • {item.emp.department}</small>
                        </td>
                        <td>
                          <span className={`hrms-badge ${item.tone}`}>
                            {item.statusLabel}
                          </span>
                        </td>
                        <td><strong>{item.inTime}</strong></td>
                        <td><strong>{item.outTime}</strong></td>
                        <td>{item.workDuration}</td>
                        <td><small className="org-sub-text">{item.source}</small></td>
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
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── 2. EMPLOYEES DIRECTORY TAB ── */}
      {section === 'employees' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ background: '#fff', borderRadius: '12px', padding: '16px 20px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <HrmsIcon name="users" size={16} /> Faculty &amp; Staff Attendance Directory
                </h3>
                <p style={{ fontSize: '12px', color: '#64748B', margin: '2px 0 0 0' }}>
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
                  background: '#F1F5F9',
                  color: '#475569',
                  border: '1px solid #CBD5E1',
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
                  border: '1px solid #CBD5E1',
                  fontSize: '12px',
                }}
              />
              <select
                value={empDirectoryDept}
                onChange={(e) => setEmpDirectoryDept(e.target.value)}
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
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
                      background: empDirectoryStatus === f.id ? '#004AAD' : '#F1F5F9',
                      color: empDirectoryStatus === f.id ? '#fff' : '#475569',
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
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '14px' }}>
            {filteredEmployeesList.map(item => (
              <div
                key={item.emp.id}
                style={{
                  background: '#fff',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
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
                    <h4 style={{ fontSize: '14px', fontWeight: 700, margin: '0 0 2px 0', color: '#0F172A' }}>
                      {item.emp.name}
                    </h4>
                    <span style={{ fontSize: '11px', color: '#004AAD', fontWeight: 700, background: '#EFF6FF', padding: '2px 6px', borderRadius: '4px' }}>
                      {item.emp.employeeId}
                    </span>
                    <span style={{ fontSize: '11px', color: '#64748B', marginLeft: '6px' }}>
                      {item.emp.department}
                    </span>
                  </div>
                  <span className={`hrms-badge ${item.tone}`}>
                    {item.statusLabel}
                  </span>
                </div>

                {(() => {
                  const sched = item.emp.workSchedule || {};
                  const isCustom = Boolean(sched.useCustomSchedule);
                  let timingStr = '09:00 AM - 06:00 PM';
                  if (isCustom && sched.startHour != null && sched.endHour != null) {
                    timingStr = `${fmt12h(`${sched.startHour}:${sched.startMinute || 0}`)} – ${fmt12h(`${sched.endHour}:${sched.endMinute || 0}`)}`;
                  }
                  return (
                    <>
                      <div style={{ fontSize: '12px', color: '#475569', background: '#F8FAFC', padding: '10px 12px', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>Shift: <strong>{timingStr}</strong></span>
                          <span className={`hrms-badge ${isCustom ? 'badge-type-flexible' : 'badge-draft'}`} style={{ fontSize: '10px' }}>
                            {isCustom ? 'Custom Schedule' : 'Standard Shift'}
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: '#64748B' }}>
                          <span>Grace: <strong>{sched.lateGraceMinutes ?? 15}m</strong> · Min: <strong>{sched.minWorkHours ?? 8}h</strong></span>
                          <span>WFH: <strong style={{ color: item.emp.allowWFH ? '#16A34A' : '#64748B' }}>{item.emp.allowWFH ? 'Granted' : 'Revoked'}</strong></span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', borderTop: '1px solid #E2E8F0', paddingTop: '4px' }}>
                          <span>Today: <strong>{item.inTime !== '—' ? `IN: ${item.inTime}` : 'No Punch'}</strong></span>
                          <span>Hikvision ID: <code>{item.emp.hikvisionId || '—'}</code></span>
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
                            background: '#F1F5F9',
                            color: '#004AAD',
                            border: '1px solid #CBD5E1',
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
          <div style={{ background: '#fff', borderRadius: '12px', padding: '14px 18px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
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
                      background: dateRangeType === t.id ? '#004AAD' : '#F1F5F9',
                      color: dateRangeType === t.id ? '#fff' : '#475569',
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
                    background: '#EFF6FF',
                    color: '#004AAD',
                    border: '1px solid #BFDBFE',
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
                    background: '#F8FAFC',
                    color: '#334155',
                    border: '1px solid #CBD5E1',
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
              </div>
            </div>

            {/* Date Pickers */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: '1', minWidth: '160px' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748B' }}>From:</span>
                <input
                  type="date"
                  value={format(startDate, 'yyyy-MM-dd')}
                  onChange={(e) => {
                    setStartDate(startOfDay(parseISO(e.target.value)));
                    setDateRangeType('custom');
                  }}
                  style={{ flex: 1, padding: '6px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: 600, color: '#0F172A', outline: 'none' }}
                />
              </div>
              <span style={{ color: '#94A3B8', fontWeight: 800 }}>→</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: '1', minWidth: '160px' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748B' }}>To:</span>
                <input
                  type="date"
                  value={format(endDate, 'yyyy-MM-dd')}
                  onChange={(e) => {
                    setEndDate(endOfDay(parseISO(e.target.value)));
                    setDateRangeType('custom');
                  }}
                  style={{ flex: 1, padding: '6px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: 600, color: '#0F172A', outline: 'none' }}
                />
              </div>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#0369A1', background: '#F0F9FF', padding: '6px 12px', borderRadius: '6px', whiteSpace: 'nowrap' }}>
                📅 Showing: {format(startDate, 'dd-MM-yyyy')} to {format(endDate, 'dd-MM-yyyy')}
              </span>
            </div>

            {/* Dynamic Employee 30-Day Salary Cycle Quick Selector */}
            {dateRangeType === 'salary_cycle' && (
              <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px dashed #E2E8F0', display: 'flex', alignItems: 'center', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
                <span style={{ fontSize: '11px', fontWeight: 800, color: '#475569', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                  👥 30-Day Cycles:
                </span>
                {allEmployees.map((emp) => {
                  const sDay = Number(emp.salaryDay || emp.workSchedule?.salaryDay || 10);
                  const cyc = getSalaryCycle(sDay, new Date());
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
                        border: isSelected ? '1.5px solid #004AAD' : '1px solid #CBD5E1',
                        background: isSelected ? '#EFF6FF' : '#FFF',
                        color: isSelected ? '#004AAD' : '#334155',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <span>👤 {emp.name}</span>
                      <span style={{ fontSize: '9px', background: isSelected ? '#004AAD' : '#F1F5F9', color: isSelected ? '#FFF' : '#64748B', padding: '1px 5px', borderRadius: '4px', fontWeight: 800 }}>
                        Day {sDay} ({format(cyc.start, 'dd MMM')} – {format(cyc.end, 'dd MMM')})
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Search, Department and Status Filter Bar ── */}
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', background: '#fff', borderRadius: '12px', padding: '12px 16px', border: '1px solid #e2e8f0' }}>
            {/* Search Input */}
            <div style={{ flex: '1', minWidth: '220px', display: 'flex', alignItems: 'center', gap: '8px', background: '#F8FAFC', border: '1px solid #CBD5E1', borderRadius: '8px', padding: '6px 12px' }}>
              <HrmsIcon name="search" size={14} style={{ color: '#64748B' }} />
              <input
                type="text"
                placeholder="Search employees by name, ID, or department..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '13px', color: '#0F172A' }}
              />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery('')} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#94A3B8' }}>×</button>
              )}
            </div>

            {/* Department Dropdown */}
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: 600, color: '#334155', background: '#fff', outline: 'none' }}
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
                    background: activeFilter === f.id ? '#0F172A' : '#F1F5F9',
                    color: activeFilter === f.id ? '#fff' : '#64748B',
                    cursor: 'pointer',
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748B', marginLeft: 'auto' }}>
              {filteredStats.length} Employee{filteredStats.length !== 1 ? 's' : ''} in view
            </div>
          </div>

          {/* ── Table Container ── */}
          <div className="hrms-table-container">
            {loading && (
              <div style={{ textAlign: 'center', padding: '24px', color: '#64748B', fontSize: '13px', fontWeight: 600 }}>
                Loading live attendance data from biometric records...
              </div>
            )}

            {!loading && filteredStats.length === 0 && (
              <div style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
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
                    const otMins = Math.max(0, workedMins - 480);
                    const shiftName = emp.workSchedule?.shiftName || '09:00 - 18:00';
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
                                <strong style={{ color: '#004AAD', fontSize: '13.5px' }}>{emp.name}</strong>
                                <br />
                                <small className="org-sub-text">
                                  <code>{emp.employeeId}</code> · {emp.department}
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
                          <strong style={{ color: inStr !== '—' ? '#0F172A' : '#94A3B8', fontSize: '13px' }}>
                            {inStr}
                          </strong>
                        </td>

                        {/* Out time */}
                        <td>
                          <strong style={{ color: outStr !== '—' ? '#0F172A' : '#94A3B8', fontSize: '13px' }}>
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
                    const shiftName = emp.workSchedule?.shiftName || '09:00 - 18:00';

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
                              <strong style={{ color: '#004AAD', fontSize: '13.5px' }}>{emp.name}</strong>
                              <br />
                              <small className="org-sub-text">
                                <code>{emp.employeeId}</code> · {emp.department}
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
                          <span style={{ color: '#2563EB', fontWeight: 800, background: '#DBEAFE', padding: '3px 8px', borderRadius: '4px', fontSize: '12px' }}>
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

      {/* ── 4. MESSAGES TAB (LIVE RTDB ANNOUNCEMENTS FEED) ── */}
      {section === 'messages' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ background: '#fff', borderRadius: '12px', padding: '16px 20px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <HrmsIcon name="bell" size={16} /> Announcements &amp; Broadcast Feed
                </h3>
                <p style={{ fontSize: '12px', color: '#64748B', margin: '2px 0 0 0' }}>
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
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontWeight: 700, fontSize: '13px', color: '#0F172A' }}>{msg.senderName || 'Institute Notice'}</span>
                    <span className="hrms-badge badge-paid" style={{ fontSize: '10px' }}>{msg.senderRole || 'Admin'}</span>
                  </div>
                  <span style={{ fontSize: '11px', color: '#94A3B8' }}>
                    {msg.timestamp ? new Date(msg.timestamp).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Recent'}
                  </span>
                </div>
                <p style={{ fontSize: '13px', color: '#334155', margin: 0, lineHeight: 1.5 }}>
                  {msg.text}
                </p>
              </div>
            ))}
          </div>

          <div style={{ background: '#F8FAFC', borderRadius: '12px', padding: '16px 20px', border: '1px dashed #CBD5E1', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#475569' }}>📢 Post New Broadcast Announcement</span>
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
                border: '1px solid #CBD5E1',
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
                background: newBroadcastText.trim() ? '#2563EB' : '#CBD5E1',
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
          <div style={{ background: '#fff', borderRadius: '12px', padding: '16px 20px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <HrmsIcon name="settings" size={16} /> Attendance &amp; Shift Settings
              </h3>
              <p style={{ fontSize: '12px', color: '#64748B', margin: '2px 0 0 0' }}>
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
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
              <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>SHIFT HOURS</span>
                <p style={{ fontSize: '14px', fontWeight: 700, color: '#0F172A', margin: '4px 0 0 0' }}>09:00 AM – 06:00 PM</p>
                <small style={{ color: '#64748B', fontSize: '11px' }}>9 hours window (1h lunch/break)</small>
              </div>
              <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>LATE GRACE THRESHOLD</span>
                <p style={{ fontSize: '14px', fontWeight: 700, color: '#D97706', margin: '4px 0 0 0' }}>15 Minutes</p>
                <small style={{ color: '#64748B', fontSize: '11px' }}>Arrival after 09:15 AM = Late Arrival</small>
              </div>
              <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>FULL-DAY MINIMUM</span>
                <p style={{ fontSize: '14px', fontWeight: 700, color: '#16A34A', margin: '4px 0 0 0' }}>8 Hours Required</p>
                <small style={{ color: '#64748B', fontSize: '11px' }}>Under 8 hours = Short Hours</small>
              </div>
              <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>HALF-DAY THRESHOLD</span>
                <p style={{ fontSize: '14px', fontWeight: 700, color: '#2563EB', margin: '4px 0 0 0' }}>4 Hours Required</p>
                <small style={{ color: '#64748B', fontSize: '11px' }}>Under 4 hours = Absent</small>
              </div>
            </div>
          </div>

          {/* Biometric Devices Health */}
          <div>
            <h4 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '10px', color: '#0F172A' }}>Biometric Terminals &amp; Hardware</h4>
            <div className="org-locations-grid">
              {initialBiometricDevices.map((dev) => {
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
            <h4 style={{ fontSize: '14px', fontWeight: 700, padding: '14px 16px 0 16px', margin: 0, color: '#0F172A' }}>Configured Shifts</h4>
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
                {initialShifts.map((s) => (
                  <tr key={s.id}>
                    <td><strong>{s.name}</strong></td>
                    <td>{fmt12h(s.start)}</td>
                    <td>{fmt12h(s.end)}</td>
                    <td>{s.graceMinutes} minutes</td>
                    <td>{s.workingHours} hours</td>
                    <td>
                      <span className="hrms-hrdash-chip">
                        {allEmployees.filter((e) => (e.workSchedule?.shiftName || (s.isDefault ? s.name : '')) === s.name).length} staff
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Corrections Queue (Read-Only) */}
          <div className="hrms-table-container">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', borderBottom: '1px solid #e2e8f0' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 700, margin: 0, color: '#0F172A' }}>Missed Punch &amp; Correction Requests</h4>
              <span className="hrms-badge badge-draft">Read-Only Queue</span>
            </div>
            <table className="hrms-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Reason</th>
                  <th>Requested In / Out</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {corrections.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.name}</strong>
                      <br />
                      <small className="org-sub-text">
                        Submitted {new Date(c.submittedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </small>
                    </td>
                    <td><span className="hrms-dept-pill">{c.date}</span></td>
                    <td>{c.type}</td>
                    <td className="att-reason-cell">{c.detail}</td>
                    <td>
                      {fmt12h(c.requestedIn)} → {fmt12h(c.requestedOut)}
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
                        <>
                          <br />
                          <small className="org-sub-text">by {c.decidedBy}</small>
                        </>
                      )}
                    </td>
                    <td>
                      <div className="hrms-btn-group">
                        <button
                          type="button"
                          className="hrms-btn-sm btn-pay"
                          disabled={c.status !== 'Pending'}
                          onClick={() => handleCorrection(c.id, 'Approved')}
                          title="Approve missed punch correction"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="hrms-btn-sm btn-undo"
                          disabled={c.status !== 'Pending'}
                          onClick={() => handleCorrection(c.id, 'Rejected')}
                          title="Reject missed punch correction"
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Employee Attendance Drilldown Modal (History & Calendar) ── */}
      {selectedEmpForModal && (
        <EmployeeAttendanceModal
          employee={selectedEmpForModal}
          isOpen={Boolean(selectedEmpForModal)}
          onClose={() => setSelectedEmpForModal(null)}
        />
      )}

      {/* ── Employee Shift Rules & Custom Schedule Modal ── */}
      {selectedEmpForSchedule && (
        <ScheduleEditor
          employee={selectedEmpForSchedule}
          isOpen={Boolean(selectedEmpForSchedule)}
          onClose={() => setSelectedEmpForSchedule(null)}
          readOnly={true}
        />
      )}
    </div>
  );
}
