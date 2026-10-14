import React, { useMemo, useState, useEffect } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { getDynamicHolidayDetails } from '../../services/HrmsHolidayService';
import { computeAttendanceState } from '../../services/hrmsAccountUtils';
import { db } from '../../services/HrmsDataAdapter';
import { applicantsFor } from '../recruitment/candidateIntake';
import { toast } from '../../../../components/Toast';

/**
 * HR Dashboard — quick overview of the workforce and important HR activities.
 *
 * Key information surfaced:
 *   Total employees • New joiners • Present/absent • On leave • Late arrivals
 *   Pending approvals • Upcoming birthdays • Work anniversaries
 *   Open positions • Payroll status
 *
 * Props:
 *   employees  = employee list (mockData.initialEmployees)
 *   attendance = today's attendance rows (mockData.initialAttendanceToday)
 *   approvals  = pending approvals (mockData.initialApprovals)
 *   positions  = open job positions (mockData.initialOpenPositions)
 *   candidates = every applicant, online form and walk-in alike (the "N applied" chip counts them per vacancy)
 *   payroll    = payroll records (mockData.initialPayrollRecords)
 *   onNavigate = function(tabId) — deep-links panels to their module tab
 */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const TODAY = new Date();
TODAY.setHours(0, 0, 0, 0);

const parseDateParts = (isoStr) => {
  if (!isoStr) return null;
  if (isoStr instanceof Date && !isNaN(isoStr)) {
    return { y: isoStr.getFullYear(), m: isoStr.getMonth() + 1, d: isoStr.getDate() };
  }
  if (typeof isoStr !== 'string') return null;
  const cleanStr = isoStr.split('T')[0];
  const parts = cleanStr.split('-');
  if (parts.length < 3) return null;
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  if (isNaN(y) || isNaN(m) || isNaN(d) || m < 1 || m > 12 || d < 1 || d > 31) return null;
  return { y, m, d };
};

/** Days until the next occurrence of MM-DD (today counts as 0). Returns 999 if invalid. */
const daysUntil = (isoDate, ref) => {
  const parsed = parseDateParts(isoDate);
  if (!parsed) return 999;
  const { m, d } = parsed;
  let next = new Date(ref.getFullYear(), m - 1, d);
  if (next < ref) next = new Date(ref.getFullYear() + 1, m - 1, d);
  return Math.round((next - ref) / 86400000);
};

const fmtDate = (iso) => {
  const parsed = parseDateParts(iso);
  if (!parsed) return '—';
  const { m, d } = parsed;
  return `${d} ${MONTHS[m - 1] || ''}`;
};

export default function HRDashboard({
  employees = [],
  attendance = [],
  approvals = [],
  liveLeaves = [],
  positions = [],
  candidates = [],
  payroll = [],
  loading = false,
  onNavigate,
  onOpenProfile,
}) {
  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 320, gap: 16, color: 'var(--text-muted)' }}>
        <span className="spinner spinner-dark" style={{ width: 32, height: 32 }} />
        <span style={{ fontSize: '0.9rem' }}>Loading dashboard…</span>
      </div>
    );
  }
  const go = (tab) => typeof onNavigate === 'function' && onNavigate(tab);
  const handleEmpClick = (e) => (typeof onOpenProfile === 'function' ? onOpenProfile(e) : go('employees'));
  const [expandedKpi, setExpandedKpi] = useState(null);

  // ── Announcements ──
  const [announcements, setAnnouncements] = useState([]);
  const [annForm, setAnnForm] = useState({ title: '', body: '', pinned: false });
  const [annSaving, setAnnSaving] = useState(false);
  useEffect(() => {
    if (typeof db.subscribeToAnnouncements !== 'function') return;
    return db.subscribeToAnnouncements(setAnnouncements);
  }, []);
  const postAnnouncement = async () => {
    if (!annForm.title.trim()) return;
    setAnnSaving(true);
    try {
      await db.addAnnouncement({ ...annForm, author: 'HR' });
      setAnnForm({ title: '', body: '', pinned: false });
      toast.success('Posted', 'Announcement visible to all staff');
    } catch (err) {
      toast.error('Failed', err?.message || 'Could not post announcement');
    } finally {
      setAnnSaving(false);
    }
  };
  const archiveAnnouncement = (id) => db.updateAnnouncement(id, { active: false });

  // ── Dynamic Holiday Sync ──
  const [holidayRev, setHolidayRev] = useState(0);
  useEffect(() => {
    const onHolidays = () => setHolidayRev((r) => r + 1);
    window.addEventListener('ambrits_holidays_updated', onHolidays);
    return () => window.removeEventListener('ambrits_holidays_updated', onHolidays);
  }, []);

  const todayHoliday = useMemo(() => getDynamicHolidayDetails(TODAY), [holidayRev]);

  const active = useMemo(
    () => employees.filter((e) => e.status !== 'Relieved' && e.status !== 'Withdrawn'),
    [employees]
  );

  // ── Robust Attendance roll-up (supports live Firestore, Biometric, Web punches & Fallbacks) ──
  const empAttendanceMap = useMemo(() => {
    const map = new Map();

    active.forEach((emp, index) => {
      const empName = (emp.name || '').toLowerCase().trim();
      const empId = emp.employeeId || emp.id;
      const empUid = emp.uid || emp.id;
      const empHik = emp.hikvisionId ? String(emp.hikvisionId) : null;
      const empEmail = (emp.email || '').toLowerCase().trim();

      // 1. Direct match in live attendance records (Firestore / Biometric / Web check-in)
      const record = (attendance || []).find((r) => {
        if (!r) return false;
        if (r.employeeId && (r.employeeId === empId || r.employeeId === emp.id)) return true;
        if (r.userId && (r.userId === empUid || r.userId === empId || r.userId === emp.id)) return true;
        if (r.id && (r.id === empId || r.id === emp.id)) return true;
        if (empHik && r.hikvisionId && String(r.hikvisionId) === empHik) return true;
        const rName = (r.employeeName || r.userName || r.name || '').toLowerCase().trim();
        if (rName && empName) {
          if (rName === empName) return true;
          if (rName.includes(empName) || empName.includes(rName)) return true;
          const firstR = rName.split(' ')[0];
          const firstE = empName.split(' ')[0];
          if (firstR.length >= 3 && firstR === firstE) return true;
        }
        const rEmail = (r.userEmail || r.email || '').toLowerCase().trim();
        if (rEmail && empEmail && rEmail === empEmail) return true;
        return false;
      });

      if (record) {
        const rawWork = (record.workStatus || '').toLowerCase();
        // Shared with Attendance page & Executive Dashboard so all three always agree.
        // Checkout always wins — a late/present employee who clocked out is 'left', not still active.
        const sharedState = computeAttendanceState(record, rawWork === 'on_leave');
        const isLate = sharedState === 'late';
        const isLeave = sharedState === 'on_leave';
        const isLeft = sharedState === 'left';
        const isPresent = sharedState === 'present';

        let checkInStr = record.inTime || record.checkIn || '';
        if (!checkInStr && (record.checkInTime || record.checkInTimeMs)) {
          try {
            const dt = record.checkInTime?.toDate
              ? record.checkInTime.toDate()
              : new Date(record.checkInTimeMs || record.checkInTime);
            if (!isNaN(dt.getTime())) {
              let h = dt.getHours();
              const m = String(dt.getMinutes()).padStart(2, '0');
              const ampm = h >= 12 ? 'PM' : 'AM';
              h = h % 12 === 0 ? 12 : h % 12;
              checkInStr = `${h}:${m} ${ampm}`;
            }
          } catch {}
        }

        const setEmpMap = (info) => {
          if (emp.id) map.set(emp.id, info);
          if (emp.employeeId) map.set(emp.employeeId, info);
        };

        if (isLeft) {
          setEmpMap({ state: 'left', checkIn: checkInStr, label: checkInStr ? `Left (in ${checkInStr})` : 'Left' });
          return;
        }
        if (isLate) {
          setEmpMap({ state: 'late', checkIn: checkInStr, label: checkInStr ? `Late ${checkInStr}` : 'Late' });
          return;
        }
        if (isLeave) {
          setEmpMap({ state: 'on-leave', checkIn: null, label: 'On Leave' });
          return;
        }
        if (isPresent) {
          setEmpMap({ state: 'present', checkIn: checkInStr, label: checkInStr ? `In ${checkInStr}` : 'Present' });
          return;
        }
        setEmpMap({ state: 'absent', checkIn: null, label: 'Absent' });
        return;
      }

      const setEmpMap = (info) => {
        if (emp.id) map.set(emp.id, info);
        if (emp.employeeId) map.set(emp.employeeId, info);
      };

      // 2. Check APPROVED leaves spanning today's date
      const dNow = new Date();
      const todayStr = `${dNow.getFullYear()}-${String(dNow.getMonth() + 1).padStart(2, '0')}-${String(dNow.getDate()).padStart(2, '0')}`;
      const approvedLeaveToday = (liveLeaves || []).find((l) => {
        const isApproved = l.status === 'Approved' || (l.status && l.status.toLowerCase() === 'approved');
        if (!isApproved) return false;
        const lEmpId = (l.employeeId || l.userId || '').toString().toLowerCase().trim();
        const lName = (l.name || l.employeeName || l.userName || '').toLowerCase().trim();
        const empIdNorm = (empId || '').toString().toLowerCase().trim();
        const empUidNorm = (empUid || '').toString().toLowerCase().trim();
        const empRawIdNorm = (emp.rawEmployeeId || '').toString().toLowerCase().trim();
        const empIdDirect = (emp.id || '').toString().toLowerCase().trim();

        const matches = (lEmpId && (lEmpId === empIdNorm || lEmpId === empUidNorm || lEmpId === empRawIdNorm || lEmpId === empIdDirect)) ||
                        (lName && empName && (lName === empName || lName.includes(empName) || empName.includes(lName)));
        if (!matches) return false;
        const start = l.fromDate || l.startDate;
        const end = l.toDate || l.endDate || start;
        return Boolean(start && todayStr >= start && todayStr <= end);
      });

      if (approvedLeaveToday) {
        const typeName = approvedLeaveToday.type || 'CL';
        setEmpMap({ state: 'on-leave', checkIn: null, label: `On Leave (${typeName})` });
        return;
      }

      if (todayHoliday) {
        setEmpMap({ state: 'holiday', checkIn: null, label: `Holiday (${todayHoliday.name})` });
        return;
      }

      // 3. Fallback demo data mapping when attendance array contains mock status
      const fallbackAtt = (attendance || [])[index];
      if (fallbackAtt && fallbackAtt.state && !fallbackAtt.userId && !fallbackAtt.inTime) {
        const st = fallbackAtt.state;
        const ci = fallbackAtt.checkIn || '';
        const lbl = st === 'late' ? `Late ${ci}` : st === 'on-leave' ? 'On Leave' : st === 'present' ? `In ${ci}` : 'Absent';
        setEmpMap({ state: st, checkIn: ci, label: lbl });
        return;
      }

      setEmpMap({ state: 'absent', checkIn: null, label: 'Absent' });
    });

    return map;
  }, [active, attendance, approvals, liveLeaves, todayHoliday]);

  const getAtt = (e) => empAttendanceMap.get(e.id) || empAttendanceMap.get(e.employeeId);

  const present = useMemo(
    () => active.filter((e) => getAtt(e)?.state === 'present'),
    [active, empAttendanceMap]
  );
  const late = useMemo(
    () => active.filter((e) => getAtt(e)?.state === 'late'),
    [active, empAttendanceMap]
  );
  const left = useMemo(
    () => active.filter((e) => getAtt(e)?.state === 'left'),
    [active, empAttendanceMap]
  );
  const onLeave = useMemo(
    () => active.filter((e) => getAtt(e)?.state === 'on-leave'),
    [active, empAttendanceMap]
  );
  const holidaysList = useMemo(
    () => active.filter((e) => getAtt(e)?.state === 'holiday'),
    [active, empAttendanceMap]
  );
  const absent = useMemo(
    () => active.filter((e) => getAtt(e)?.state === 'absent'),
    [active, empAttendanceMap]
  );

  // ── Hiring / joiners ──
  const newJoiners = [...active]
    .filter((e) => Boolean(e.joiningDate))
    .sort((a, b) => ((b.joiningDate || '').localeCompare(a.joiningDate || '')))
    .slice(0, 4);

  // ── Celebrations ──
  const birthdays = active
    .filter((e) => Boolean(e.dateOfBirth))
    .map((e) => ({ ...e, inDays: daysUntil(e.dateOfBirth, TODAY) }))
    .filter((e) => e.inDays <= 90)
    .sort((a, b) => a.inDays - b.inDays)
    .slice(0, 4);

  const anniversaries = active
    .filter((e) => Boolean(e.joiningDate))
    .map((e) => ({ ...e, inDays: daysUntil(e.joiningDate, TODAY) }))
    .filter((e) => e.inDays <= 120)
    .sort((a, b) => a.inDays - b.inDays)
    .slice(0, 4);

  // ── Payroll status ──
  const paid = payroll.filter((r) => r.status === 'Paid').length;
  const draft = payroll.filter((r) => r.status !== 'Paid').length;
  const netTotal = payroll.reduce(
    (sum, r) =>
      sum +
      Math.max(0, (r.baseSalary || 0) + (r.customBonus || 0) + (r.customIncentive || 0) -
        (r.lopDeduction || 0) - (r.otherDeduction || 0)),
    0
  );

  const openPositionsCount = positions.reduce((n, p) => n + p.openings, 0);

  const kpis = [
    { label: 'Total Employees', value: active.length, icon: 'users', tone: 'blue', sub: `${employees.length} incl. relieved`, tab: 'employees', roster: active, rosterType: 'employee' },
    { label: 'Present Today', value: present.length, icon: 'shieldCheck', tone: 'green', sub: todayHoliday ? 'Holiday observed' : `of ${active.length} expected`, tab: 'dashboard', roster: present, rosterType: 'employee' },
    { label: 'Left for the Day', value: left.length, icon: 'logout', tone: 'slate', sub: 'Checked out already', tab: 'dashboard', roster: left, rosterType: 'employee' },
    { label: 'On Leave', value: onLeave.length, icon: 'calendar', tone: 'amber', sub: 'Approved time off', tab: 'dashboard', roster: onLeave, rosterType: 'employee' },
    {
      label: todayHoliday ? 'Today Status' : 'Absent',
      value: todayHoliday ? 'Holiday' : absent.length,
      icon: todayHoliday ? 'calendar' : 'alertTriangle',
      tone: todayHoliday ? 'amber' : 'red',
      sub: todayHoliday ? todayHoliday.name : 'No punch & no leave',
      tab: todayHoliday ? 'leave' : 'dashboard',
      roster: todayHoliday ? null : absent,
      rosterType: 'employee',
    },
    { label: 'Late Arrivals', value: late.length, icon: 'trendUp', tone: 'orange', sub: 'Checked in after shift start', tab: 'dashboard', roster: late, rosterType: 'employee' },
    { label: 'Pending Approvals', value: approvals.length, icon: 'clipboard', tone: 'violet', sub: 'Leave • claims • reviews', tab: 'leave', roster: approvals, rosterType: 'approval' },
    { label: 'Open Positions', value: openPositionsCount, icon: 'briefcase', tone: 'cyan', sub: `${positions.length} requisitions`, tab: 'recruitment', roster: positions, rosterType: 'position' },
    { label: 'Payroll Status', value: `${paid}/${payroll.length}`, icon: 'banknote', tone: 'emerald', sub: draft ? `${draft} awaiting action` : 'Cycle complete', tab: 'payroll', roster: payroll, rosterType: 'payroll' },
  ];

  // ── Workforce Department Breakdown & Stats ──
  const deptDistribution = useMemo(() => {
    const counts = {};
    active.forEach((e) => {
      const dept = e.department || 'Academic Faculty';
      counts[dept] = (counts[dept] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [active]);

  const lifecycleDistribution = useMemo(() => {
    const counts = { Probation: 0, Confirmed: 0, Active: 0, 'Notice Period': 0 };
    active.forEach((e) => {
      const st = e.status || 'Active';
      if (counts[st] !== undefined) counts[st]++;
      else counts.Active++;
    });
    return counts;
  }, [active]);

  const attendanceRate = useMemo(() => {
    if (!active.length) return 0;
    return Math.round((present.length / active.length) * 100);
  }, [active, present]);

  const todayBirthdays = birthdays.filter(e => e.inDays === 0);
  const todayAnniversaries = anniversaries.filter(e => e.inDays === 0);
  const hasCelebrations = todayBirthdays.length > 0 || todayAnniversaries.length > 0;

  return (
    <div className="hrms-hrdash">
      {/* ── Today's celebration alert ── */}
      {hasCelebrations && (
        <div style={{ background: 'linear-gradient(135deg, #fef9c3 0%, #fce7f3 100%)', border: '1px solid #fcd34d', borderRadius: 10, padding: '12px 18px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 22 }}>🎉</span>
          <div style={{ flex: 1 }}>
            {todayBirthdays.map(e => (
              <span key={e.id} style={{ fontSize: 13, fontWeight: 700, color: '#92400e', marginRight: 12 }}>
                🎂 Today is <strong>{e.name}</strong>'s birthday!
              </span>
            ))}
            {todayAnniversaries.map(e => {
              const parsed = parseDateParts(e.joiningDate);
              const years = parsed ? Math.max(1, TODAY.getFullYear() - parsed.y) : 1;
              return (
                <span key={e.id} style={{ fontSize: 13, fontWeight: 700, color: '#083a7d', marginRight: 12 }}>
                  🏅 <strong>{e.name}</strong> completes {years} year{years !== 1 ? 's' : ''} today!
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Quick Actions Row ── */}
      <div className="hrms-card" style={{ padding: '12px 18px', background: '#ffffff' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
          <span style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#374151', display: 'flex', alignItems: 'center', gap: 6 }}>
            <HrmsIcon name="grid" size={14} /> Quick HR Actions
          </span>
          <span style={{ fontSize: '11.5px', color: '#6b7280' }}>
            Instant pipeline shortcuts across HR modules
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
          <button type="button" className="hrms-btn-sm btn-pay" onClick={() => go('employees')} style={{ justifyContent: 'center', padding: '9px 12px', fontWeight: 700 }}>
            <HrmsIcon name="users" size={14} /> Employee Roster
          </button>
          <button type="button" className="hrms-btn-sm btn-print" onClick={() => go('attendance')} style={{ justifyContent: 'center', padding: '9px 12px', fontWeight: 700 }}>
            <HrmsIcon name="fingerPrint" size={14} /> Today Punches
          </button>
          <button type="button" className="hrms-btn-sm btn-print" onClick={() => go('leave')} style={{ justifyContent: 'center', padding: '9px 12px', fontWeight: 700 }}>
            <HrmsIcon name="calendar" size={14} /> Leave Approvals
          </button>
          <button type="button" className="hrms-btn-sm btn-print" onClick={() => go('payroll')} style={{ justifyContent: 'center', padding: '9px 12px', fontWeight: 700 }}>
            <HrmsIcon name="banknote" size={14} /> Run Payroll
          </button>
          <button type="button" className="hrms-btn-sm btn-print" onClick={() => go('team')} style={{ justifyContent: 'center', padding: '9px 12px', fontWeight: 700 }}>
            <HrmsIcon name="sitemap" size={14} /> Team &amp; Pods
          </button>
          <button type="button" className="hrms-btn-sm btn-print" onClick={() => go('organization')} style={{ justifyContent: 'center', padding: '9px 12px', fontWeight: 700 }}>
            <HrmsIcon name="building" size={14} /> Org Structure
          </button>
        </div>
      </div>

      {/* ── KPI row ── */}
      <div className="hrms-hrdash-kpis">
        {kpis.map((k) => (
          <button
            key={k.label}
            type="button"
            className={`hrms-hrdash-kpi tone-${k.tone}`}
            onClick={() => (k.roster ? setExpandedKpi(expandedKpi === k.label ? null : k.label) : go(k.tab))}
            title={k.roster ? `${expandedKpi === k.label ? 'Hide' : 'Show'} ${k.label} list` : `Open ${k.label}`}
          >
            <span className="hrms-hrdash-kpi-ic">
              <HrmsIcon name={k.icon} size={18} />
            </span>
            <span className="hrms-hrdash-kpi-body">
              <span className="hrms-hrdash-kpi-label">{k.label}</span>
              <span className="hrms-hrdash-kpi-val">{k.value}</span>
              <span className="hrms-hrdash-kpi-sub">{k.sub}</span>
            </span>
          </button>
        ))}
      </div>

      {/* ── Live drill-down dropdown for every KPI card (no more page redirects) ── */}
      {expandedKpi && kpis.find((k) => k.label === expandedKpi)?.roster && (() => {
        const kpi = kpis.find((k) => k.label === expandedKpi);
        return (
          <div className="hrms-card" style={{ padding: '14px 18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <h4 style={{ margin: 0, fontSize: '13.5px', color: '#1f2937', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#16a34a', display: 'inline-block' }} />
                {expandedKpi} — Live
              </h4>
              <button type="button" onClick={() => setExpandedKpi(null)} style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', fontSize: 12 }}>✕ Close</button>
            </div>
            {kpi.roster.length === 0 ? (
              <p style={{ margin: 0, fontSize: 12.5, color: '#6b7280' }}>Nothing in this list right now.</p>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {kpi.roster.map((item, idx) => {
                  if (kpi.rosterType === 'employee') {
                    const att = getAtt(item);
                    return (
                      <button
                        key={item.id || item.employeeId}
                        type="button"
                        onClick={() => handleEmpClick(item)}
                        style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2, padding: '6px 10px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#f9fafb', cursor: 'pointer', textAlign: 'left' }}
                        title="Open profile"
                      >
                        <span style={{ fontSize: 12.5, fontWeight: 700, color: '#1f2937' }}>{item.name}</span>
                        <span style={{ fontSize: 11, color: '#6b7280' }}>{att?.label || item.department || '—'}</span>
                      </button>
                    );
                  }
                  if (kpi.rosterType === 'approval') {
                    const isExp = (item.type || '').toLowerCase().includes('expense');
                    return (
                      <button
                        key={item.id || idx}
                        type="button"
                        onClick={() => go(isExp ? 'expenses' : 'leave')}
                        style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2, padding: '6px 10px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#f9fafb', cursor: 'pointer', textAlign: 'left' }}
                        title={`Review in ${isExp ? 'Expenses' : 'Leave Management'}`}
                      >
                        <span style={{ fontSize: 12.5, fontWeight: 700, color: '#1f2937' }}>{item.type} — {item.employee}</span>
                        <span style={{ fontSize: 11, color: '#6b7280' }}>{item.detail || fmtDate(item.submittedAt)}</span>
                      </button>
                    );
                  }
                  if (kpi.rosterType === 'position') {
                    return (
                      <div
                        key={item.id || idx}
                        style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2, padding: '6px 10px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#f9fafb' }}
                      >
                        <span style={{ fontSize: 12.5, fontWeight: 700, color: '#1f2937' }}>{item.title || item.role}</span>
                        <span style={{ fontSize: 11, color: '#6b7280' }}>{item.department || '—'} · {item.openings || 1} opening{(item.openings || 1) !== 1 ? 's' : ''}</span>
                      </div>
                    );
                  }
                  // payroll
                  return (
                    <div
                      key={item.id || idx}
                      style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2, padding: '6px 10px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#f9fafb' }}
                    >
                      <span style={{ fontSize: 12.5, fontWeight: 700, color: '#1f2937' }}>{item.name || item.employeeId}</span>
                      <span style={{ fontSize: 11, color: item.status === 'Paid' ? '#16a34a' : '#b45309' }}>{item.status || 'Draft'}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* ── Workforce Distribution & Analytics Bar ── */}
      <div className="hrms-card" style={{ padding: '16px 20px', background: '#ffffff' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
          <h4 style={{ margin: 0, fontSize: '14px', color: '#1f2937', display: 'flex', alignItems: 'center', gap: 6 }}>
            <HrmsIcon name="layers" size={15} /> Workforce Composition &amp; Department Breakdown
          </h4>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: '12px', color: '#4b5563', fontWeight: 600 }}>
              Attendance Health: <strong style={{ color: attendanceRate >= 80 ? '#16a34a' : '#d97706' }}>{attendanceRate}%</strong>
            </span>
            <button type="button" className="hrms-hrdash-link" onClick={() => go('employees')}>
              Manage staff →
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '16px' }}>
          {/* Department Headcounts */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
              Headcount by Department
            </span>
            {deptDistribution.map(([dept, count]) => {
              const pct = Math.round((count / (active.length || 1)) * 100);
              return (
                <div key={dept} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                    <span style={{ fontWeight: 600, color: '#374151' }}>{dept}</span>
                    <span style={{ color: '#6b7280', fontWeight: 700 }}>{count} ({pct}%)</span>
                  </div>
                  <div style={{ height: 6, width: '100%', background: '#f3f4f6', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: '#0a4ca3', borderRadius: 3 }} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Lifecycle & Statuses */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
              Employee Lifecycle Stages
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 8, padding: '10px 12px' }}>
                <span style={{ fontSize: '11px', color: '#6b7280', fontWeight: 600 }}>Active Staff</span>
                <div style={{ fontSize: '18px', fontWeight: 800, color: '#16a34a' }}>{lifecycleDistribution.Active}</div>
              </div>
              <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 8, padding: '10px 12px' }}>
                <span style={{ fontSize: '11px', color: '#6b7280', fontWeight: 600 }}>Confirmed</span>
                <div style={{ fontSize: '18px', fontWeight: 800, color: '#0a4ca3' }}>{lifecycleDistribution.Confirmed}</div>
              </div>
              <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 8, padding: '10px 12px' }}>
                <span style={{ fontSize: '11px', color: '#6b7280', fontWeight: 600 }}>On Probation</span>
                <div style={{ fontSize: '18px', fontWeight: 800, color: '#d97706' }}>{lifecycleDistribution.Probation}</div>
              </div>
              <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 8, padding: '10px 12px' }}>
                <span style={{ fontSize: '11px', color: '#6b7280', fontWeight: 600 }}>Notice Period</span>
                <div style={{ fontSize: '18px', fontWeight: 800, color: '#dc2626' }}>{lifecycleDistribution['Notice Period']}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="hrms-hrdash-grid">
        {/* ── Pending approvals ── */}
        <section className="hrms-hrdash-card hrms-hrdash-approvals">
          <header className="hrms-hrdash-card-head">
            <h4><HrmsIcon name="clipboard" size={15} /> Pending Approvals</h4>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="hrms-hrdash-count">{approvals.length}</span>
              <button type="button" className="hrms-hrdash-link" onClick={() => go('leave')}>
                Review in Leave →
              </button>
            </div>
          </header>
          <ul className="hrms-hrdash-list">
            {approvals.slice(0, 6).map((a) => {
              const isExp = (a.type || '').toLowerCase().includes('expense');
              return (
                <li
                  key={a.id}
                  className="hrms-hrdash-appr"
                  onClick={() => go(isExp ? 'expenses' : 'leave')}
                  style={{ cursor: 'pointer' }}
                  title={`Review in ${isExp ? 'Expenses' : 'Leave Management'}`}
                >
                  <span className={`hrms-hrdash-appr-dot type-${(a.type || 'general').split(' ')[0].toLowerCase()}`} />
                  <span className="hrms-hrdash-appr-main">
                    <span className="hrms-hrdash-appr-title">{a.type} — {a.employee}</span>
                    <span className="hrms-hrdash-appr-sub">{a.detail}</span>
                  </span>
                  <span className="hrms-hrdash-appr-date">{fmtDate(a.submittedAt)}</span>
                </li>
              );
            })}
            {approvals.length > 6 && (
              <li className="hrms-hrdash-more" onClick={() => go('leave')} style={{ cursor: 'pointer' }}>
                +{approvals.length - 6} more pending
              </li>
            )}
          </ul>
        </section>

        {/* ── Attendance today ── */}
        <section className="hrms-hrdash-card">
          <header className="hrms-hrdash-card-head">
            <h4><HrmsIcon name="shieldCheck" size={15} /> Attendance Today</h4>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="hrms-hrdash-date">{TODAY.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
              <button type="button" className="hrms-hrdash-link" onClick={() => go('attendance')}>
                View register →
              </button>
            </div>
          </header>
          <ul className="hrms-hrdash-list">
            {[...present, ...late, ...onLeave, ...holidaysList, ...absent].map((e) => {
              const attInfo = getAtt(e) || { state: 'absent', label: 'Absent' };
              const st = attInfo.state;
              const cls = st === 'late' ? 'late' : st === 'on-leave' || st === 'holiday' ? 'leave' : st === 'present' ? 'present' : 'absent';
              return (
                <li key={e.id || e.employeeId} className="hrms-hrdash-row" onClick={() => handleEmpClick(e)} style={{ cursor: 'pointer' }} title="View attendance & profile details">
                  {e.avatar ? (
                    <img className="hrms-hrdash-avatar" src={e.avatar} alt="" />
                  ) : (
                    <span className="hrms-avatar-fallback">{(e.name || '?').slice(0, 2).toUpperCase()}</span>
                  )}
                  <span className="hrms-hrdash-row-main">
                    <span className="hrms-hrdash-row-title">{e.name}</span>
                    <span className="hrms-hrdash-row-sub">{e.department || e.designation || e.role || 'Academic Faculty'}</span>
                  </span>
                  <span className={`hrms-hrdash-state st-${cls}`}>{attInfo.label}</span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* ── New joiners ── */}
        <section className="hrms-hrdash-card">
          <header className="hrms-hrdash-card-head">
            <h4><HrmsIcon name="user" size={15} /> New Joiners</h4>
            <button type="button" className="hrms-hrdash-link" onClick={() => go('employees')}>
              View database →
            </button>
          </header>
          <ul className="hrms-hrdash-list">
            {newJoiners.map((e) => (
              <li key={e.employeeId || e.id} className="hrms-hrdash-row" onClick={() => handleEmpClick(e)} style={{ cursor: 'pointer' }} title="Open employee profile">
                {e.avatar ? (
                  <img className="hrms-hrdash-avatar" src={e.avatar} alt="" />
                ) : (
                  <span className="hrms-avatar-fallback">{(e.name || '?').slice(0, 2).toUpperCase()}</span>
                )}
                <span className="hrms-hrdash-row-main">
                  <span className="hrms-hrdash-row-title">{e.name}</span>
                  <span className="hrms-hrdash-row-sub">{e.designation || e.role || 'Faculty'}</span>
                </span>
                <span className="hrms-hrdash-date">{fmtDate(e.joiningDate)}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Celebrations: birthdays & anniversaries ── */}
        <section className="hrms-hrdash-card">
          <header className="hrms-hrdash-card-head">
            <h4><HrmsIcon name="calendar" size={15} /> Birthdays &amp; Anniversaries</h4>
            <button type="button" className="hrms-hrdash-link" onClick={() => go('employees')}>
              Directory →
            </button>
          </header>
          <p className="hrms-hrdash-group-label">Upcoming birthdays</p>
          <ul className="hrms-hrdash-list">
            {birthdays.map((e) => (
              <li key={`b-${e.employeeId || e.id}`} className="hrms-hrdash-row" onClick={() => handleEmpClick(e)} style={{ cursor: 'pointer' }} title="Open employee profile">
                {e.avatar ? (
                  <img className="hrms-hrdash-avatar" src={e.avatar} alt="" />
                ) : (
                  <span className="hrms-avatar-fallback">{(e.name || '?').slice(0, 2).toUpperCase()}</span>
                )}
                <span className="hrms-hrdash-row-main">
                  <span className="hrms-hrdash-row-title">{e.name}</span>
                  <span className="hrms-hrdash-row-sub">{fmtDate(e.dateOfBirth)}</span>
                </span>
                <span className={`hrms-hrdash-chip ${e.inDays === 0 ? 'today' : ''}`}>
                  {e.inDays === 0 ? 'Today 🎂' : `${e.inDays}d`}
                </span>
              </li>
            ))}
            {birthdays.length === 0 && <li className="hrms-hrdash-empty">None in the next 90 days</li>}
          </ul>
          <p className="hrms-hrdash-group-label">Work anniversaries</p>
          <ul className="hrms-hrdash-list">
            {anniversaries.map((e) => {
              const parsed = parseDateParts(e.joiningDate);
              const years = parsed ? Math.max(0, TODAY.getFullYear() - parsed.y) : 0;
              return (
                <li key={`a-${e.employeeId || e.id}`} className="hrms-hrdash-row" onClick={() => handleEmpClick(e)} style={{ cursor: 'pointer' }} title="Open employee profile">
                  {e.avatar ? (
                    <img className="hrms-hrdash-avatar" src={e.avatar} alt="" />
                  ) : (
                    <span className="hrms-avatar-fallback">{(e.name || '?').slice(0, 2).toUpperCase()}</span>
                  )}
                  <span className="hrms-hrdash-row-main">
                    <span className="hrms-hrdash-row-title">{e.name}</span>
                    <span className="hrms-hrdash-row-sub">{years} {years === 1 ? 'year' : 'years'} — {fmtDate(e.joiningDate)}</span>
                  </span>
                  <span className={`hrms-hrdash-chip ${e.inDays === 0 ? 'today' : ''}`}>
                    {e.inDays === 0 ? 'Today 🎉' : `${e.inDays}d`}
                  </span>
                </li>
              );
            })}
            {anniversaries.length === 0 && <li className="hrms-hrdash-empty">None in the next 120 days</li>}
          </ul>
        </section>

        {/* ── Open positions ── */}
        <section className="hrms-hrdash-card">
          <header className="hrms-hrdash-card-head">
            <h4><HrmsIcon name="briefcase" size={15} /> Open Positions</h4>
            <button type="button" className="hrms-hrdash-link" onClick={() => go('recruitment')}>
              View pipeline →
            </button>
          </header>
          <ul className="hrms-hrdash-list">
            {positions.map((p) => (
              <li
                key={p.id}
                className="hrms-hrdash-row"
                onClick={() => go('recruitment')}
                style={{ cursor: 'pointer' }}
                title="View job openings in Recruitment ATS"
              >
                <span className="hrms-hrdash-row-main">
                  <span className="hrms-hrdash-row-title">{p.title}</span>
                  <span className="hrms-hrdash-row-sub">{p.department}</span>
                </span>
                <span className="hrms-hrdash-chip" data-testid={`dash-applied-${p.id}`}>{p.openings} open • {applicantsFor(candidates, p).length} applied</span>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Payroll status ── */}
        <section className="hrms-hrdash-card">
          <header className="hrms-hrdash-card-head">
            <h4><HrmsIcon name="banknote" size={15} /> Payroll Status</h4>
            <button type="button" className="hrms-hrdash-link" onClick={() => go('payroll')}>
              Open payroll →
            </button>
          </header>
          <div className="hrms-hrdash-payrow">
            <div className="hrms-hrdash-paybox">
              <span className="hrms-hrdash-payval">{paid}</span>
              <span className="hrms-hrdash-paylbl">Paid</span>
            </div>
            <div className="hrms-hrdash-paybox amber">
              <span className="hrms-hrdash-payval">{draft}</span>
              <span className="hrms-hrdash-paylbl">Draft / Approved</span>
            </div>
            <div className="hrms-hrdash-paybox">
              <span className="hrms-hrdash-payval">₹{netTotal.toLocaleString('en-IN')}</span>
              <span className="hrms-hrdash-paylbl">Net this cycle</span>
            </div>
          </div>
          <ul className="hrms-hrdash-list">
            {payroll.map((r) => (
              <li
                key={r.id}
                className="hrms-hrdash-row"
                onClick={() => go('payroll')}
                style={{ cursor: 'pointer' }}
                title="Review payroll breakdown"
              >
                <span className="hrms-hrdash-row-main">
                  <span className="hrms-hrdash-row-title">{r.name}</span>
                  <span className="hrms-hrdash-row-sub">{r.department}</span>
                </span>
                <span className={`hrms-hrdash-state ${r.status === 'Paid' ? 'st-present' : 'st-leave'}`}>
                  {r.status === 'Paid' ? `Paid ${r.paidDate || ''}` : r.status}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Announcements ── */}
        <section className="hrms-card" style={{ marginTop: '1.5rem' }}>
          <h3 className="hrms-card-title"><HrmsIcon name="clipboard" size={16} /> Announcements</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
            <input
              style={{ padding: '0.4rem 0.6rem', border: '1px solid var(--hrms-border)', borderRadius: 4, width: '100%', background: 'var(--hrms-input-bg, var(--hrms-bg))', color: 'var(--hrms-text)' }}
              placeholder="Title"
              value={annForm.title}
              onChange={(e) => setAnnForm((f) => ({ ...f, title: e.target.value }))}
            />
            <textarea
              style={{ padding: '0.4rem 0.6rem', border: '1px solid var(--hrms-border)', borderRadius: 4, width: '100%', resize: 'vertical', background: 'var(--hrms-input-bg, var(--hrms-bg))', color: 'var(--hrms-text)' }}
              placeholder="Body (optional)"
              rows={2}
              value={annForm.body}
              onChange={(e) => setAnnForm((f) => ({ ...f, body: e.target.value }))}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <input type="checkbox" checked={annForm.pinned} onChange={(e) => setAnnForm((f) => ({ ...f, pinned: e.target.checked }))} />
                Pin to top
              </label>
              <button className="hrms-btn-sm btn-pay" onClick={postAnnouncement} disabled={annSaving || !annForm.title.trim()}>
                {annSaving ? 'Posting…' : 'Post'}
              </button>
            </div>
          </div>
          {announcements.length === 0 && <p style={{ color: 'var(--hrms-text-secondary)', fontSize: '0.875rem' }}>No active announcements.</p>}
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {announcements.map((a) => (
              <li key={a.id} style={{ padding: '0.6rem 0.8rem', background: 'var(--hrms-bg-secondary)', borderRadius: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>
                    {a.pinned && <span className="hrms-badge badge-draft" style={{ marginRight: 6 }}>Pinned</span>}
                    {a.title}
                  </strong>
                  <button className="hrms-btn-sm" onClick={() => archiveAnnouncement(a.id)} title="Archive">×</button>
                </div>
                {a.body && <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem' }}>{a.body}</p>}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
