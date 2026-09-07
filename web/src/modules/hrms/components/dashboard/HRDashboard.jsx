import React, { useMemo, useState, useEffect } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { getDynamicHolidayDetails } from '../../services/HrmsHolidayService';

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
  positions = [],
  payroll = [],
  onNavigate,
}) {
  const go = (tab) => typeof onNavigate === 'function' && onNavigate(tab);

  // ── Dynamic Holiday Sync ──
  const [holidayRev, setHolidayRev] = useState(0);
  useEffect(() => {
    const onHolidays = () => setHolidayRev((r) => r + 1);
    window.addEventListener('ambrits_holidays_updated', onHolidays);
    return () => window.removeEventListener('ambrits_holidays_updated', onHolidays);
  }, []);

  const todayHoliday = useMemo(() => getDynamicHolidayDetails(TODAY), [holidayRev]);

  const active = useMemo(
    () => employees.filter((e) => e.status !== 'Relieved'),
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
        const rawStatus = (record.status || record.state || '').toLowerCase();
        const rawWork = (record.workStatus || '').toLowerCase();
        const isLate = rawStatus === 'late';
        const isLeave = rawStatus.includes('leave') || rawWork === 'on_leave';
        const isPresent = !isLeave && (
          rawStatus === 'present' ||
          rawWork === 'working' ||
          rawWork === 'client_visit' ||
          rawWork === 'on_break' ||
          Boolean(record.checkInTime || record.checkInTimeMs || record.inTime || record.checkIn)
        );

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

        if (isLate) {
          map.set(emp.id, { state: 'late', checkIn: checkInStr, label: checkInStr ? `Late ${checkInStr}` : 'Late' });
          return;
        }
        if (isLeave) {
          map.set(emp.id, { state: 'on-leave', checkIn: null, label: 'On Leave' });
          return;
        }
        if (isPresent) {
          map.set(emp.id, { state: 'present', checkIn: checkInStr, label: checkInStr ? `In ${checkInStr}` : 'Present' });
          return;
        }
        map.set(emp.id, { state: 'absent', checkIn: null, label: 'Absent' });
        return;
      }

      // 2. Check pending or approved leaves in approvals
      const hasLeave = (approvals || []).some((a) => {
        const aName = (a.employee || '').toLowerCase().trim();
        const isLeaveType = (a.type || '').toLowerCase().includes('leave');
        return isLeaveType && aName && (aName === empName || aName.includes(empName) || empName.includes(aName));
      });
      if (hasLeave) {
        map.set(emp.id, { state: 'on-leave', checkIn: null, label: 'On Leave' });
        return;
      }

      if (todayHoliday) {
        map.set(emp.id, { state: 'holiday', checkIn: null, label: `Holiday (${todayHoliday.name})` });
        return;
      }

      // 3. Fallback demo data mapping when attendance array contains mock status
      const fallbackAtt = (attendance || [])[index];
      if (fallbackAtt && fallbackAtt.state && !fallbackAtt.userId && !fallbackAtt.inTime) {
        const st = fallbackAtt.state;
        const ci = fallbackAtt.checkIn || '';
        const lbl = st === 'late' ? `Late ${ci}` : st === 'on-leave' ? 'On Leave' : st === 'present' ? `In ${ci}` : 'Absent';
        map.set(emp.id, { state: st, checkIn: ci, label: lbl });
        return;
      }

      map.set(emp.id, { state: 'absent', checkIn: null, label: 'Absent' });
    });

    return map;
  }, [active, attendance, approvals, todayHoliday]);

  const present = useMemo(
    () => active.filter((e) => empAttendanceMap.get(e.id)?.state === 'present'),
    [active, empAttendanceMap]
  );
  const late = useMemo(
    () => active.filter((e) => empAttendanceMap.get(e.id)?.state === 'late'),
    [active, empAttendanceMap]
  );
  const onLeave = useMemo(
    () => active.filter((e) => empAttendanceMap.get(e.id)?.state === 'on-leave'),
    [active, empAttendanceMap]
  );
  const holidaysList = useMemo(
    () => active.filter((e) => empAttendanceMap.get(e.id)?.state === 'holiday'),
    [active, empAttendanceMap]
  );
  const absent = useMemo(
    () => active.filter((e) => empAttendanceMap.get(e.id)?.state === 'absent'),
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
    { label: 'Total Employees', value: active.length, icon: 'users', tone: 'blue', sub: `${employees.length} incl. relieved`, tab: 'employees' },
    { label: 'Present Today', value: present.length, icon: 'shieldCheck', tone: 'green', sub: todayHoliday ? 'Holiday observed' : `of ${active.length} expected`, tab: 'dashboard' },
    { label: 'On Leave', value: onLeave.length, icon: 'calendar', tone: 'amber', sub: 'Approved time off', tab: 'dashboard' },
    {
      label: todayHoliday ? 'Today Status' : 'Absent',
      value: todayHoliday ? 'Holiday' : absent.length,
      icon: todayHoliday ? 'calendar' : 'alertTriangle',
      tone: todayHoliday ? 'amber' : 'red',
      sub: todayHoliday ? todayHoliday.name : 'No punch & no leave',
      tab: todayHoliday ? 'leave' : 'dashboard',
    },
    { label: 'Late Arrivals', value: late.length, icon: 'trendUp', tone: 'orange', sub: 'After 09:15 grace', tab: 'dashboard' },
    { label: 'Pending Approvals', value: approvals.length, icon: 'clipboard', tone: 'violet', sub: 'Leave • claims • reviews', tab: 'lifecycle' },
    { label: 'Open Positions', value: openPositionsCount, icon: 'briefcase', tone: 'cyan', sub: `${positions.length} requisitions`, tab: 'recruitment' },
    { label: 'Payroll Status', value: `${paid}/${payroll.length}`, icon: 'banknote', tone: 'emerald', sub: draft ? `${draft} awaiting action` : 'Cycle complete', tab: 'payroll' },
  ];

  return (
    <div className="hrms-hrdash">
      {/* ── KPI row ── */}
      <div className="hrms-hrdash-kpis">
        {kpis.map((k) => (
          <button
            key={k.label}
            type="button"
            className={`hrms-hrdash-kpi tone-${k.tone}`}
            onClick={() => go(k.tab)}
            title={`Open ${k.label}`}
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

      <div className="hrms-hrdash-grid">
        {/* ── Pending approvals ── */}
        <section className="hrms-hrdash-card hrms-hrdash-approvals">
          <header className="hrms-hrdash-card-head">
            <h4><HrmsIcon name="clipboard" size={15} /> Pending Approvals</h4>
            <span className="hrms-hrdash-count">{approvals.length}</span>
          </header>
          <ul className="hrms-hrdash-list">
            {approvals.slice(0, 6).map((a) => (
              <li key={a.id} className="hrms-hrdash-appr">
                <span className={`hrms-hrdash-appr-dot type-${(a.type || 'general').split(' ')[0].toLowerCase()}`} />
                <span className="hrms-hrdash-appr-main">
                  <span className="hrms-hrdash-appr-title">{a.type} — {a.employee}</span>
                  <span className="hrms-hrdash-appr-sub">{a.detail}</span>
                </span>
                <span className="hrms-hrdash-appr-date">{fmtDate(a.submittedAt)}</span>
              </li>
            ))}
            {approvals.length > 6 && (
              <li className="hrms-hrdash-more">+{approvals.length - 6} more pending</li>
            )}
          </ul>
        </section>

        {/* ── Attendance today ── */}
        <section className="hrms-hrdash-card">
          <header className="hrms-hrdash-card-head">
            <h4><HrmsIcon name="shieldCheck" size={15} /> Attendance Today</h4>
            <span className="hrms-hrdash-date">{TODAY.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
          </header>
          <ul className="hrms-hrdash-list">
            {[...present, ...late, ...onLeave, ...holidaysList, ...absent].map((e) => {
              const attInfo = empAttendanceMap.get(e.id) || { state: 'absent', label: 'Absent' };
              const st = attInfo.state;
              const cls = st === 'late' ? 'late' : st === 'on-leave' || st === 'holiday' ? 'leave' : st === 'present' ? 'present' : 'absent';
              return (
                <li key={e.id || e.employeeId} className="hrms-hrdash-row">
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
          </header>
          <ul className="hrms-hrdash-list">
            {newJoiners.map((e) => (
              <li key={e.employeeId} className="hrms-hrdash-row">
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
          </header>
          <p className="hrms-hrdash-group-label">Upcoming birthdays</p>
          <ul className="hrms-hrdash-list">
            {birthdays.map((e) => (
              <li key={`b-${e.employeeId}`} className="hrms-hrdash-row">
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
                <li key={`a-${e.employeeId}`} className="hrms-hrdash-row">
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
              <li key={p.id} className="hrms-hrdash-row">
                <span className="hrms-hrdash-row-main">
                  <span className="hrms-hrdash-row-title">{p.title}</span>
                  <span className="hrms-hrdash-row-sub">{p.department}</span>
                </span>
                <span className="hrms-hrdash-chip">{p.openings} open • {p.applicants} applied</span>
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
              <li key={r.id} className="hrms-hrdash-row">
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
      </div>
    </div>
  );
}
