import React, { useMemo, useState, useEffect } from 'react';
import {
  format,
  parseISO,
  eachDayOfInterval,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  subDays,
} from 'date-fns';
import HrmsIcon from '../common/HrmsIcon';
import AttendanceService, { computeWorkBreak, fmtMins } from '../../../../services/AttendanceService';
import SettingsService from '../../../../services/SettingsService';
import EmployeeAttendanceModal from '../attendance/EmployeeAttendanceModal';
import { db } from '../../services/HrmsDataAdapter';
import {
  initialDepartments,
  initialOpenPositions,
  initialJoinersExitLog,
  initialHeadcountHistory,
  initialPayrollComponents,
} from '../../mockData';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const downloadCsv = (name, header, rows) => {
  const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
  const body = rows.map((r) => r.map(esc).join(',')).join('\n');
  const blob = new Blob([header + '\n' + body], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
};

function getSalaryCycleRange(salaryDay = 10, refDate = new Date()) {
  const cutoff = Number(salaryDay) || 10;
  // 11th of previous month to 10th of this month
  const start = new Date(refDate.getFullYear(), refDate.getMonth() - 1, cutoff + 1, 0, 0, 0, 0);
  const end = new Date(refDate.getFullYear(), refDate.getMonth(), cutoff, 23, 59, 59, 999);
  return { start, end };
}

/**
 * MODULE 16 — HR Reports
 * Real Workforce Analytics: Historical Attendance with Date Ranges,
 * Drill-Down Calendar, Headcount, Department Breakdown, Real Payroll & CSV Export.
 */
export default function HRReports({
  employees = [],
  attendanceRegister = [],
  payroll = [],
  candidates = [],
}) {
  const activeEmployees = useMemo(
    () => (employees || []).filter((e) => e.status !== 'Relieved'),
    [employees],
  );

  const [leaves, setLeaves] = useState([]);
  useEffect(() => {
    if (!db.subscribeToLiveLeaves) return;
    const unsubscribe = db.subscribeToLiveLeaves((l) => setLeaves(l || []));
    return () => unsubscribe && unsubscribe();
  }, []);

  const [rangeType, setRangeType] = useState('this_month'); // 'today' | 'this_week' | 'this_month' | 'salary_cycle'
  const [recordsMap, setRecordsMap] = useState({});
  const [loadingAtt, setLoadingAtt] = useState(false);
  const [selectedEmpForModal, setSelectedEmpForModal] = useState(null);

  // Compute interval dates based on selected range
  const { startInterval, endInterval, rangeLabel } = useMemo(() => {
    const now = new Date();
    if (rangeType === 'today') {
      return { startInterval: now, endInterval: now, rangeLabel: format(now, 'dd MMM yyyy') };
    }
    if (rangeType === 'this_week') {
      const s = startOfWeek(now, { weekStartsOn: 1 });
      const e = endOfWeek(now, { weekStartsOn: 1 });
      return { startInterval: s, endInterval: e, rangeLabel: `${format(s, 'dd MMM')} - ${format(e, 'dd MMM yyyy')}` };
    }
    if (rangeType === 'salary_cycle') {
      const { start, end } = getSalaryCycleRange(10, now);
      return { startInterval: start, endInterval: end, rangeLabel: `Cycle: ${format(start, 'dd MMM')} - ${format(end, 'dd MMM yyyy')}` };
    }
    // this_month
    const s = startOfMonth(now);
    const e = endOfMonth(now);
    return { startInterval: s, endInterval: e, rangeLabel: format(now, 'MMMM yyyy') };
  }, [rangeType]);

  // Fetch real attendance records in range
  useEffect(() => {
    let active = true;
    const startKey = format(startInterval, 'yyyy-MM-dd');
    const endKey = format(endInterval, 'yyyy-MM-dd');

    const cached = AttendanceService.getCachedRecordsInRange(startKey, endKey);
    if (cached && Object.keys(cached).length > 0) {
      setRecordsMap(cached);
    } else {
      setLoadingAtt(true);
    }

    AttendanceService.getRecordsInRange(startKey, endKey)
      .then((map) => {
        if (active && map) {
          setRecordsMap(map);
          setLoadingAtt(false);
        }
      })
      .catch((err) => {
        console.warn('[HRReports] Attendance fetch error:', err);
        if (active) setLoadingAtt(false);
      });

    return () => {
      active = false;
    };
  }, [startInterval, endInterval]);

  // Aggregate attendance data per employee for this range
  const employeeAttendanceStats = useMemo(() => {
    let dayKeys = [];
    try {
      dayKeys = eachDayOfInterval({ start: startInterval, end: endInterval }).map((d) =>
        format(d, 'yyyy-MM-dd'),
      );
    } catch {
      dayKeys = [];
    }

    return activeEmployees.map((emp) => {
      let present = 0;
      let late = 0;
      let absent = 0;
      let leaves = 0;
      let totalMins = 0;
      let workingDays = 0;

      dayKeys.forEach((dk) => {
        const d = parseISO(dk);
        const isWorkingDay = SettingsService.isEmployeeWorkingOnDate(emp, d);
        if (isWorkingDay) workingDays++;

        const daily = recordsMap[dk] || [];
        const rec = daily.find((r) => {
          const rId = String(r.employeeId || r.userId || r.id || '').toLowerCase();
          const rHik = String(r.hikvisionId || '').toLowerCase();
          const rEmail = String(r.userEmail || '').toLowerCase();
          const rName = String(r.employeeName || '').toLowerCase().trim();

          const targetId = String(emp.employeeId || emp.id || '').toLowerCase();
          const targetHik = String(emp.hikvisionId || '').toLowerCase();
          const targetEmail = String(emp.email || '').toLowerCase();
          const targetName = String(emp.name || '').toLowerCase().trim();

          return (
            (targetId && rId === targetId) ||
            (targetHik && rHik === targetHik) ||
            (targetEmail && rEmail === targetEmail) ||
            (targetName && rName === targetName)
          );
        });

        if (rec) {
          const st = (rec.status || '').toLowerCase();
          const { workMins } = computeWorkBreak(rec);
          totalMins += workMins;

          if (st === 'present') {
            present++;
          } else if (st === 'late') {
            present++;
            late++;
          } else if (st === 'leave' || st === 'on_leave' || rec.workStatus === 'on_leave') {
            leaves++;
          } else if (st === 'absent' && isWorkingDay) {
            absent++;
          }
        } else if (isWorkingDay && d <= new Date()) {
          absent++;
        }
      });

      const effectiveTotal = Math.max(1, present + absent + leaves);
      const ratePct = Math.round((present / effectiveTotal) * 100);
      const avgHours = workingDays > 0 ? (totalMins / 60 / Math.max(1, present)).toFixed(1) : '0';

      return {
        emp,
        present,
        late,
        absent,
        leaves,
        workingDays,
        totalMins,
        avgHours,
        ratePct,
      };
    });
  }, [activeEmployees, recordsMap, startInterval, endInterval]);

  // Overall attendance KPI summary
  const overallAttKpis = useMemo(() => {
    let totPresent = 0;
    let totLate = 0;
    let totAbsent = 0;
    let totLeaves = 0;

    employeeAttendanceStats.forEach((st) => {
      totPresent += st.present;
      totLate += st.late;
      totAbsent += st.absent;
      totLeaves += st.leaves;
    });

    const sum = Math.max(1, totPresent + totAbsent + totLeaves);
    const overallRate = Math.round((totPresent / sum) * 100);

    return { totPresent, totLate, totAbsent, totLeaves, overallRate };
  }, [employeeAttendanceStats]);

  // Department headcount
  const deptRows = useMemo(() => {
    const list = employees || [];
    const depts = new Set(list.map((e) => e.department).filter(Boolean));
    if (depts.size === 0) {
      return initialDepartments.map((d) => ({
        name: d.name,
        headcount: list.filter((e) => e.department === d.name && e.status !== 'Relieved').length,
        budget: d.budget,
        head: list.find((e) => e.employeeId === d.head)?.name || '—',
      }));
    }

    return Array.from(depts).map((deptName) => ({
      name: deptName,
      headcount: list.filter((e) => e.department === deptName && e.status !== 'Relieved').length,
      budget: '₹12,00,000',
      head: list.find((e) => e.department === deptName)?.name || 'Department Lead',
    }));
  }, [employees]);

  // Live Payroll Summary
  const payrollSummary = useMemo(() => {
    const records = payroll || [];
    const gross = records.reduce((s, r) => {
      const c = (initialPayrollComponents && initialPayrollComponents[r.employeeId]) || r.components || {};
      const base = Number(r.baseSalary || r.basicSalary || 0);
      const bonus = Number(r.customBonus || r.bonus || 0);
      const incentive = Number(r.customIncentive || r.incentive || 0);
      const hra = Number(r.hra || c.hra || 0);
      const allowances = Number(r.allowances || c.allowances || 0);
      return s + base + bonus + incentive + hra + allowances;
    }, 0);
    const deductions = records.reduce((s, r) => {
      const c = (initialPayrollComponents && initialPayrollComponents[r.employeeId]) || r.components || {};
      const lop = Number(r.lopDeduction || 0);
      const other = Number(r.otherDeduction || 0);
      const tax = Number(r.tax || r.tds || c.tax || 0);
      const pf = Number(r.pf || c.pf || 0);
      const loanEmi = Number(r.loanEmi || r.loansEmi || c.loanEmi || 0);
      return s + lop + other + tax + pf + loanEmi;
    }, 0);
    return { gross, deductions, net: Math.max(0, gross - deductions), headcount: records.length };
  }, [payroll]);

  const joiners = initialJoinersExitLog.filter((m) => m.type === 'Joiner');
  const exits = initialJoinersExitLog.filter((m) => m.type === 'Exit' || m.type === 'Resignation');
  const turnoverDenominator = activeEmployees.length + exits.length;
  const turnoverPct = turnoverDenominator > 0 ? ((exits.length / turnoverDenominator) * 100).toFixed(1) : '0.0';
  const hired = candidates.filter((c) => c.status === 'Hired').length;

  const statusRows = ['Active', 'Probation', 'Confirmed', 'Notice Period', 'Relieved'].map((s) => ({
    status: s,
    count: (employees || []).filter((e) => e.status === s).length,
  }));

  const handleExportAttendanceReport = () => {
    const header = 'Employee Name,Employee ID,Department,Present Days,Late Days,Absent Days,Leaves,Avg Hours/Day,Attendance %';
    const rows = employeeAttendanceStats.map((s) => [
      s.emp.name,
      s.emp.employeeId || s.emp.id,
      s.emp.department || 'Academic',
      s.present,
      s.late,
      s.absent,
      s.leaves,
      `${s.avgHours}h`,
      `${s.ratePct}%`,
    ]);
    downloadCsv(`Attendance_Report_${rangeType}_${format(startInterval, 'yyyyMMdd')}.csv`, header, rows);
  };

  return (
    <div className="hrms-mod-stack">
      {/* ── Headline KPIs ── */}
      <div className="hrms-grid-4">
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Workforce (Active)</span>
          <span className="hrms-kpi-val">{activeEmployees.length}</span>
          <span className="hrms-kpi-sub">{employees.length} total registered faculty</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Attendance Rate ({rangeLabel})</span>
          <span
            className="hrms-kpi-val"
            style={{
              color: overallAttKpis.overallRate >= 80 ? '#16A34A' : '#D97706',
            }}
          >
            {overallAttKpis.overallRate}%
          </span>
          <span className="hrms-kpi-sub">
            {overallAttKpis.totPresent} present · {overallAttKpis.totAbsent} absent · {overallAttKpis.totLate} late
          </span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Monthly Net Payroll</span>
          <span className="hrms-kpi-val">{inr(payrollSummary.net)}</span>
          <span className="hrms-kpi-sub">
            Gross {inr(payrollSummary.gross)} − Ded. {inr(payrollSummary.deductions)}
          </span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Recruitment Funnel</span>
          <span className="hrms-kpi-val">{candidates.length}</span>
          <span className="hrms-kpi-sub">
            {initialOpenPositions.length} open roles · {hired} hired
          </span>
        </div>
      </div>

      <div className="hrms-mod-grid">
        {/* ── HISTORICAL ATTENDANCE REPORT (Traceable & Filterable) ── */}
        <div className="hrms-card hrms-span-2">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
              borderBottom: '1px solid #E2E8F0',
              paddingBottom: 14,
              marginBottom: 16,
            }}
          >
            <div>
              <h3 className="hrms-card-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <HrmsIcon name="clock" size={18} /> Live Attendance Analytics &amp; History
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: 12, color: '#64748B' }}>
                Period: <strong>{rangeLabel}</strong> · Click any faculty member to open their historical drill-down calendar.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {/* Range Switcher */}
              <div style={{ display: 'flex', background: '#F1F5F9', padding: 3, borderRadius: 8, gap: 4 }}>
                {[
                  { id: 'today', label: 'Today' },
                  { id: 'this_week', label: 'This Week' },
                  { id: 'this_month', label: 'This Month' },
                  { id: 'salary_cycle', label: 'Salary Cycle' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRangeType(tab.id)}
                    style={{
                      border: 'none',
                      padding: '4px 10px',
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: rangeType === tab.id ? '#004AAD' : 'transparent',
                      color: rangeType === tab.id ? '#fff' : '#64748B',
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="hrms-btn-sm btn-print"
                onClick={handleExportAttendanceReport}
                style={{ display: 'flex', alignItems: 'center', gap: 4 }}
              >
                <HrmsIcon name="fileText" size={13} /> Export CSV
              </button>
            </div>
          </div>

          {/* Attendance KPI Pills */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 16 }}>
            <div style={{ background: '#F0FDF4', border: '1px solid #DCFCE7', borderRadius: 10, padding: '10px', textAlign: 'center' }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#16A34A' }}>{overallAttKpis.totPresent}</div>
              <div style={{ fontSize: 10, fontWeight: 800, color: '#15803D' }}>TOTAL PRESENT</div>
            </div>
            <div style={{ background: '#FFFBEB', border: '1px solid #FEF3C7', borderRadius: 10, padding: '10px', textAlign: 'center' }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#D97706' }}>{overallAttKpis.totLate}</div>
              <div style={{ fontSize: 10, fontWeight: 800, color: '#B45309' }}>LATE ARRIVALS</div>
            </div>
            <div style={{ background: '#FEF2F2', border: '1px solid #FEE2E2', borderRadius: 10, padding: '10px', textAlign: 'center' }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#DC2626' }}>{overallAttKpis.totAbsent}</div>
              <div style={{ fontSize: 10, fontWeight: 800, color: '#B91C1C' }}>TOTAL ABSENCES</div>
            </div>
            <div style={{ background: '#EFF6FF', border: '1px solid #DBEAFE', borderRadius: 10, padding: '10px', textAlign: 'center' }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#2563EB' }}>{overallAttKpis.totLeaves}</div>
              <div style={{ fontSize: 10, fontWeight: 800, color: '#1D4ED8' }}>APPROVED LEAVES</div>
            </div>
          </div>

          {/* Per-Employee Attendance Table */}
          {loadingAtt ? (
            <div style={{ textAlign: 'center', padding: 30, color: '#94A3B8' }}>
              Querying biometric records for {rangeLabel}...
            </div>
          ) : (
            <div className="hrms-table-container hrms-table-flush">
              <table className="hrms-table">
                <thead>
                  <tr>
                    <th>Faculty Member</th>
                    <th>Department</th>
                    <th>Present</th>
                    <th>Late</th>
                    <th>Absent</th>
                    <th>Leaves</th>
                    <th>Avg Hrs / Day</th>
                    <th>Attendance %</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {employeeAttendanceStats.map((st) => (
                    <tr
                      key={st.emp.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSelectedEmpForModal(st.emp)}
                      title="Click to view full calendar & punch breakdown"
                    >
                      <td>
                        <strong style={{ color: '#004AAD' }}>{st.emp.name}</strong>
                        <br />
                        <small className="org-sub-text">
                          <code>{st.emp.employeeId || st.emp.id}</code>
                          {rangeType === 'salary_cycle' && (
                            <span style={{ marginLeft: 6, fontSize: 10, color: '#0369A1', background: '#E0F2FE', padding: '1px 5px', borderRadius: 3, fontWeight: 700 }}>
                              Day {Number(st.emp.salaryDay || st.emp.workSchedule?.salaryDay || 10)}
                            </span>
                          )}
                        </small>
                      </td>
                      <td>
                        <span className="hrms-dept-pill">{st.emp.department || 'Academic'}</span>
                      </td>
                      <td>
                        <strong style={{ color: '#16A34A' }}>{st.present}</strong>
                      </td>
                      <td>
                        <span style={{ color: st.late > 0 ? '#D97706' : '#94A3B8', fontWeight: st.late > 0 ? 700 : 400 }}>
                          {st.late}
                        </span>
                      </td>
                      <td>
                        <span style={{ color: st.absent > 0 ? '#DC2626' : '#94A3B8', fontWeight: st.absent > 0 ? 700 : 400 }}>
                          {st.absent}
                        </span>
                      </td>
                      <td>
                        <span style={{ color: st.leaves > 0 ? '#2563EB' : '#94A3B8' }}>{st.leaves}</span>
                      </td>
                      <td>{st.avgHours}h</td>
                      <td>
                        <span
                          className={`hrms-badge ${
                            st.ratePct >= 85 ? 'badge-paid' : st.ratePct >= 70 ? 'badge-draft' : 'badge-danger'
                          }`}
                        >
                          {st.ratePct}%
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="hrms-btn-sm btn-print"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEmpForModal(st.emp);
                          }}
                        >
                          <HrmsIcon name="calendar" size={12} /> Drill-Down
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── Headcount trend ── */}
        <div className="hrms-card">
          <h3 className="hrms-card-title">
            <HrmsIcon name="trendUp" size={16} /> Employee Headcount Trend
            <button
              type="button"
              className="hrms-btn-sm btn-print"
              onClick={() =>
                downloadCsv('headcount-trend.csv', 'Month,Headcount', initialHeadcountHistory.map((h) => [h.month, h.headcount]))
              }
            >
              CSV
            </button>
          </h3>
          <div className="hrms-bar-chart">
            {initialHeadcountHistory.map((h) => (
              <div key={h.month} className="hrms-bar-col">
                <span className="hrms-bar-val">{h.headcount}</span>
                <div className="hrms-bar" style={{ height: `${(h.headcount / 10) * 100}%` }} />
                <span className="hrms-bar-label">{h.month.split(' ')[0]}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Department-wise ── */}
        <div className="hrms-card">
          <h3 className="hrms-card-title">
            <HrmsIcon name="sitemap" size={16} /> Department Breakdown
            <button
              type="button"
              className="hrms-btn-sm btn-print"
              onClick={() =>
                downloadCsv('department-headcount.csv', 'Department,Headcount,Dept Head,Annual Budget', deptRows.map((d) => [d.name, d.headcount, d.head, d.budget]))
              }
            >
              CSV
            </button>
          </h3>
          <div className="hrms-table-container hrms-table-flush">
            <table className="hrms-table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Head</th>
                  <th>Staff</th>
                  <th>Budget</th>
                </tr>
              </thead>
              <tbody>
                {deptRows.map((d) => (
                  <tr key={d.name}>
                    <td>
                      <strong>{d.name}</strong>
                    </td>
                    <td>{d.head}</td>
                    <td>{d.headcount}</td>
                    <td>{d.budget}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Leave report ── */}
        <div className="hrms-card">
          <h3 className="hrms-card-title">
            <HrmsIcon name="calendar" size={16} /> Leave Types &amp; Utilisation
            <button
              type="button"
              className="hrms-btn-sm btn-print"
              onClick={() =>
                downloadCsv('leave-report.csv', 'Employee,Type,Days,Status', leaves.map((l) => [l.name, l.type, l.days, l.status]))
              }
            >
              CSV
            </button>
          </h3>
          <div className="hrms-att-report">
            {['CL', 'SL', 'EL', 'LOP', 'COMP', 'ML'].map((t) => {
              const rows = leaves.filter((l) => l.type === t);
              const days = rows.reduce((s, l) => s + (Number(l.days) || 0), 0);
              return (
                <div key={t} className="hrms-att-row">
                  <span className="hrms-badge badge-draft">{t}</span>
                  <span>
                    {rows.length} apps · {days}d
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Payroll report ── */}
        <div className="hrms-card">
          <h3 className="hrms-card-title">
            <HrmsIcon name="banknote" size={16} /> Payroll Summary
            <button
              type="button"
              className="hrms-btn-sm btn-print"
              onClick={() =>
                downloadCsv(
                  'payroll-summary.csv',
                  'Employee,Gross,Deductions,Net',
                  payroll.map((r) => {
                    const gross = (r.baseSalary || 0) + (r.customBonus || 0) + (r.customIncentive || 0);
                    const ded = (r.lopDeduction || 0) + (r.otherDeduction || 0);
                    return [r.name, gross, ded, Math.max(0, gross - ded)];
                  }),
                )
              }
            >
              CSV
            </button>
          </h3>
          <div className="hrms-grid-2" style={{ gap: 8 }}>
            <div className="hrms-kpi-card" style={{ padding: 12 }}>
              <span className="hrms-kpi-label">Gross Payroll</span>
              <span className="hrms-kpi-val" style={{ fontSize: 18 }}>{inr(payrollSummary.gross)}</span>
            </div>
            <div className="hrms-kpi-card" style={{ padding: 12 }}>
              <span className="hrms-kpi-label">Net Payout</span>
              <span className="hrms-kpi-val" style={{ fontSize: 18, color: '#16A34A' }}>{inr(payrollSummary.net)}</span>
            </div>
          </div>
        </div>

        {/* ── Movement log ── */}
        <div className="hrms-card hrms-span-2">
          <h3 className="hrms-card-title">
            <HrmsIcon name="lifecycle" size={16} /> New Joiners, Resignations &amp; Exits
            <button
              type="button"
              className="hrms-btn-sm btn-print"
              onClick={() =>
                downloadCsv(
                  'movement-log.csv',
                  'Name,Department,Type,Date,Note',
                  initialJoinersExitLog.map((m) => [m.name, m.department, m.type, m.date, m.note]),
                )
              }
            >
              CSV
            </button>
          </h3>
          <div className="hrms-table-container hrms-table-flush">
            <table className="hrms-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Department</th>
                  <th>Movement</th>
                  <th>Date</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {initialJoinersExitLog.length === 0 && (
                  <tr>
                    <td colSpan="5" className="hrms-kanban-empty" style={{ textAlign: 'center', padding: '24px', color: '#64748b' }}>
                      No joiners or exit movements recorded for this cycle.
                    </td>
                  </tr>
                )}
                {initialJoinersExitLog.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <strong>{m.name}</strong>
                    </td>
                    <td>{m.department}</td>
                    <td>
                      <span
                        className={`hrms-badge ${
                          m.type === 'Joiner' ? 'badge-paid' : m.type === 'Resignation' ? 'badge-draft' : 'badge-danger'
                        }`}
                      >
                        {m.type}
                      </span>
                    </td>
                    <td>{m.date}</td>
                    <td className="hrms-cell-muted">{m.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Drill-Down Calendar Modal */}
      {selectedEmpForModal && (
        <EmployeeAttendanceModal
          employee={selectedEmpForModal}
          isOpen={Boolean(selectedEmpForModal)}
          onClose={() => setSelectedEmpForModal(null)}
        />
      )}
    </div>
  );
}
