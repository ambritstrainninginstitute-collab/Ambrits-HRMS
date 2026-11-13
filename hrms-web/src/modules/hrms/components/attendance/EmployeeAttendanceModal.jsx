import React, { useState, useEffect, useMemo } from 'react';
import {
  format,
  parseISO,
  eachDayOfInterval,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  subDays,
  subMonths,
  addMonths,
  isSameMonth,
  isSameDay,
} from 'date-fns';
import AttendanceService, { computeWorkBreak, fmtMins } from '../../../../services/AttendanceService';
import SettingsService from '../../../../services/SettingsService';
import AttendanceCalendar from '../../../../components/AttendanceCalendar';
import { getDynamicHolidayDetails, isDynamicHoliday } from '../../services/HrmsHolidayService';
import HrmsIcon from '../common/HrmsIcon';
import EditAttendanceTimeModal from '../../../../components/admin/EditAttendanceTimeModal';

import { attendanceRange, RANGE_TABS } from '../../services/attendanceRange';

function to12hTime(ts) {
  if (!ts) return '—';
  const d = ts?.toDate ? ts.toDate() : typeof ts === 'number' ? new Date(ts) : new Date(ts);
  if (!d || isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
}

export function formatLateDuration(mins) {
  if (!mins || mins <= 0) return '0m';
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  if (h > 0 && m > 0) return `${h}h ${m}m late`;
  if (h > 0) return `${h}h late`;
  return `${m}m late`;
}

export function formatLateCompact(mins) {
  if (!mins || mins <= 0) return '0m';
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

function SummaryCard({ value, label, color, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{
        background: '#fff',
        borderRadius: 10,
        padding: '12px 6px 10px',
        textAlign: 'center',
        border: '1px solid #e5e7eb',
        borderTopWidth: 3,
        borderTopColor: color,
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'transform 0.15s ease',
      }}
    >
      <div style={{ fontSize: 20, fontWeight: 800, color, lineHeight: 1.1, marginBottom: 4 }}>
        {value}
      </div>
      <div style={{ fontSize: 10, color: '#9ca3af', fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase' }}>
        {label}
      </div>
    </div>
  );
}

export default function EmployeeAttendanceModal({ employee, isOpen, onClose }) {
  if (!isOpen || !employee) return null;

  const [dateRangeType, setDateRangeType] = useState('last_30'); // 'last_30' | 'salary_cycle' | 'this_month' | 'all' | 'last_90'
  const [cyclesBack, setCyclesBack] = useState(0); // salary cycle only: 0 = current, 1 = previous...
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [activeView, setActiveView] = useState('calendar'); // 'calendar' | 'table'
  const [selectedDayRecord, setSelectedDayRecord] = useState(null);
  const [kpiModal, setKpiModal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [historyRecords, setHistoryRecords] = useState([]);
  const [holidayRev, setHolidayRev] = useState(0);
  const [editRecord, setEditRecord] = useState(null); // the punch HR is correcting
  const [reloadKey, setReloadKey] = useState(0);      // bumped after a correction so the numbers and calendar refresh

  useEffect(() => {
    const onHolidays = () => setHolidayRev(r => r + 1);
    window.addEventListener('ambrits_holidays_updated', onHolidays);
    return () => window.removeEventListener('ambrits_holidays_updated', onHolidays);
  }, []);

  // Fetch complete historical attendance records for this employee
  useEffect(() => {
    let active = true;
    setLoading(true);
    AttendanceService.getEmployeeHistory(employee, 365)
      .then((recs) => {
        if (active) {
          setHistoryRecords(recs || []);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.warn('[EmployeeAttendanceModal] History fetch failed:', err);
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [employee, reloadKey]);

  // Record lookup map by YYYY-MM-DD
  const recordMap = useMemo(() => {
    const map = {};
    historyRecords.forEach((r) => {
      const dk = r.dateKey || (typeof r.date === 'string' ? r.date.slice(0, 10) : r.date ? format(r.date?.toDate ? r.date.toDate() : new Date(r.date), 'yyyy-MM-dd') : '');
      if (dk) map[dk] = r;
    });
    return map;
  }, [historyRecords]);

  // Date range interval & active calendar month
  const { rangeStart, rangeEnd, rangeLabel, activeMonth } = useMemo(() => {
    const now = new Date();
    const r = attendanceRange(dateRangeType, employee, now, dateRangeType === 'salary_cycle' ? cyclesBack : 0);
    return { rangeStart: r.start, rangeEnd: r.end, rangeLabel: r.label, activeMonth: cyclesBack && dateRangeType === 'salary_cycle' ? r.end : now };
  }, [dateRangeType, employee, cyclesBack]);

  // Filtered days within selected range
  const filteredDayKeys = useMemo(() => {
    try {
      return eachDayOfInterval({ start: rangeStart, end: rangeEnd }).map((d) =>
        format(d, 'yyyy-MM-dd'),
      );
    } catch {
      return [];
    }
  }, [rangeStart, rangeEnd]);

  // Deduplicate records by date (100% identical to EmployeeDetailScreen.jsx)
  const dedupedRecords = useMemo(() => {
    const map = new Map();
    (historyRecords || []).forEach(r => {
      if (r.date) {
        if (!map.has(r.date)) map.set(r.date, r);
      } else if (r.id) {
        if (!map.has(r.id)) map.set(r.id, r);
      }
    });
    return Array.from(map.values()).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
  }, [historyRecords]);

  // Last 30 Days Summary (100% identical to EmployeeDetailScreen.jsx)
  const stats30 = useMemo(() => {
    const sorted30 = dedupedRecords.slice(0, 30);

    const presentDays   = sorted30.filter(r => r.status === 'present').length;
    const lateDays      = sorted30.filter(r => r.status === 'late').length;
    const leaveDays     = sorted30.filter(r => r.status === 'on_leave' || r.workStatus === 'on_leave').length;
    const absentDays    = sorted30.filter(r => r.status === 'absent' && !isDynamicHoliday(r.date || r.dateKey, employee.employeeId)).length;
    const attendedDays  = presentDays + lateDays;   // total days physically attended
    const totalWorkingDays = attendedDays + absentDays;
    
    // Attendance % = (attended days) / (attended + absent) * 100
    const attendancePct = totalWorkingDays > 0
      ? Math.round((attendedDays / totalWorkingDays) * 100)
      : 0;

    // avg late time: minutes after scheduled start time for each late record
    const lateRecs = sorted30.filter(r => r.status === 'late');
    let totalLateMin = 0;
    let countedLateRecs = 0;
    const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    
    lateRecs.forEach(r => {
      const cit = r.checkInTimeMs ? new Date(r.checkInTimeMs) : (r.checkInTime?.toDate ? r.checkInTime.toDate() : (r.checkInTime ? new Date(r.checkInTime) : null));
      if (!cit || isNaN(cit.getTime())) return;
      const dayName = DAY_NAMES[cit.getDay()];
      const empSched = employee?.workSchedule || {};
      const daySched = empSched.weeklySchedule?.[dayName];
      let sh = 9, sm = 0;
      if (empSched.useCustomSchedule && daySched && !daySched.isOff) {
        sh = daySched.startHour ?? sh;
        sm = daySched.startMinute ?? sm;
      } else if (empSched.useCustomSchedule && empSched.startHour !== undefined) {
        sh = empSched.startHour;
        sm = empSched.startMinute ?? 0;
      }
      const shiftStart = new Date(cit);
      shiftStart.setHours(sh, sm, 0, 0);
      const diffMin = Math.round((cit.getTime() - shiftStart.getTime()) / (1000 * 60));
      if (diffMin > 0) {
        totalLateMin += diffMin;
        countedLateRecs++;
      }
    });
    const avgLateMin = countedLateRecs > 0 ? Math.round(totalLateMin / countedLateRecs) : 0;

    return {
      presentDays: attendedDays,
      onTimeDays: presentDays,
      lateDays,
      leaveDays,
      absentDays,
      attendancePct,
      avgLateMin,
      lateCount: lateRecs.length,
      totalTracked: attendedDays + absentDays + leaveDays
    };
  }, [dedupedRecords, employee]);

  // Summary KPIs dynamically computed for the active date range (Last 30, Salary Cycle, This Month, Last 60)
  const activeRangeStats = useMemo(() => {
    const sKey = format(rangeStart, 'yyyy-MM-dd');
    const eKey = format(rangeEnd, 'yyyy-MM-dd');

    const rangeRecords = dedupedRecords.filter((r) => {
      const dk = r.date || r.dateKey || '';
      return dk >= sKey && dk <= eKey;
    });

    const presentDays   = rangeRecords.filter(r => r.status === 'present').length;
    const lateDays      = rangeRecords.filter(r => r.status === 'late').length;
    const leaveDays     = rangeRecords.filter(r => r.status === 'on_leave' || r.workStatus === 'on_leave' || r.status === 'leave').length;
    const absentDays    = rangeRecords.filter(r => r.status === 'absent' && !isDynamicHoliday(r.date || r.dateKey, employee.employeeId)).length;
    const attendedDays  = presentDays + lateDays;
    const totalWorkingDays = attendedDays + absentDays;

    const attendancePct = totalWorkingDays > 0
      ? Math.round((attendedDays / totalWorkingDays) * 100)
      : 0;

    const lateRecs = rangeRecords.filter(r => r.status === 'late');
    let totalLateMin = 0;
    let countedLateRecs = 0;
    const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

    lateRecs.forEach(r => {
      const cit = r.checkInTimeMs ? new Date(r.checkInTimeMs) : (r.checkInTime?.toDate ? r.checkInTime.toDate() : (r.checkInTime ? new Date(r.checkInTime) : null));
      if (!cit || isNaN(cit.getTime())) return;
      const dayName = DAY_NAMES[cit.getDay()];
      const empSched = employee?.workSchedule || {};
      const daySched = empSched.weeklySchedule?.[dayName];
      let sh = 9, sm = 0;
      if (empSched.useCustomSchedule && daySched && !daySched.isOff) {
        sh = daySched.startHour ?? sh;
        sm = daySched.startMinute ?? sm;
      } else if (empSched.useCustomSchedule && empSched.startHour !== undefined) {
        sh = empSched.startHour;
        sm = empSched.startMinute ?? 0;
      }
      const shiftStart = new Date(cit);
      shiftStart.setHours(sh, sm, 0, 0);
      const diffMin = Math.round((cit.getTime() - shiftStart.getTime()) / (1000 * 60));
      if (diffMin > 0) {
        totalLateMin += diffMin;
        countedLateRecs++;
      }
    });
    const avgLateMin = countedLateRecs > 0 ? Math.round(totalLateMin / countedLateRecs) : 0;

    return {
      presentDays: attendedDays,
      onTimeDays: presentDays,
      lateDays,
      leaveDays,
      absentDays,
      attendancePct,
      avgLateMin,
      lateCount: lateRecs.length,
      totalTracked: attendedDays + absentDays + leaveDays
    };
  }, [dedupedRecords, rangeStart, rangeEnd, employee]);

  // Compute Metrics: Present, Absent, Leaves, Late, Avg Late Time, Percentage
  const stats = useMemo(() => {
    let presentCount = 0;
    let lateCount = 0;
    let absentCount = 0;
    let leaveCount = 0;
    let totalLateMins = 0;
    let totalWorkedMins = 0;
    let workingDaysCount = 0;
    const baseCutoff = new Date('2026-07-27T00:00:00');
    const empJoinDate = employee.createdAt?.toDate ? employee.createdAt.toDate()
      : employee.createdAt ? new Date(employee.createdAt)
      : employee.joiningDate ? new Date(employee.joiningDate)
      : employee.joinDate ? new Date(employee.joinDate)
      : baseCutoff;
    const effectiveCutoff = (!isNaN(empJoinDate.getTime()) && empJoinDate > baseCutoff) ? empJoinDate : baseCutoff;

    filteredDayKeys.forEach((dk) => {
      const d = parseISO(dk);
      const isWorkingDay = SettingsService.isEmployeeWorkingOnDate(employee, d);
      const rec = recordMap[dk];
      const isWithinTracking = d >= effectiveCutoff;

      if (isWorkingDay && isWithinTracking) {
        workingDaysCount++;
      }

      if (rec) {
        const st = (rec.status || '').toLowerCase();
        const { workMins } = computeWorkBreak(rec);
        totalWorkedMins += workMins;

        if (st === 'present') {
          presentCount++;
        } else if (st === 'late') {
          presentCount++;
          lateCount++;
          // Compute late minutes
          const conf = SettingsService.getSettingsForUser(employee, d);
          const shiftStartMins = (conf.startHour ?? 9) * 60 + (conf.startMinute ?? 0);
          const cit = rec.checkInTimeMs
            ? new Date(rec.checkInTimeMs)
            : rec.checkInTime?.toDate
            ? rec.checkInTime.toDate()
            : new Date(rec.checkInTime);
          if (cit && !isNaN(cit.getTime())) {
            const punchMins = cit.getHours() * 60 + cit.getMinutes();
            const lateDiff = Math.max(0, punchMins - shiftStartMins);
            totalLateMins += lateDiff;
          }
        } else if (st === 'leave' || st === 'on_leave' || rec.workStatus === 'on_leave') {
          leaveCount++;
        } else if (st === 'absent' && isWorkingDay && isWithinTracking && !isDynamicHoliday(d, employee.employeeId)) {
          absentCount++;
        }
      } else if (isWorkingDay && d <= new Date() && isWithinTracking && !isDynamicHoliday(d, employee.employeeId)) {
        absentCount++;
      }
    });

    const avgLateMins = lateCount > 0 ? Math.round(totalLateMins / lateCount) : 0;
    const effectiveTotalDays = Math.max(1, presentCount + absentCount + leaveCount);
    const attendancePct = Math.round((presentCount / effectiveTotalDays) * 100);

    return {
      presentCount,
      lateCount,
      absentCount,
      leaveCount,
      avgLateMins,
      attendancePct,
      workingDaysCount,
      totalWorkedMins,
    };
  }, [filteredDayKeys, recordMap, employee]);

  // Calendar Grid generation for currentMonth
  const calendarDays = useMemo(() => {
    const mStart = startOfMonth(currentMonth);
    const mEnd = endOfMonth(mStart);
    const start = startOfWeek(mStart, { weekStartsOn: 0 }); // Sunday start
    const end = endOfWeek(mEnd, { weekStartsOn: 0 });
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const handleExportCSV = () => {
    const header = 'Date,Day,Status,Check In,Check Out,Worked Time,Late (mins),Source';
    const rows = filteredDayKeys.map((dk) => {
      const d = parseISO(dk);
      const dayName = format(d, 'EEEE');
      const rec = recordMap[dk];
      const isWorkingDay = SettingsService.isEmployeeWorkingOnDate(employee, d);

      let status = 'Off Day';
      let checkIn = '—';
      let checkOut = '—';
      let worked = '—';
      let lateMins = 0;
      let source = '—';

      if (rec) {
        status = (rec.status || '').toUpperCase();
        checkIn = to12hTime(rec.checkInTime);
        checkOut = to12hTime(rec.checkOutTime);
        const { workMins } = computeWorkBreak(rec);
        worked = fmtMins(workMins);
        source = rec.source || (rec.hikvisionId ? 'Biometric Device' : 'Web/Mobile');
        if ((rec.status || '').toLowerCase() === 'late') {
          const conf = SettingsService.getSettingsForUser(employee, d);
          const shiftStartMins = (conf.startHour ?? 9) * 60 + (conf.startMinute ?? 0);
          const cit = rec.checkInTimeMs
            ? new Date(rec.checkInTimeMs)
            : rec.checkInTime?.toDate
            ? rec.checkInTime.toDate()
            : new Date(rec.checkInTime);
          if (cit && !isNaN(cit.getTime())) {
            lateMins = Math.max(0, cit.getHours() * 60 + cit.getMinutes() - shiftStartMins);
          }
        }
      } else if (isWorkingDay && d <= new Date()) {
        status = 'ABSENT';
      }

      return `"${dk}","${dayName}","${status}","${checkIn}","${checkOut}","${worked}","${lateMins}","${source}"`;
    });

    const csvContent = [header, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Attendance_${employee.employeeId || 'Staff'}_${format(rangeStart, 'yyyyMMdd')}_${format(rangeEnd, 'yyyyMMdd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenKpiBreakdown = (type) => {
    const baseCutoff = new Date('2026-07-27T00:00:00');
    const empJoinDate = employee.createdAt?.toDate ? employee.createdAt.toDate()
      : employee.createdAt ? new Date(employee.createdAt)
      : employee.joiningDate ? new Date(employee.joiningDate)
      : employee.joinDate ? new Date(employee.joinDate)
      : baseCutoff;
    const effectiveCutoff = (!isNaN(empJoinDate.getTime()) && empJoinDate > baseCutoff) ? empJoinDate : baseCutoff;

    let title = '';
    let description = '';
    let badgeColor = '#16A34A';
    let badgeBg = '#DCFCE7';
    let items = [];

    filteredDayKeys.forEach((dk) => {
      const d = parseISO(dk);
      const isWorkingDay = SettingsService.isEmployeeWorkingOnDate(employee, d);
      const holidayInfo = getDynamicHolidayDetails(d, employee.employeeId);
      const rec = recordMap[dk];
      const isWithinTracking = d >= effectiveCutoff;
      const isPastOrToday = d <= new Date();

      const conf = SettingsService.getSettingsForUser(employee, d);
      const shiftStartMins = (conf.startHour ?? 9) * 60 + (conf.startMinute ?? 0);
      const shiftStartStr = `${String(conf.startHour ?? 9).padStart(2, '0')}:${String(conf.startMinute ?? 0).padStart(2, '0')}`;
      const shiftEndStr = `${String(conf.endHour ?? 18).padStart(2, '0')}:${String(conf.endMinute ?? 0).padStart(2, '0')}`;
      const shiftTiming = `${to12hTime(`${dk}T${shiftStartStr}:00`)} – ${to12hTime(`${dk}T${shiftEndStr}:00`)}`;

      let cit = null;
      let cot = null;
      let lateMins = 0;
      let workMins = 0;
      let st = '';

      if (rec) {
        st = (rec.status || '').toLowerCase();
        cit = rec.checkInTimeMs
          ? new Date(rec.checkInTimeMs)
          : rec.checkInTime?.toDate
          ? rec.checkInTime.toDate()
          : rec.checkInTime
          ? new Date(rec.checkInTime)
          : null;
        cot = rec.checkOutTimeMs
          ? new Date(rec.checkOutTimeMs)
          : rec.checkOutTime?.toDate
          ? rec.checkOutTime.toDate()
          : rec.checkOutTime
          ? new Date(rec.checkOutTime)
          : null;

        const workBreak = computeWorkBreak(rec);
        workMins = workBreak.workMins;

        if (cit && !isNaN(cit.getTime())) {
          const punchMins = cit.getHours() * 60 + cit.getMinutes();
          if (st === 'late' || punchMins > shiftStartMins + (conf.lateGraceMinutes ?? 15)) {
            lateMins = Math.max(0, punchMins - shiftStartMins);
          }
        }
      }

      const dayItem = {
        dateKey: dk,
        date: d,
        formattedDate: format(d, 'EEEE, dd MMM yyyy'),
        dayName: format(d, 'EEEE'),
        checkIn: cit && !isNaN(cit.getTime()) ? format(cit, 'hh:mm a') : '—',
        checkOut: cot && !isNaN(cot.getTime()) ? format(cot, 'hh:mm a') : (cit ? 'Active / Open' : '—'),
        workedFormatted: fmtMins(workMins),
        lateMins,
        lateFormatted: formatLateDuration(lateMins),
        isLate: st === 'late' || lateMins > 0,
        shiftTiming,
        shiftStartStr: to12hTime(`${dk}T${shiftStartStr}:00`),
        source: rec?.source || (rec?.hikvisionId ? 'Hikvision Biometric Terminal' : (rec ? 'Biometric / Web' : '—')),
        rec,
        isWorkingDay,
        holidayName: holidayInfo?.name,
      };

      if (type === 'present') {
        if (rec && (st === 'present' || st === 'late')) {
          items.push({
            ...dayItem,
            statusLabel: dayItem.isLate ? `Present (${dayItem.lateFormatted})` : 'Present (On Time)',
            statusTone: dayItem.isLate ? 'late' : 'present',
          });
        }
      } else if (type === 'absent') {
        const isDayHoliday = Boolean(holidayInfo || isDynamicHoliday(d, employee.employeeId));
        if (
          !isDayHoliday && (
            (rec && st === 'absent' && isWorkingDay && isWithinTracking) ||
            (!rec && isWorkingDay && isPastOrToday && isWithinTracking)
          )
        ) {
          items.push({
            ...dayItem,
            statusLabel: 'Absent · LOP Deduction',
            statusTone: 'absent',
            reason: 'No biometric punch recorded on scheduled working day. Loss of pay deduction applied.',
          });
        }
      } else if (type === 'leave') {
        if (rec && (st === 'leave' || st === 'on_leave' || rec.workStatus === 'on_leave')) {
          items.push({
            ...dayItem,
            statusLabel: 'Approved Leave',
            statusTone: 'leave',
            reason: rec.notes || rec.leaveReason || 'Approved institute leave (CL / SL / Comp-Off)',
          });
        }
      } else if (type === 'late') {
        if (rec && (st === 'late' || lateMins > 0)) {
          items.push({
            ...dayItem,
            statusLabel: `Late Arrival (${dayItem.lateFormatted})`,
            statusTone: 'late',
          });
        }
      } else if (type === 'rate') {
        if (isWorkingDay && isWithinTracking && isPastOrToday) {
          let cat = 'Absent';
          let tone = 'absent';
          if (rec) {
            if (st === 'leave' || st === 'on_leave' || rec.workStatus === 'on_leave') {
              cat = 'Approved Leave';
              tone = 'leave';
            } else if (dayItem.isLate) {
              cat = `Late (${dayItem.lateFormatted})`;
              tone = 'late';
            } else if (st === 'present') {
              cat = 'Present';
              tone = 'present';
            }
          }
          items.push({
            ...dayItem,
            statusLabel: cat,
            statusTone: tone,
          });
        }
      }
    });

    if (type === 'present') {
      title = 'Present Days Breakdown';
      description = `Showing all ${items.length} days ${employee.name} attended work (including ${stats.lateCount} late arrivals).`;
      badgeColor = '#16A34A';
      badgeBg = '#DCFCE7';
    } else if (type === 'absent') {
      title = 'Absent Days (LOP Deduction)';
      description = `Showing all ${items.length} days marked Absent without attendance punches on scheduled working days.`;
      badgeColor = '#DC2626';
      badgeBg = '#FEE2E2';
    } else if (type === 'leave') {
      title = 'Approved Leaves Breakdown';
      description = `Showing all ${items.length} days with approved leave status (CL / SL / Comp-Off).`;
      badgeColor = '#0a4ca3';
      badgeBg = '#dbe7f5';
    } else if (type === 'late') {
      title = 'Late Arrivals Breakdown';
      description = `Showing all ${items.length} days ${employee.name} arrived after scheduled shift start time.`;
      badgeColor = '#D97706';
      badgeBg = '#FEF3C7';
    } else if (type === 'rate') {
      title = 'Attendance Rate Analysis';
      description = `${stats.attendancePct}% overall rate across ${stats.workingDaysCount} scheduled working days (${stats.presentCount} present, ${stats.absentCount} absent, ${stats.leaveCount} leave).`;
      badgeColor = stats.attendancePct >= 85 ? '#16A34A' : stats.attendancePct >= 70 ? '#D97706' : '#DC2626';
      badgeBg = stats.attendancePct >= 85 ? '#DCFCE7' : stats.attendancePct >= 70 ? '#FEF3C7' : '#FEE2E2';
    }

    setKpiModal({
      type,
      title,
      description,
      badgeColor,
      badgeBg,
      items,
    });
  };

  const handleJumpToCalendarDay = (item) => {
    setKpiModal(null);
    setActiveView('calendar');
    setCurrentMonth(startOfMonth(item.date));
    setSelectedDayRecord({
      dateKey: item.dateKey,
      date: item.date,
      isWorkingDay: item.isWorkingDay,
      holidayName: item.holidayName,
      record: item.rec,
    });
  };

  return (
    <div className="hrms-modal-overlay" onClick={onClose} style={{ zIndex: 9999 }}>
      <div
        className="hrms-modal-content hrms-cal-modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '920px',
          width: '95%',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          padding: '24px',
          borderRadius: '16px',
          background: '#fff',
          boxShadow: '0 20px 45px rgba(0,0,0,0.2)',
          overflow: 'hidden',
        }}
      >
        {/* ── Modal Header ── */}
        <div
          className="hrms-cal-head"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            margin: '-24px -24px 16px',
            padding: '18px 24px',
            background: 'linear-gradient(180deg, #0a4ca3 0%, #083a7d 100%)',
            color: '#fff',
          }}
        >
          <div className="hrms-cal-who" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: '50%',
                background: 'rgba(255, 255, 255, 0.15)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 18,
                fontWeight: 800,
                border: '2px solid rgba(255, 255, 255, 0.35)',
              }}
            >
              {employee.name ? employee.name[0].toUpperCase() : '👤'}
            </div>
            <div>
              <div className="hrms-cal-id-row" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#fff', margin: 0 }}>
                  {employee.name}
                </h2>
                <code
                  style={{
                    background: 'rgba(255, 255, 255, 0.18)',
                    padding: '2px 6px',
                    borderRadius: 4,
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#fff',
                  }}
                >
                  {employee.employeeId || 'ID N/A'}
                </code>
                {(() => {
                  const displayHikId = (employee.hikvisionId && String(employee.hikvisionId).length <= 5)
                    ? String(employee.hikvisionId)
                    : (SettingsService._resolveKnownStaffSchedule(employee)?.hikvisionId || '');
                  if (!displayHikId) return null;
                  return (
                    <span
                      style={{
                        background: '#FEF3C7',
                        color: '#92400E',
                        fontSize: 10,
                        fontWeight: 800,
                        padding: '2px 6px',
                        borderRadius: 4,
                      }}
                    >
                      Hikvision #{displayHikId}
                    </span>
                  );
                })()}
                <span
                  style={{
                    background: '#F0FDF4',
                    color: '#166534',
                    fontSize: 10,
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 4,
                    border: '1px solid #BBF7D0',
                  }}
                >
                  ⏰ Shift: {SettingsService.getShiftSummary(employee)}
                </span>
              </div>
              <p className="hrms-cal-sub" style={{ margin: '2px 0 0', fontSize: '12px', color: 'rgba(255, 255, 255, 0.78)' }}>
                {employee.role || employee.designation || 'Faculty Member'} · {employee.department || 'Academic'} · {employee.email || 'No email registered'}
              </p>
            </div>
          </div>
          <div className="hrms-cal-actions" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={handleExportCSV}
              className="hrms-btn-sm btn-print"
              style={{ display: 'flex', alignItems: 'center', gap: 4 }}
            >
              <HrmsIcon name="fileText" size={13} /> Export CSV
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'rgba(255, 255, 255, 0.15)',
                border: 'none',
                width: 32,
                height: 32,
                borderRadius: '50%',
                fontSize: 16,
                fontWeight: 700,
                color: '#fff',
                cursor: 'pointer',
              }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* ── Range Selector & Mode Switcher ── */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', gap: 6, background: '#f9fafb', padding: '4px', borderRadius: 8 }}>
            {RANGE_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => { setDateRangeType(tab.id); setCyclesBack(0); }}
                style={{
                  border: 'none',
                  padding: '6px 12px',
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: dateRangeType === tab.id ? '#0a4ca3' : 'transparent',
                  color: dateRangeType === tab.id ? '#fff' : '#6b7280',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* History covers a year (the fetch above), so up to 11 cycles back. */}
          {dateRangeType === 'salary_cycle' && (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <button type="button" className="hrms-btn-sm" data-testid="cycle-prev" disabled={cyclesBack >= 11} onClick={() => setCyclesBack((n) => n + 1)}>‹ Previous cycle</button>
              <button type="button" className="hrms-btn-sm" data-testid="cycle-next" disabled={cyclesBack === 0} onClick={() => setCyclesBack((n) => n - 1)}>Next cycle ›</button>
            </div>
          )}

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              onClick={() => setActiveView('calendar')}
              style={{
                border: '1px solid #e5e7eb',
                padding: '6px 12px',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                background: activeView === 'calendar' ? '#eaf1fa' : '#fff',
                color: activeView === 'calendar' ? '#0a4ca3' : '#6b7280',
              }}
            >
              📅 Calendar Grid
            </button>
            <button
              type="button"
              onClick={() => setActiveView('table')}
              style={{
                border: '1px solid #e5e7eb',
                padding: '6px 12px',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                background: activeView === 'table' ? '#eaf1fa' : '#fff',
                color: activeView === 'table' ? '#0a4ca3' : '#6b7280',
              }}
            >
              📋 Detailed Log
            </button>
          </div>
        </div>

        {/* ── Dynamic Attendance Summary (Reactive to Range Selection) ── */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted, #6b7280)', marginBottom: 8, letterSpacing: 0.5, textTransform: 'uppercase' }}>
            {rangeLabel}
          </div>
          <div className="hrms-cal-stats" style={{
            display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)',
            gap: 8,
          }}>
            <SummaryCard value={activeRangeStats.presentDays} label="Present Days" color="#7ED957" onClick={() => handleOpenKpiBreakdown('present')} />
            <SummaryCard value={activeRangeStats.absentDays} label="Absent Days" color="#DC2626" onClick={() => handleOpenKpiBreakdown('absent')} />
            <SummaryCard value={activeRangeStats.leaveDays} label="Total Leaves" color="#0a4ca3" onClick={() => handleOpenKpiBreakdown('leave')} />
            <SummaryCard value={`${activeRangeStats.lateCount} times`} label="Late Arrivals" color="#D97706" onClick={() => handleOpenKpiBreakdown('late')} />
            <SummaryCard
              value={activeRangeStats.avgLateMin > 0 ? fmtMins(activeRangeStats.avgLateMin) : '—'}
              label="Avg Late Time" color="#0284C7"
            />
            <SummaryCard
              value={`${activeRangeStats.attendancePct}%`}
              label="Attendance %"
              color={activeRangeStats.attendancePct >= 80 ? '#7ED957' : '#D97706'}
              onClick={() => handleOpenKpiBreakdown('rate')}
            />
          </div>
        </div>

        {/* The counts above can cover two months while the grid below shows one; say so, or the numbers look wrong. */}
        {activeView === 'calendar' && dateRangeType === 'this_month' && !isSameMonth(rangeStart, rangeEnd) && (
          <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 8 }}>
            The calendar shows one month at a time. Use ◀ Prev to see {format(rangeStart, 'MMMM')}.
          </div>
        )}

        {/* ── Scrollable Body ── */}
        <div className="hrms-cal-body" style={{ flex: 1, overflowY: 'auto', paddingRight: 4 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#9ca3af' }}>
              Fetching live biometric punches and records...
            </div>
          ) : activeView === 'calendar' ? (
            <div style={{ padding: '4px 0' }}>
              <AttendanceCalendar
                records={dedupedRecords}
                employee={employee}
                showAdminActions
                allowedActions={['correct']}
                onCorrect={(rec) => setEditRecord(rec)}
                initialMonth={activeMonth}
                {...(dateRangeType !== 'this_month' ? { rangeStart, rangeEnd } : {})}
              />
              {editRecord && (
                <EditAttendanceTimeModal
                  record={{ ...editRecord, employeeName: editRecord.employeeName || employee.name }}
                  employee={employee}
                  dateKey={editRecord.date}
                  onClose={() => setEditRecord(null)}
                  onSuccess={() => { setEditRecord(null); setReloadKey((k) => k + 1); }}
                />
              )}
            </div>
          ) : (
            /* Detailed Punch Log (Table View) */
            <div className="hrms-table-container">
              <table className="hrms-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Day</th>
                    <th>Check In</th>
                    <th>Check Out</th>
                    <th>Hours Worked</th>
                    <th>Late Arrival</th>
                    <th>Source</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {[...filteredDayKeys].reverse().map((dk) => {
                    const d = parseISO(dk);
                    const rec = recordMap[dk];
                    const isWorkingDay = SettingsService.isEmployeeWorkingOnDate(employee, d);

                    let statusBadge = (
                      <span className="hrms-badge badge-draft">Off Day</span>
                    );
                    let checkIn = '—';
                    let checkOut = '—';
                    let duration = '—';
                    let lateStr = '—';
                    let source = '—';

                    if (rec) {
                      const st = (rec.status || '').toLowerCase();
                      checkIn = to12hTime(rec.checkInTime);
                      checkOut = to12hTime(rec.checkOutTime);
                      const { workMins } = computeWorkBreak(rec);
                      duration = fmtMins(workMins);
                      source =
                        rec.source ||
                        (rec.hikvisionId ? 'Hikvision Device' : 'Web Punch');

                      if (st === 'present') {
                        statusBadge = <span className="hrms-badge badge-paid">Present</span>;
                      } else if (st === 'late') {
                        statusBadge = <span className="hrms-badge badge-draft">Late</span>;
                      } else if (st === 'leave' || st === 'on_leave') {
                        statusBadge = (
                          <span className="hrms-badge badge-type-night">Leave</span>
                        );
                      } else if (st === 'absent') {
                        statusBadge = (
                          <span className="hrms-badge badge-danger">Absent</span>
                        );
                      }

                      const conf = SettingsService.getSettingsForUser(employee, d);
                      const shiftStartMins = (conf.startHour ?? 9) * 60 + (conf.startMinute ?? 0);
                      const cit = rec.checkInTimeMs
                        ? new Date(rec.checkInTimeMs)
                        : rec.checkInTime?.toDate
                        ? rec.checkInTime.toDate()
                        : rec.checkInTime
                        ? new Date(rec.checkInTime)
                        : null;
                      if (cit && !isNaN(cit.getTime())) {
                        const punchMins = cit.getHours() * 60 + cit.getMinutes();
                        if (st === 'late' || punchMins > shiftStartMins + (conf.lateGraceMinutes ?? 15)) {
                          const lateMins = Math.max(0, punchMins - shiftStartMins);
                          if (lateMins > 0) {
                            lateStr = formatLateDuration(lateMins);
                          }
                        }
                      }
                    } else if (isWorkingDay && d <= new Date()) {
                      statusBadge = <span className="hrms-badge badge-danger">Absent</span>;
                    }

                    return (
                      <tr key={dk}>
                        <td>
                          <strong>{format(d, 'dd/MM/yyyy')}</strong>
                        </td>
                        <td>{format(d, 'EEE')}</td>
                        <td>
                          <span style={{ color: checkIn !== '—' ? '#16A34A' : '#9ca3af', fontWeight: 600 }}>
                            {checkIn}
                          </span>
                        </td>
                        <td>
                          <span style={{ color: checkOut !== '—' ? '#1f2937' : '#9ca3af', fontWeight: 600 }}>
                            {checkOut}
                          </span>
                        </td>
                        <td>{duration}</td>
                        <td>
                          {lateStr !== '—' ? (
                            <span style={{ color: '#D97706', fontWeight: 700, background: '#FEF3C7', padding: '2px 8px', borderRadius: 6, border: '1px solid #FCD34D', fontSize: 11 }}>
                              {lateStr}
                            </span>
                          ) : (
                            <span style={{ color: '#d1d5db' }}>—</span>
                          )}
                        </td>
                        <td>
                          <small>{source}</small>
                        </td>
                        <td>{statusBadge}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── Drilldown KPI Breakdown Modal ── */}
        {kpiModal && (
          <div
            className="web-breakdown-modal-overlay"
            data-testid="kpi-breakdown-modal"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(15, 23, 42, 0.65)',
              backdropFilter: 'blur(4px)',
              zIndex: 99999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
            }}
            onClick={() => setKpiModal(null)}
          >
            <div
              className="web-breakdown-card"
              style={{
                background: '#FFFFFF',
                width: '100%',
                maxWidth: 640,
                maxHeight: '88vh',
                borderRadius: 16,
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                border: '1px solid #e5e7eb',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div
                style={{
                  padding: '16px 20px',
                  borderBottom: '1px solid #e5e7eb',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  background: '#f9fafb',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                    <span
                      style={{
                        background: kpiModal.badgeBg,
                        color: kpiModal.badgeColor,
                        padding: '3px 10px',
                        borderRadius: 12,
                        fontSize: 12,
                        fontWeight: 800,
                      }}
                    >
                      {kpiModal.items.length} {kpiModal.items.length === 1 ? 'Day' : 'Days'}
                    </span>
                    <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#1f2937' }}>
                      {kpiModal.title}
                    </h3>
                  </div>
                  <p style={{ margin: 0, fontSize: 12, color: '#6b7280' }}>
                    {kpiModal.description}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="close-kpi-breakdown-btn"
                  onClick={() => setKpiModal(null)}
                  style={{
                    background: '#f3f4f6',
                    border: 'none',
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    fontSize: 15,
                    color: '#6b7280',
                    cursor: 'pointer',
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  title="Close breakdown"
                >
                  ✕
                </button>
              </div>

              {/* Items List */}
              <div
                style={{
                  padding: '16px 20px',
                  overflowY: 'auto',
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  background: '#FAFAFA',
                }}
              >
                {kpiModal.items.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 20px', color: '#9ca3af' }}>
                    <div style={{ fontSize: 32, marginBottom: 8 }}>📋</div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#6b7280' }}>
                      No {kpiModal.type} days found
                    </div>
                    <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>
                      There are no dates in this selected period matching this attendance status.
                    </div>
                  </div>
                ) : (
                  kpiModal.items.map((item, idx) => (
                    <div
                      key={idx}
                      data-testid={`kpi-breakdown-item-${idx}`}
                      style={{
                        background: '#FFFFFF',
                        border: '1px solid #e5e7eb',
                        borderRadius: 12,
                        padding: '14px 16px',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      {/* Top Row: Date & Status Badge */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                        <span style={{ fontSize: 14, fontWeight: 800, color: '#1f2937' }}>
                          📅 {item.formattedDate}
                        </span>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 800,
                            padding: '3px 10px',
                            borderRadius: 12,
                            background:
                              item.statusTone === 'absent'
                                ? '#FEE2E2'
                                : item.statusTone === 'late'
                                ? '#FEF3C7'
                                : item.statusTone === 'leave'
                                ? '#dbe7f5'
                                : '#DCFCE7',
                            color:
                              item.statusTone === 'absent'
                                ? '#DC2626'
                                : item.statusTone === 'late'
                                ? '#D97706'
                                : item.statusTone === 'leave'
                                ? '#0a4ca3'
                                : '#16A34A',
                            border: `1px solid ${
                              item.statusTone === 'absent'
                                ? '#FCA5A5'
                                : item.statusTone === 'late'
                                ? '#FCD34D'
                                : item.statusTone === 'leave'
                                ? '#c5d8ee'
                                : '#86EFAC'
                            }`,
                          }}
                        >
                          {item.statusLabel}
                        </span>
                      </div>

                      {/* Middle Details Grid */}
                      {item.statusTone === 'absent' ? (
                        <div
                          style={{
                            background: '#FFF1F2',
                            border: '1px solid #FFE4E6',
                            borderRadius: 8,
                            padding: '10px 12px',
                            fontSize: 12,
                            color: '#9F1239',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 4,
                          }}
                        >
                          <div><strong>Scheduled Shift:</strong> {item.shiftTiming}</div>
                          <div>{item.reason}</div>
                        </div>
                      ) : item.statusTone === 'leave' ? (
                        <div
                          style={{
                            background: '#eaf1fa',
                            border: '1px solid #dbe7f5',
                            borderRadius: 8,
                            padding: '10px 12px',
                            fontSize: 12,
                            color: '#083a7d',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 4,
                          }}
                        >
                          <div><strong>Leave Type / Reason:</strong> {item.reason}</div>
                          <div>Scheduled Working Hours: {item.shiftTiming}</div>
                        </div>
                      ) : (
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(4, 1fr)',
                            gap: 10,
                            background: '#f9fafb',
                            padding: '10px 12px',
                            borderRadius: 8,
                            border: '1px solid #e5e7eb',
                            fontSize: 12,
                          }}
                        >
                          <div>
                            <span style={{ color: '#6b7280', fontSize: 10, fontWeight: 700, display: 'block', textTransform: 'uppercase' }}>Check In</span>
                            <strong style={{ color: item.checkIn !== '—' ? '#16A34A' : '#9ca3af' }}>{item.checkIn}</strong>
                          </div>
                          <div>
                            <span style={{ color: '#6b7280', fontSize: 10, fontWeight: 700, display: 'block', textTransform: 'uppercase' }}>Check Out</span>
                            <strong style={{ color: item.checkOut !== '—' ? '#1f2937' : '#9ca3af' }}>{item.checkOut}</strong>
                          </div>
                          <div>
                            <span style={{ color: '#6b7280', fontSize: 10, fontWeight: 700, display: 'block', textTransform: 'uppercase' }}>Duration</span>
                            <strong>{item.workedFormatted}</strong>
                          </div>
                          <div>
                            <span style={{ color: '#6b7280', fontSize: 10, fontWeight: 700, display: 'block', textTransform: 'uppercase' }}>Late Arrival</span>
                            {item.isLate ? (
                              <strong style={{ color: '#D97706' }}>{item.lateFormatted}</strong>
                            ) : (
                              <span style={{ color: '#16A34A', fontWeight: 600 }}>On Time</span>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Late Timing Explanation Bar if late */}
                      {item.isLate && (
                        <div
                          style={{
                            background: '#FFFBEB',
                            border: '1px solid #FDE68A',
                            borderRadius: 8,
                            padding: '8px 12px',
                            fontSize: 11.5,
                            color: '#92400E',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: 6,
                          }}
                        >
                          <span>
                            ⏰ Delay: <strong>{item.lateFormatted}</strong> (Punched at <strong>{item.checkIn}</strong> · Shift start: <strong>{item.shiftStartStr}</strong>)
                          </span>
                          <span style={{ color: '#B45309', fontWeight: 600 }}>
                            {item.source}
                          </span>
                        </div>
                      )}

                      {/* Action Bar */}
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 2 }}>
                        <button
                          type="button"
                          onClick={() => handleJumpToCalendarDay(item)}
                          style={{
                            background: '#FFFFFF',
                            border: '1px solid #d1d5db',
                            borderRadius: 6,
                            padding: '5px 12px',
                            fontSize: 11,
                            fontWeight: 700,
                            color: '#0a4ca3',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                          title="Jump to this date in calendar"
                        >
                          📅 View in Calendar →
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
