import React, { useMemo } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import {
  initialEmployees,
  initialDepartments,
  initialAttendanceRegister,
  initialAttendanceToday,
  initialLeaveRequests,
  initialPayrollRecords,
  initialPayrollComponents,
  initialCandidates,
  initialOpenPositions,
  initialJoinersExitLog,
  initialHeadcountHistory,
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

/**
 * MODULE 16 — HR Reports
 * Headcount, department-wise employees, attendance, leave, payroll,
 * new joiners, resignations, turnover, recruitment and employee status.
 */
export default function HRReports() {
  const active = initialEmployees.filter((e) => e.status !== 'Relieved');

  const deptRows = useMemo(
    () =>
      initialDepartments.map((d) => ({
        name: d.name,
        headcount: initialEmployees.filter((e) => e.department === d.name && e.status !== 'Relieved').length,
        budget: d.budget,
        head: initialEmployees.find((e) => e.employeeId === d.head)?.name || '—',
      })),
    [],
  );

  const attSummary = useMemo(() => {
    const day = '2026-09-06';
    const rows = initialAttendanceRegister.filter((r) => r.date === day);
    return {
      present: rows.filter((r) => r.status === 'Present').length,
      late: rows.filter((r) => r.status === 'Late').length,
      leave: rows.filter((r) => r.status === 'On Leave').length,
      absent: active.length - rows.length,
      total: active.length,
    };
  }, [active.length]);

  const payrollSummary = useMemo(() => {
    const gross = initialPayrollRecords.reduce(
      (s, r) => s + r.baseSalary + r.customBonus + r.customIncentive + (initialPayrollComponents[r.employeeId]?.hra || 0) + (initialPayrollComponents[r.employeeId]?.allowances || 0),
      0,
    );
    const deductions = initialPayrollRecords.reduce(
      (s, r) => s + r.lopDeduction + r.otherDeduction + (initialPayrollComponents[r.employeeId]?.tax || 0) + (initialPayrollComponents[r.employeeId]?.pf || 0) + (initialPayrollComponents[r.employeeId]?.loanEmi || 0),
      0,
    );
    return { gross, deductions, net: gross - deductions, headcount: initialPayrollRecords.length };
  }, []);

  const joiners = initialJoinersExitLog.filter((m) => m.type === 'Joiner');
  const exits = initialJoinersExitLog.filter((m) => m.type === 'Exit' || m.type === 'Resignation');
  const turnoverPct = ((exits.length / (initialEmployees.length + exits.length)) * 100).toFixed(1);
  const hired = initialCandidates.filter((c) => c.status === 'Hired').length;

  const statusRows = ['Active', 'Probation', 'Confirmed', 'Notice Period', 'Relieved'].map((s) => ({
    status: s,
    count: initialEmployees.filter((e) => e.status === s).length,
  }));

  return (
    <div className="hrms-mod-stack">
      {/* ── Headline KPIs ── */}
      <div className="hrms-grid-4">
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Headcount (Active)</span>
          <span className="hrms-kpi-val">{active.length}</span>
          <span className="hrms-kpi-sub">{initialEmployees.length} total incl. relieved</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Monthly Net Payroll</span>
          <span className="hrms-kpi-val">{inr(payrollSummary.net)}</span>
          <span className="hrms-kpi-sub">Gross {inr(payrollSummary.gross)} − Ded. {inr(payrollSummary.deductions)}</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Turnover (YTD)</span>
          <span className="hrms-kpi-val">{turnoverPct}%</span>
          <span className="hrms-kpi-sub">{exits.length} exits · {joiners.length} joiners</span>
        </div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Recruitment Funnel</span>
          <span className="hrms-kpi-val">{initialCandidates.length}</span>
          <span className="hrms-kpi-sub">{initialOpenPositions.length} open roles · {hired} hired</span>
        </div>
      </div>

      <div className="hrms-mod-grid">
        {/* ── Headcount trend ── */}
        <div className="hrms-card">
          <h3 className="hrms-card-title">
            <HrmsIcon name="trendUp" size={16} /> Employee Headcount Trend
            <button type="button" className="hrms-btn-sm btn-print"
              onClick={() => downloadCsv('headcount-trend.csv', 'Month,Headcount', initialHeadcountHistory.map((h) => [h.month, h.headcount]))}>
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
            <HrmsIcon name="sitemap" size={16} /> Department-wise Employees
            <button type="button" className="hrms-btn-sm btn-print"
              onClick={() => downloadCsv('department-headcount.csv', 'Department,Headcount,Dept Head,Annual Budget', deptRows.map((d) => [d.name, d.headcount, d.head, d.budget]))}>
              CSV
            </button>
          </h3>
          <div className="hrms-table-container hrms-table-flush">
            <table className="hrms-table">
              <thead><tr><th>Department</th><th>Head</th><th>Headcount</th><th>Budget</th></tr></thead>
              <tbody>
                {deptRows.map((d) => (
                  <tr key={d.name}>
                    <td><strong>{d.name}</strong></td>
                    <td>{d.head}</td>
                    <td>{d.headcount}</td>
                    <td>{d.budget}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Attendance report ── */}
        <div className="hrms-card">
          <h3 className="hrms-card-title">
            <HrmsIcon name="clock" size={16} /> Attendance Report — 06 Sep 2026
            <button type="button" className="hrms-btn-sm btn-print"
              onClick={() => downloadCsv('attendance-2026-09-06.csv', 'Status,Count', [['Present', attSummary.present], ['Late', attSummary.late], ['On Leave', attSummary.leave], ['No Record', attSummary.absent]])}>
              CSV
            </button>
          </h3>
          <div className="hrms-att-report">
            <div className="hrms-att-row"><span className="hrms-badge badge-paid">Present</span><span>{attSummary.present}</span></div>
            <div className="hrms-att-row"><span className="hrms-badge badge-draft">Late</span><span>{attSummary.late}</span></div>
            <div className="hrms-att-row"><span className="hrms-badge badge-type-night">On Leave</span><span>{attSummary.leave}</span></div>
            <div className="hrms-att-row"><span className="hrms-badge badge-danger">No Record</span><span>{attSummary.absent}</span></div>
          </div>
        </div>

        {/* ── Leave report ── */}
        <div className="hrms-card">
          <h3 className="hrms-card-title">
            <HrmsIcon name="calendar" size={16} /> Leave Report (Cycle)
            <button type="button" className="hrms-btn-sm btn-print"
              onClick={() => downloadCsv('leave-report.csv', 'Employee,Type,Days,Status', initialLeaveRequests.map((l) => [l.name, l.type, l.days, l.status]))}>
              CSV
            </button>
          </h3>
          <div className="hrms-att-report">
            {['CL', 'SL', 'EL', 'LOP', 'COMP', 'ML'].map((t) => {
              const rows = initialLeaveRequests.filter((l) => l.type === t);
              const days = rows.reduce((s, l) => s + l.days, 0);
              return (
                <div key={t} className="hrms-att-row">
                  <span className="hrms-badge badge-draft">{t}</span>
                  <span>{rows.length} apps · {days}d</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Payroll report ── */}
        <div className="hrms-card hrms-span-2">
          <h3 className="hrms-card-title">
            <HrmsIcon name="banknote" size={16} /> Payroll Summary — August 2026
            <button type="button" className="hrms-btn-sm btn-print"
              onClick={() => downloadCsv('payroll-summary.csv', 'Employee,Gross,Deductions', initialPayrollRecords.map((r) => {
                const c = initialPayrollComponents[r.employeeId] || {};
                const gross = r.baseSalary + r.customBonus + r.customIncentive + (c.hra || 0) + (c.allowances || 0);
                const ded = r.lopDeduction + r.otherDeduction + (c.tax || 0) + (c.pf || 0) + (c.loanEmi || 0);
                return [r.name, gross, ded];
              }))}>
              CSV
            </button>
          </h3>
          <div className="hrms-grid-4">
            <div className="hrms-kpi-card">
              <span className="hrms-kpi-label">Gross Payroll</span>
              <span className="hrms-kpi-val">{inr(payrollSummary.gross)}</span>
            </div>
            <div className="hrms-kpi-card">
              <span className="hrms-kpi-label">Total Deductions</span>
              <span className="hrms-kpi-val">{inr(payrollSummary.deductions)}</span>
            </div>
            <div className="hrms-kpi-card">
              <span className="hrms-kpi-label">Net Disbursement</span>
              <span className="hrms-kpi-val">{inr(payrollSummary.net)}</span>
            </div>
            <div className="hrms-kpi-card">
              <span className="hrms-kpi-label">Employees Paid</span>
              <span className="hrms-kpi-val">{payrollSummary.headcount}</span>
            </div>
          </div>
        </div>

        {/* ── Movement log ── */}
        <div className="hrms-card hrms-span-2">
          <h3 className="hrms-card-title">
            <HrmsIcon name="lifecycle" size={16} /> New Joiners, Resignations &amp; Exits
            <button type="button" className="hrms-btn-sm btn-print"
              onClick={() => downloadCsv('movement-log.csv', 'Name,Department,Type,Date,Note', initialJoinersExitLog.map((m) => [m.name, m.department, m.type, m.date, m.note]))}>
              CSV
            </button>
          </h3>
          <div className="hrms-table-container hrms-table-flush">
            <table className="hrms-table">
              <thead><tr><th>Name</th><th>Department</th><th>Movement</th><th>Date</th><th>Note</th></tr></thead>
              <tbody>
                {initialJoinersExitLog.map((m) => (
                  <tr key={m.id}>
                    <td><strong>{m.name}</strong></td>
                    <td>{m.department}</td>
                    <td>
                      <span className={`hrms-badge ${m.type === 'Joiner' ? 'badge-paid' : m.type === 'Resignation' ? 'badge-draft' : 'badge-danger'}`}>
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

        {/* ── Employee status ── */}
        <div className="hrms-card">
          <h3 className="hrms-card-title">
            <HrmsIcon name="users" size={16} /> Employee Status Breakdown
            <button type="button" className="hrms-btn-sm btn-print"
              onClick={() => downloadCsv('employee-status.csv', 'Status,Count', statusRows.map((s) => [s.status, s.count]))}>
              CSV
            </button>
          </h3>
          <div className="hrms-att-report">
            {statusRows.map((s) => (
              <div key={s.status} className="hrms-att-row">
                <span className={`hrms-badge ${s.status === 'Relieved' ? 'badge-danger' : s.status === 'Active' ? 'badge-paid' : 'badge-draft'}`}>
                  {s.status}
                </span>
                <span>{s.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Recruitment report ── */}
        <div className="hrms-card">
          <h3 className="hrms-card-title">
            <HrmsIcon name="briefcase" size={16} /> Recruitment Report
            <button type="button" className="hrms-btn-sm btn-print"
              onClick={() => downloadCsv('recruitment-report.csv', 'Position,Openings,Applicants', initialOpenPositions.map((j) => [j.title, j.openings, j.applicants]))}>
              CSV
            </button>
          </h3>
          <div className="hrms-table-container hrms-table-flush">
            <table className="hrms-table">
              <thead><tr><th>Position</th><th>Openings</th><th>Applicants</th></tr></thead>
              <tbody>
                {initialOpenPositions.map((j) => (
                  <tr key={j.id}>
                    <td><strong>{j.title}</strong></td>
                    <td>{j.openings}</td>
                    <td>{j.applicants}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
