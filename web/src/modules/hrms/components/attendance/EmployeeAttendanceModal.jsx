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
import { getDynamicHolidayDetails } from '../../services/HrmsHolidayService';
import HrmsIcon from '../common/HrmsIcon';

function getSalaryCycle(salaryDay = 10, refDate = new Date()) {
  const day = Number(salaryDay) || 10;
  const start = new Date(refDate.getFullYear(), refDate.getMonth() - 1, day);
  const end = new Date(refDate.getFullYear(), refDate.getMonth(), day - 1);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

function to12hTime(ts) {
  if (!ts) return '—';
  const d = ts?.toDate ? ts.toDate() : typeof ts === 'number' ? new Date(ts) : new Date(ts);
  if (!d || isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
}

export default function EmployeeAttendanceModal({ employee, isOpen, onClose }) {
  if (!isOpen || !employee) return null;

  const [dateRangeType, setDateRangeType] = useState('salary_cycle'); // 'salary_cycle' | 'this_month' | 'last_30' | 'all'
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [activeView, setActiveView] = useState('calendar'); // 'calendar' | 'table'
  const [selectedDayRecord, setSelectedDayRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [historyRecords, setHistoryRecords] = useState([]);
  const [holidayRev, setHolidayRev] = useState(0);

  useEffect(() => {
    const onHolidays = () => setHolidayRev(r => r + 1);
    window.addEventListener('ambrits_holidays_updated', onHolidays);
    return () => window.removeEventListener('ambrits_holidays_updated', onHolidays);
  }, []);

  // Fetch complete historical attendance records for this employee
  useEffect(() => {
    let active = true;
    setLoading(true);
    AttendanceService.getEmployeeHistory(employee, 90)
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
  }, [employee]);

  // Record lookup map by YYYY-MM-DD
  const recordMap = useMemo(() => {
    const map = {};
    historyRecords.forEach((r) => {
      const dk = r.dateKey || r.date;
      if (dk) map[dk] = r;
    });
    return map;
  }, [historyRecords]);

  // Date range interval
  const { rangeStart, rangeEnd } = useMemo(() => {
    const now = new Date();
    if (dateRangeType === 'salary_cycle') {
      const sDay = Number(employee.salaryDay || employee.workSchedule?.salaryDay || employee.cycleCutoffDay || 10);
      const cycle = getSalaryCycle(sDay, now);
      return { rangeStart: cycle.start, rangeEnd: cycle.end };
    }
    if (dateRangeType === 'this_month') {
      return { rangeStart: startOfMonth(now), rangeEnd: endOfMonth(now) };
    }
    if (dateRangeType === 'last_30') {
      return { rangeStart: subDays(now, 30), rangeEnd: now };
    }
    // all
    return { rangeStart: subDays(now, 60), rangeEnd: now };
  }, [dateRangeType, employee]);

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

  // Compute Metrics: Present, Absent, Leaves, Late, Avg Late Time, Percentage
  const stats = useMemo(() => {
    let presentCount = 0;
    let lateCount = 0;
    let absentCount = 0;
    let leaveCount = 0;
    let totalLateMins = 0;
    let totalWorkedMins = 0;
    let workingDaysCount = 0;

    filteredDayKeys.forEach((dk) => {
      const d = parseISO(dk);
      const isWorkingDay = SettingsService.isEmployeeWorkingOnDate(employee, d);
      const rec = recordMap[dk];

      if (isWorkingDay) {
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
        } else if (st === 'absent' && isWorkingDay) {
          absentCount++;
        }
      } else if (isWorkingDay && d <= new Date()) {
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

  return (
    <div className="hrms-modal-overlay" onClick={onClose} style={{ zIndex: 9999 }}>
      <div
        className="hrms-modal-content"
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
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #E2E8F0',
            paddingBottom: '16px',
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: '50%',
                background: '#EFF6FF',
                color: '#0284C7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 18,
                fontWeight: 800,
                border: '2px solid #BAE6FD',
              }}
            >
              {employee.name ? employee.name[0].toUpperCase() : '👤'}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                  {employee.name}
                </h2>
                <code
                  style={{
                    background: '#F1F5F9',
                    padding: '2px 6px',
                    borderRadius: 4,
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#004AAD',
                  }}
                >
                  {employee.employeeId || 'ID N/A'}
                </code>
                {employee.hikvisionId && (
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
                    Hikvision #{employee.hikvisionId}
                  </span>
                )}
              </div>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748B' }}>
                {employee.role || employee.designation || 'Faculty Member'} · {employee.department || 'Academic'} · {employee.email || 'No email registered'}
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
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
                background: '#F1F5F9',
                border: 'none',
                width: 32,
                height: 32,
                borderRadius: '50%',
                fontSize: 16,
                fontWeight: 700,
                color: '#64748B',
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
          <div style={{ display: 'flex', gap: 6, background: '#F8FAFC', padding: '4px', borderRadius: 8 }}>
            {[
              { id: 'salary_cycle', label: 'Salary Cycle (11th-10th)' },
              { id: 'this_month', label: 'This Month' },
              { id: 'last_30', label: 'Last 30 Days' },
              { id: 'all', label: 'Last 60 Days' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDateRangeType(tab.id)}
                style={{
                  border: 'none',
                  padding: '6px 12px',
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: dateRangeType === tab.id ? '#004AAD' : 'transparent',
                  color: dateRangeType === tab.id ? '#fff' : '#64748B',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              onClick={() => setActiveView('calendar')}
              style={{
                border: '1px solid #E2E8F0',
                padding: '6px 12px',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                background: activeView === 'calendar' ? '#EFF6FF' : '#fff',
                color: activeView === 'calendar' ? '#004AAD' : '#64748B',
              }}
            >
              📅 Calendar Grid
            </button>
            <button
              type="button"
              onClick={() => setActiveView('table')}
              style={{
                border: '1px solid #E2E8F0',
                padding: '6px 12px',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                background: activeView === 'table' ? '#EFF6FF' : '#fff',
                color: activeView === 'table' ? '#004AAD' : '#64748B',
              }}
            >
              📋 Detailed Log
            </button>
          </div>
        </div>

        {/* ── High-Impact KPI Strip ── */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div
            style={{
              background: '#F0FDF4',
              border: '1px solid #DCFCE7',
              borderRadius: 12,
              padding: '12px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 22, fontWeight: 800, color: '#16A34A' }}>
              {stats.presentCount}
            </div>
            <div style={{ fontSize: 10, fontWeight: 800, color: '#15803D', letterSpacing: 0.5 }}>
              PRESENT DAYS
            </div>
            <small style={{ fontSize: 10, color: '#16A34A' }}>incl. {stats.lateCount} late</small>
          </div>

          <div
            style={{
              background: '#FEF2F2',
              border: '1px solid #FEE2E2',
              borderRadius: 12,
              padding: '12px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 22, fontWeight: 800, color: '#DC2626' }}>
              {stats.absentCount}
            </div>
            <div style={{ fontSize: 10, fontWeight: 800, color: '#B91C1C', letterSpacing: 0.5 }}>
              ABSENT DAYS
            </div>
            <small style={{ fontSize: 10, color: '#DC2626' }}>LOP Deduction</small>
          </div>

          <div
            style={{
              background: '#EFF6FF',
              border: '1px solid #DBEAFE',
              borderRadius: 12,
              padding: '12px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 22, fontWeight: 800, color: '#2563EB' }}>
              {stats.leaveCount}
            </div>
            <div style={{ fontSize: 10, fontWeight: 800, color: '#1D4ED8', letterSpacing: 0.5 }}>
              APPROVED LEAVES
            </div>
            <small style={{ fontSize: 10, color: '#2563EB' }}>CL / SL / Comp-Off</small>
          </div>

          <div
            style={{
              background: '#FFFBEB',
              border: '1px solid #FEF3C7',
              borderRadius: 12,
              padding: '12px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 22, fontWeight: 800, color: '#D97706' }}>
              {stats.avgLateMins}m
            </div>
            <div style={{ fontSize: 10, fontWeight: 800, color: '#B45309', letterSpacing: 0.5 }}>
              AVG LATE TIME
            </div>
            <small style={{ fontSize: 10, color: '#D97706' }}>
              across {stats.lateCount} arrivals
            </small>
          </div>

          <div
            style={{
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: 12,
              padding: '12px',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontSize: 22,
                fontWeight: 800,
                color: stats.attendancePct >= 85 ? '#16A34A' : stats.attendancePct >= 70 ? '#D97706' : '#DC2626',
              }}
            >
              {stats.attendancePct}%
            </div>
            <div style={{ fontSize: 10, fontWeight: 800, color: '#475569', letterSpacing: 0.5 }}>
              ATTENDANCE RATE
            </div>
            <small style={{ fontSize: 10, color: '#64748B' }}>
              {stats.workingDaysCount} working days
            </small>
          </div>
        </div>

        {/* ── Scrollable Body ── */}
        <div style={{ flex: 1, overflowY: 'auto', paddingRight: 4 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#94A3B8' }}>
              Fetching live biometric punches and records...
            </div>
          ) : activeView === 'calendar' ? (
            <div>
              {/* Month Switcher for Calendar */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                  padding: '4px 8px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                  style={{
                    border: '1px solid #CBD5E1',
                    background: '#fff',
                    borderRadius: 6,
                    padding: '4px 10px',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ◄ Prev Month
                </button>
                <strong style={{ fontSize: 15, color: '#0F172A' }}>
                  {format(currentMonth, 'MMMM yyyy')}
                </strong>
                <button
                  type="button"
                  onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                  style={{
                    border: '1px solid #CBD5E1',
                    background: '#fff',
                    borderRadius: 6,
                    padding: '4px 10px',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Next Month ►
                </button>
              </div>

              {/* Color Status Legend */}
              <div
                style={{
                  display: 'flex',
                  gap: 16,
                  justifyContent: 'center',
                  marginBottom: 12,
                  fontSize: 11,
                  fontWeight: 600,
                  color: '#64748B',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: '#16A34A' }} />
                  Present
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: '#D97706' }} />
                  Late
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: '#DC2626' }} />
                  Absent
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: '#2563EB' }} />
                  Leave
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: '#FEF3C7', border: '1px solid #FCD34D' }} />
                  Holiday
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: '#F1F5F9' }} />
                  Off Day / Sunday
                </div>
              </div>

              {/* Grid Headers */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, 1fr)',
                  gap: 6,
                  textAlign: 'center',
                  fontSize: 11,
                  fontWeight: 800,
                  color: '#64748B',
                  marginBottom: 6,
                }}
              >
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((w, i) => (
                  <div key={w} style={{ color: i === 0 ? '#DC2626' : '#64748B' }}>
                    {w}
                  </div>
                ))}
              </div>

              {/* Day Cells Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
                {calendarDays.map((day) => {
                  const dk = format(day, 'yyyy-MM-dd');
                  const inMonth = isSameMonth(day, currentMonth);
                  const isWorkingDay = SettingsService.isEmployeeWorkingOnDate(employee, day);
                  const holidayInfo = getDynamicHolidayDetails(day);
                  const rec = recordMap[dk];
                  const isFuture = day > new Date();

                  let bg = '#F8FAFC';
                  let border = '#E2E8F0';
                  let textColor = '#334155';
                  let badge = null;

                  if (isFuture) {
                    bg = '#FAFAFA';
                    textColor = '#CBD5E1';
                  } else if (holidayInfo) {
                    bg = '#FEF3C7';
                    border = '#FCD34D';
                    textColor = '#92400E';
                    badge = 'Hol';
                  } else if (!isWorkingDay) {
                    bg = '#F1F5F9';
                    border = '#E2E8F0';
                    badge = 'Off';
                  } else if (rec) {
                    const st = (rec.status || '').toLowerCase();
                    if (st === 'present') {
                      bg = '#DCFCE7';
                      border = '#86EFAC';
                      textColor = '#14532D';
                      badge = 'P';
                    } else if (st === 'late') {
                      bg = '#FEF3C7';
                      border = '#FCD34D';
                      textColor = '#78350F';
                      badge = 'Late';
                    } else if (st === 'leave' || st === 'on_leave') {
                      bg = '#DBEAFE';
                      border = '#93C5FD';
                      textColor = '#1E3A8A';
                      badge = 'Leave';
                    } else if (st === 'absent') {
                      bg = '#FEE2E2';
                      border = '#FCA5A5';
                      textColor = '#7F1D1D';
                      badge = 'A';
                    }
                  } else if (isWorkingDay) {
                    bg = '#FEE2E2';
                    border = '#FCA5A5';
                    textColor = '#7F1D1D';
                    badge = 'A';
                  }

                  const isSelected = selectedDayRecord && selectedDayRecord.dateKey === dk;

                  return (
                    <div
                      key={dk}
                      onClick={() => {
                        setSelectedDayRecord({
                          dateKey: dk,
                          date: day,
                          isWorkingDay,
                          holidayName: holidayInfo?.name,
                          record: rec,
                        });
                      }}
                      style={{
                        minHeight: 58,
                        borderRadius: 8,
                        border: isSelected ? '2px solid #004AAD' : `1px solid ${border}`,
                        background: bg,
                        color: textColor,
                        padding: '6px',
                        cursor: 'pointer',
                        opacity: inMonth ? 1 : 0.45,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        boxShadow: isSelected ? '0 0 0 2px rgba(0,74,173,0.2)' : 'none',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 12, fontWeight: 700 }}>{format(day, 'd')}</span>
                        {badge && (
                          <span
                            style={{
                              fontSize: 9,
                              fontWeight: 800,
                              textTransform: 'uppercase',
                              padding: '1px 4px',
                              borderRadius: 3,
                              background: 'rgba(0,0,0,0.06)',
                            }}
                          >
                            {badge}
                          </span>
                        )}
                      </div>
                      {rec?.checkInTime && (
                        <div style={{ fontSize: 9, fontWeight: 600, color: '#475569' }}>
                          In: {to12hTime(rec.checkInTime)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Day Drill-Down Inspection Card */}
              {selectedDayRecord && (
                <div
                  style={{
                    marginTop: 16,
                    padding: '14px',
                    borderRadius: 10,
                    background: '#F8FAFC',
                    border: '1px solid #CBD5E1',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 8,
                    }}
                  >
                    <h4 style={{ margin: 0, fontSize: 14, color: '#0F172A', fontWeight: 800 }}>
                      Inspection: {format(selectedDayRecord.date, 'EEEE, dd MMMM yyyy')}
                    </h4>
                    <button
                      type="button"
                      onClick={() => setSelectedDayRecord(null)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#64748B',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      ✕ Close
                    </button>
                  </div>
                  {selectedDayRecord.record ? (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(4, 1fr)',
                        gap: 8,
                        fontSize: 12,
                      }}
                    >
                      <div>
                        <span style={{ color: '#64748B' }}>Check In:</span>{' '}
                        <strong>{to12hTime(selectedDayRecord.record.checkInTime)}</strong>
                      </div>
                      <div>
                        <span style={{ color: '#64748B' }}>Check Out:</span>{' '}
                        <strong>{to12hTime(selectedDayRecord.record.checkOutTime)}</strong>
                      </div>
                      <div>
                        <span style={{ color: '#64748B' }}>Worked Time:</span>{' '}
                        <strong>
                          {fmtMins(computeWorkBreak(selectedDayRecord.record).workMins)}
                        </strong>
                      </div>
                      <div>
                        <span style={{ color: '#64748B' }}>Source:</span>{' '}
                        <strong>
                          {selectedDayRecord.record.source ||
                            (selectedDayRecord.record.hikvisionId
                              ? 'Hikvision Biometric'
                              : 'Web Punch')}
                        </strong>
                      </div>
                    </div>
                  ) : (
                    <p style={{ margin: 0, fontSize: 12, color: '#64748B' }}>
                      {selectedDayRecord.holidayName
                        ? `🎉 Declared Institute Holiday: ${selectedDayRecord.holidayName}`
                        : selectedDayRecord.isWorkingDay
                        ? '❌ No biometric punch or attendance recorded on this scheduled working day (Marked Absent).'
                        : '🌴 Scheduled Weekly Holiday / Non-Working Day.'}
                    </p>
                  )}
                </div>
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
                  {filteredDayKeys.map((dk) => {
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
                        const conf = SettingsService.getSettingsForUser(employee, d);
                        const shiftStartMins = (conf.startHour ?? 9) * 60 + (conf.startMinute ?? 0);
                        const cit = rec.checkInTimeMs
                          ? new Date(rec.checkInTimeMs)
                          : rec.checkInTime?.toDate
                          ? rec.checkInTime.toDate()
                          : new Date(rec.checkInTime);
                        if (cit && !isNaN(cit.getTime())) {
                          const lateMins = Math.max(
                            0,
                            cit.getHours() * 60 + cit.getMinutes() - shiftStartMins,
                          );
                          lateStr = `+${lateMins}m`;
                        }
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
                    } else if (isWorkingDay && d <= new Date()) {
                      statusBadge = <span className="hrms-badge badge-danger">Absent</span>;
                    }

                    return (
                      <tr key={dk}>
                        <td>
                          <strong>{format(d, 'dd MMM yyyy')}</strong>
                        </td>
                        <td>{format(d, 'EEE')}</td>
                        <td>
                          <span style={{ color: checkIn !== '—' ? '#16A34A' : '#94A3B8', fontWeight: 600 }}>
                            {checkIn}
                          </span>
                        </td>
                        <td>
                          <span style={{ color: checkOut !== '—' ? '#0F172A' : '#94A3B8', fontWeight: 600 }}>
                            {checkOut}
                          </span>
                        </td>
                        <td>{duration}</td>
                        <td>
                          {lateStr !== '—' ? (
                            <span style={{ color: '#D97706', fontWeight: 700 }}>{lateStr}</span>
                          ) : (
                            <span style={{ color: '#CBD5E1' }}>—</span>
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
      </div>
    </div>
  );
}
