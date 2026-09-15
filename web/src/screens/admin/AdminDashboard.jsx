import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { format, subDays } from 'date-fns';
import { collection, onSnapshot, getDocs, query, where } from 'firebase/firestore';
import { firestore } from '../../config/firebase';
import { COLLECTIONS, ATTENDANCE_STATUS } from '../../config/constants';
import AttendanceService, { getTodayKey } from '../../services/AttendanceService';
import LeaveService from '../../services/LeaveService';
import settingsService from '../../services/settingsService';
import './AdminDashboard.css';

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
  if (record.checkOutTime || record.checkOutTimeMs) return { color: D.red, soft: D.redSoft, label: 'LEFT' };
  if (record.workStatus === 'on_break' || record.workStatus === 'break') return { color: D.blue, soft: D.blueSoft, label: 'BREAK' };
  if (record.workStatus === 'client_visit') return { color: D.violet, soft: D.violetSoft, label: 'FIELD' };
  if (record.workStatus === 'overtime') return { color: D.red, soft: D.redSoft, label: 'OT' };
  if (record.isWFH) return { color: D.teal, soft: D.tealSoft, label: 'WFH' };
  if (record.status === 'late' || record.status === ATTENDANCE_STATUS.LATE) return { color: D.orange, soft: D.orangeSoft, label: 'LATE' };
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

function formatTime(val) {
  if (!val) return '--:--';
  let d;
  if (val?.toDate && typeof val.toDate === 'function') {
    d = val.toDate();
  } else if (typeof val === 'number') {
    d = new Date(val);
  } else if (val?.seconds !== undefined) {
    d = new Date(val.seconds * 1000);
  } else {
    d = new Date(val);
  }
  return (d && !isNaN(d.getTime())) ? format(d, 'hh:mm a') : '--:--';
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [records, setRecords] = useState(() => AttendanceService.getCachedRecords(getTodayKey()) || []);
  const [employeesList, setEmployeesList] = useState(() => {
    try {
      const cached = sessionStorage.getItem('ambrits_employees_cache');
      return cached ? JSON.parse(cached) : [];
    } catch { return []; }
  });
  const [activeFilter, setActiveFilter] = useState('all');
  const [loading, setLoading] = useState(() => {
    const cached = AttendanceService.getCachedRecords(getTodayKey());
    return cached && cached.length > 0 ? false : true;
  });
  const [weeklyTrend, setWeeklyTrend] = useState([]);
  const [unreadAlertsCount, setUnreadAlertsCount] = useState(0);
  const pastRangeRef = useRef({});

  useEffect(() => {
    LeaveService.cleanOldAlerts().catch(() => {});
    const unsub = LeaveService.subscribeUnreadAlertsCount(count => {
      setUnreadAlertsCount(count || 0);
    });
    return () => unsub();
  }, []);

  // Fetch employees list (one-time cached fetch instead of permanent onSnapshot to save reads)
  useEffect(() => {
    let isMounted = true;
    const loadEmployees = async () => {
      try {
        const cached = sessionStorage.getItem('ambrits_employees_cache');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0 && isMounted) {
            setEmployeesList(parsed);
          }
        }
        const q = query(collection(firestore, COLLECTIONS.USERS), where('role', '!=', 'admin'));
        const snap = await getDocs(q);
        const emps = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        try { sessionStorage.setItem('ambrits_employees_cache', JSON.stringify(emps)); } catch {}
        if (isMounted) setEmployeesList(emps);
      } catch (err) {
        console.warn('Failed to load employees list:', err);
      }
    };
    loadEmployees();
    return () => { isMounted = false; };
  }, []);


  // Subscribe to today's attendance records
  useEffect(() => {
    const dateKey = getTodayKey();
    const unsub = AttendanceService.subscribeToDate(dateKey, (data) => {
      setRecords(data || []);
      setLoading(false);
    }, (err) => {
      console.warn('Today attendance query error', err);
      setLoading(false);
    });
    return () => {
      unsub();
    };
  }, []);

  // Fetch weekly trend data (fetch past 6 days once on mount)
  useEffect(() => {
    let isMounted = true;
    const fetchWeeklyTrend = async () => {
      try {
        const pastDays = [6, 5, 4, 3, 2, 1].map(i => format(subDays(new Date(), i), 'yyyy-MM-dd'));
        const startKey = pastDays[0];
        const endKey   = pastDays[pastDays.length - 1];
        const rangeMap = await AttendanceService.getRecordsInRange(startKey, endKey) || {};

        if (isMounted) {
          pastRangeRef.current = rangeMap;
          const todayKey = getTodayKey();
          const trend = [6, 5, 4, 3, 2, 1, 0].map(i => {
            const d = subDays(new Date(), i);
            const dk = format(d, 'yyyy-MM-dd');
            const isToday = dk === todayKey;
            const recs = isToday ? records : (rangeMap[dk] || []);
            const count = recs.filter(r => (r.status || '').toLowerCase() !== 'absent' && (r.checkInTime || r.checkInTimeMs)).length;
            return { label: format(d, 'EEE'), value: count, dateKey: dk };
          });
          setWeeklyTrend(trend);
        }
      } catch (err) {
        console.warn('Failed to fetch weekly trend', err);
      }
    };
    fetchWeeklyTrend();
    return () => { isMounted = false; };
  }, []);

  // Live-merge today's slice of weekly trend when today's records update (0ms delay)
  useEffect(() => {
    const todayKey = getTodayKey();
    const trend = [6, 5, 4, 3, 2, 1, 0].map(i => {
      const d = subDays(new Date(), i);
      const dk = format(d, 'yyyy-MM-dd');
      const isToday = dk === todayKey;
      const recs = isToday ? records : (pastRangeRef.current[dk] || []);
      const count = recs.filter(r => (r.status || '').toLowerCase() !== 'absent' && (r.checkInTime || r.checkInTimeMs)).length;
      return { label: format(d, 'EEE'), value: count, dateKey: dk };
    });
    setWeeklyTrend(trend);
  }, [records]);

  // Filter scheduled vs off employees
  const { scheduledStaff, offStaff } = useMemo(() => {
    const today = new Date();
    const sched = [];
    const off = [];
    employeesList.forEach(emp => {
      if (settingsService.isEmployeeWorkingOnDate(emp, today)) {
        sched.push(emp);
      } else {
        off.push(emp);
      }
    });
    return { scheduledStaff: sched, offStaff: off };
  }, [employeesList]);

  // Helper to check if a record is checked out
  const isCheckedOut = (r) => !!r.checkOutTime || !!r.checkOutTimeMs;
  const isLate = (r) => (r.status || '').toLowerCase() === 'late';
  const isLeave = (r) => (r.status || '').toLowerCase() === 'leave' || r.workStatus === 'on_leave';

  // Stats calculation
  const workingCount = records.filter(r => !isCheckedOut(r) && !isLate(r) && !isLeave(r) && r.workStatus !== 'on_break' && r.workStatus !== 'break' && r.workStatus !== 'offline' && r.workStatus !== 'client_visit').length;
  const wfhCount = records.filter(r => !isCheckedOut(r) && r.isWFH).length;
  const breakCount = records.filter(r => !isCheckedOut(r) && (r.workStatus === 'on_break' || r.workStatus === 'break')).length;
  const fieldCount = records.filter(r => !isCheckedOut(r) && r.workStatus === 'client_visit').length;

  const presentCount = workingCount + breakCount + fieldCount;
  const lateCount = records.filter(r => !isCheckedOut(r) && isLate(r) && !isLeave(r)).length;
  const leaveCount = records.filter(r => isLeave(r)).length;
  const totalLeft = records.filter(r => isCheckedOut(r) && !isLeave(r)).length;

  const totalScheduled = scheduledStaff.length || 5;
  const totalCheckedIn = presentCount + lateCount;
  const pendingCount = Math.max(0, totalScheduled - (totalCheckedIn + totalLeft) - leaveCount);
  const attendanceRate = totalScheduled > 0 ? Math.round(totalCheckedIn / totalScheduled * 100) : 100;

  // Ring circular progress math
  const RING_R = 36;
  const RING_C = 2 * Math.PI * RING_R;
  const ringFill = RING_C * (attendanceRate / 100);

  // Filtered records
  const filteredRecords = useMemo(() => {
    if (activeFilter === 'off') {
      const checkedInEmpIds = new Set(records.map(r => r.userId || r.employeeId));
      return offStaff
        .filter(emp => !checkedInEmpIds.has(emp.id) && !checkedInEmpIds.has(emp.employeeId))
        .map(emp => ({
          id: `off_${emp.id}`,
          employeeId: emp.employeeId || emp.id,
          employeeName: emp.name,
          userId: emp.id,
          isOffDay: true,
          workStatus: 'offline',
          checkInTime: null,
          checkOutTime: null,
        }));
    }

    return records.filter(r => {
      if (activeFilter === 'all') return true;
      if (activeFilter === 'working') return !isCheckedOut(r) && (r.workStatus === 'working' || !r.workStatus);
      if (activeFilter === 'wfh') return !isCheckedOut(r) && r.isWFH;
      if (activeFilter === 'on_break') return !isCheckedOut(r) && (r.workStatus === 'on_break' || r.workStatus === 'break');
      if (activeFilter === 'client_visit') return !isCheckedOut(r) && r.workStatus === 'client_visit';
      if (activeFilter === 'on_leave') return r.workStatus === 'on_leave';
      if (activeFilter === 'left') return isCheckedOut(r);
      return true;
    });
  }, [records, activeFilter, offStaff]);

  const [breakdownModal, setBreakdownModal] = useState(null);

  const handleOpenBreakdown = (type) => {
    let title = '';
    let items = [];

    if (type === 'active') {
      title = '🟢 Active Staff (Working / On Break / Client Visit)';
      items = records.filter(r => !isCheckedOut(r) && !isLeave(r)).map(r => ({
        empName: r.employeeName || 'Employee',
        employeeId: r.employeeId || r.userId,
        checkInTime: r.checkInTime || r.checkInTimeMs,
        checkOutTime: null,
        status: (r.status || '').toLowerCase() === 'late' ? 'Late' : (r.workStatus || 'working'),
        date: r.date || getTodayKey(),
      }));
    } else if (type === 'late') {
      title = '🟠 Late Check-Ins Today';
      items = records.filter(r => !isCheckedOut(r) && isLate(r) && !isLeave(r)).map(r => ({
        empName: r.employeeName || 'Employee',
        employeeId: r.employeeId || r.userId,
        checkInTime: r.checkInTime || r.checkInTimeMs,
        checkOutTime: r.checkOutTime || r.checkOutTimeMs,
        status: 'late',
        date: r.date || getTodayKey(),
      }));
    } else if (type === 'left') {
      title = '🔴 Checked Out Today';
      items = records.filter(r => isCheckedOut(r) && !isLeave(r)).map(r => ({
        empName: r.employeeName || 'Employee',
        employeeId: r.employeeId || r.userId,
        checkInTime: r.checkInTime || r.checkInTimeMs,
        checkOutTime: r.checkOutTime || r.checkOutTimeMs,
        status: 'checked_out',
        date: r.date || getTodayKey(),
      }));
    } else if (type === 'leave') {
      title = '⚪ On Leave Today';
      items = records.filter(r => isLeave(r)).map(r => ({
        empName: r.employeeName || 'Employee',
        employeeId: r.employeeId || r.userId,
        checkInTime: null,
        checkOutTime: null,
        status: 'on_leave',
        date: r.date || getTodayKey(),
      }));
    } else if (type === 'off') {
      title = '🟣 Weekend / Scheduled Off Staff';
      items = offStaff.map(emp => ({
        empName: emp.name || 'Employee',
        employeeId: emp.employeeId || emp.id,
        checkInTime: null,
        checkOutTime: null,
        status: 'Weekend / Off',
        date: getTodayKey(),
      }));
    } else if (type === 'pending' || type === 'absent') {
      title = '❌ Today Absences (Scheduled but Not Checked In)';
      const checkedInEmpIds = new Set(records.map(r => r.employeeId || r.userId));
      items = scheduledStaff.filter(emp => !checkedInEmpIds.has(emp.id) && !checkedInEmpIds.has(emp.employeeId)).map(emp => ({
        empName: emp.name || 'Employee',
        employeeId: emp.employeeId || emp.id,
        checkInTime: null,
        checkOutTime: null,
        status: 'absent',
        date: getTodayKey(),
      }));
    }

    setBreakdownModal({ type, title, items });
  };

  const headerDate = format(new Date(), 'EEEE · dd-MM-yyyy');

  return (
    <div className="mobile-admin-dashboard">
      {/* App Header matching mobile */}
      <div className="mobile-app-header">
        <div>
          <div className="header-brand-top">Ambrits</div>
          <div className="header-brand-bottom">Attendance</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            className="notification-bell"
            data-testid="notification-bell"
            style={{
              background: '#F1F5F9',
              border: 'none',
              borderRadius: 10,
              width: 36,
              height: 36,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              cursor: 'pointer',
            }}
            onClick={() => navigate('/requests')}
            title="Notifications & Alerts"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#004AAD">
              <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2Zm6-6V11a6 6 0 0 0-5-5.9V4a1 1 0 0 0-2 0v1.1A6 6 0 0 0 6 11v5l-2 2v1h16v-1l-2-2Z"/>
            </svg>
            {unreadAlertsCount > 0 && (
              <span style={{
                position: 'absolute',
                top: -2,
                right: -2,
                background: '#DC2626',
                color: '#FFF',
                fontSize: '0.65rem',
                fontWeight: 800,
                minWidth: 16,
                height: 16,
                borderRadius: 99,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 4px',
              }}>
                {unreadAlertsCount > 99 ? '99+' : unreadAlertsCount}
              </span>
            )}
          </button>
          <div className="header-date-badge">{headerDate}</div>
        </div>
      </div>

      <div className="mobile-dashboard-content">
        {/* ── Section 1: Hero Beacon Box ── */}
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
                {offStaff.length > 0 && <span> ({offStaff.length} weekend/off)</span>}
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
            {offStaff.length > 0 ? (
              <div className="seg-legend-item" data-testid="stat-off" style={{ cursor: 'pointer' }} onClick={() => handleOpenBreakdown('off')}>
                <span className="seg-dot" style={{ background: D.purple }} />Off {offStaff.length}
              </div>
            ) : (
              <div className="seg-legend-item" data-testid="stat-pending" style={{ cursor: 'pointer' }} onClick={() => handleOpenBreakdown('pending')}>
                <span className="seg-dot" style={{ background: D.ink3 }} />Absent {pendingCount}
              </div>
            )}
          </div>
        </div>

        {/* ── Section 2: Attendance Rate Ring Card ── */}
        <div className="mobile-ring-card attendance-rate-chart" data-testid="attendance-rate-chart">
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
              {presentCount} active right now · {lateCount} late · {offStaff.length} off/weekend
            </div>
          </div>
        </div>

        {/* ── Section 3: 7-Day Pulse Trend Card ── */}
        <div className="mobile-pulse-card pulse-trend-chart" data-testid="pulse-trend-chart">
          <div className="pulse-header">
            <span className="pulse-title">7-Day Pulse</span>
            <span className="pulse-sub">Weekly attendance checkins</span>
          </div>
          <div className="pulse-bars">
            {weeklyTrend.map((t, idx) => {
              const pulseMax = Math.max(1, ...weeklyTrend.map(d => d.value));
              const heightPct = `${(t.value / pulseMax) * 100}%`;
              const isToday = t.dateKey === getTodayKey();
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

        {/* ── Section 4: Filter Chips ── */}
        <div className="mobile-filter-bar" data-testid="filter-bar">
          {FILTER_OPTIONS.map(f => (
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

        {/* ── Section 5: Employee Attendance Record Feed ── */}
        <div className="mobile-records-list" data-testid="employee-feed-list">
          {loading ? (
            <div style={{ textAlign: 'center', padding: 30, color: D.ink3 }}>Loading records...</div>
          ) : filteredRecords.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: D.ink3 }}>No attendance records found</div>
          ) : (
            filteredRecords.map(item => {
              const tone = toneFor(item);
              const stillIn = !isCheckedOut(item) && !item.isOffDay;

              return (
                <div key={item.id} className="record-card employee-feed-card" data-testid="employee-feed-card">
                  <div className="record-left-bar" style={{ background: tone.color }} />
                  <div className="record-body">
                    <div className="record-top-row">
                      <div className="record-name-row">
                        <span className="record-dot" style={{ background: tone.color }} />
                        <span className="record-name employee-name" data-testid="employee-name">{item.employeeName || 'Employee'}</span>
                        <span className="record-id">ID: {item.employeeId || '—'}</span>
                      </div>
                      <span className="tag-pill employee-status" data-testid="employee-status" style={{ background: tone.soft, color: tone.color }}>
                        {tone.label}
                      </span>
                    </div>

                    <div className="record-times-row">
                      <div className="record-time-col">
                        <span className="time-lbl">IN</span>
                        <span className="time-val" style={{ color: D.green }}>
                          {formatTime(item.checkInTime || item.checkInTimeMs)}
                        </span>
                      </div>
                      <div className="time-divider" />
                      <div className="record-time-col">
                        <span className="time-lbl">OUT</span>
                        <span className="time-val" style={{ color: D.ink }}>
                          {item.isOffDay ? 'Off Day' : (stillIn ? 'Still in' : formatTime(item.checkOutTime || item.checkOutTimeMs))}
                        </span>
                      </div>
                      <div className="time-divider" />
                      <div className="record-time-col">
                        <span className="time-lbl">DURATION</span>
                        <span className="time-val" style={{ color: D.blue }}>
                          {(() => {
                            if (item.isOffDay) return 'Weekend / Off';
                            if (item.totalHours) return `${item.totalHours}h`;
                            if (stillIn) return 'Working';
                            const inT = item.checkInTimeMs || (item.checkInTime ? new Date(item.checkInTime).getTime() : 0);
                            const outT = item.checkOutTimeMs || (item.checkOutTime ? new Date(item.checkOutTime).getTime() : 0);
                            if (inT && outT && outT > inT) {
                              const diffMins = Math.floor((outT - inT) / 60000);
                              const h = Math.floor(diffMins / 60);
                              const m = diffMins % 60;
                              return h > 0 ? `${h}h ${m}m` : `${m}m`;
                            }
                            return '--';
                          })()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Drill-down breakdown popup modal */}
      {breakdownModal && (
        <div className="web-breakdown-modal-overlay" onClick={() => setBreakdownModal(null)}>
          <div className="web-breakdown-card" onClick={e => e.stopPropagation()}>
            <div className="web-breakdown-header">
              <div>
                <h3 className="web-breakdown-title">{breakdownModal.title}</h3>
                <div className="web-breakdown-date">📅 {format(new Date(), 'EEEE, dd-MM-yyyy')}</div>
              </div>
              <button className="web-breakdown-close" onClick={() => setBreakdownModal(null)}>✕</button>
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
                        {(it.status || 'Active').toUpperCase()}
                      </span>
                    </div>
                    <div className="web-b-times">
                      {it.checkInTime && <span>IN: <strong>{new Date(it.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</strong></span>}
                      {it.checkOutTime && <span>OUT: <strong>{new Date(it.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</strong></span>}
                    </div>
                    <div className="web-b-date-row">
                      📅 Date: {format(new Date(), 'EEEE, dd-MM-yyyy')}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
