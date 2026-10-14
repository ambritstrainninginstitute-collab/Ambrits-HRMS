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
import { toast } from '../../../../components/Toast';
import { initialDepartments, initialOpenPositions, initialPayrollComponents } from '../../mockData';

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
  const start = new Date(refDate.getFullYear(), refDate.getMonth() - 1, cutoff + 1, 0, 0, 0, 0);
  const end = new Date(refDate.getFullYear(), refDate.getMonth(), cutoff, 23, 59, 59, 999);
  return { start, end };
}

export default function HRReports({
  employees = [],
  attendanceRegister = [], // fallback if not using service
  payroll = [],
  candidates = [],
}) {
  const activeEmployees = useMemo(
    () => (employees || []).filter((e) => e.status !== 'Relieved' && e.status !== 'Withdrawn'),
    [employees],
  );

  const [activeTab, setActiveTab] = useState('dashboard');
  const [leaves, setLeaves] = useState([]);
  
  useEffect(() => {
    if (!db.subscribeToLiveLeaves) return;
    const unsubscribe = db.subscribeToLiveLeaves((l) => setLeaves(l || []));
    return () => unsubscribe && unsubscribe();
  }, []);

  // ---------------------------------------------------------
  // ATTENDANCE RANGE STATE
  // ---------------------------------------------------------
  const [rangeType, setRangeType] = useState('this_month');
  const [recordsMap, setRecordsMap] = useState({});
  const [loadingAtt, setLoadingAtt] = useState(false);
  const [selectedEmpForModal, setSelectedEmpForModal] = useState(null);

  const { startInterval, endInterval, rangeLabel, dayKeys } = useMemo(() => {
    const now = new Date();
    let s, e, lbl;
    if (rangeType === 'today') {
      s = now; e = now; lbl = format(now, 'dd MMM yyyy');
    } else if (rangeType === 'this_week') {
      s = startOfWeek(now, { weekStartsOn: 1 });
      e = endOfWeek(now, { weekStartsOn: 1 });
      lbl = `${format(s, 'dd MMM')} - ${format(e, 'dd MMM yyyy')}`;
    } else if (rangeType === 'salary_cycle') {
      const cyc = getSalaryCycleRange(10, now);
      s = cyc.start; e = cyc.end;
      lbl = `Cycle: ${format(s, 'dd MMM')} - ${format(e, 'dd MMM yyyy')}`;
    } else {
      s = startOfMonth(now); e = endOfMonth(now);
      lbl = format(now, 'MMMM yyyy');
    }
    
    let keys = [];
    try {
      keys = eachDayOfInterval({ start: s, end: e }).map((d) => format(d, 'yyyy-MM-dd'));
    } catch {}
    
    return { startInterval: s, endInterval: e, rangeLabel: lbl, dayKeys: keys };
  }, [rangeType]);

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

    return () => { active = false; };
  }, [startInterval, endInterval]);

  // Compute attendance stats
  const employeeAttendanceStats = useMemo(() => {
    return activeEmployees.map((emp) => {
      let present = 0; let late = 0; let absent = 0; let leavesCount = 0;
      let totalMins = 0; let workingDays = 0;

      dayKeys.forEach((dk) => {
        const d = parseISO(dk);
        const isWorkingDay = SettingsService.isEmployeeWorkingOnDate(emp, d);
        if (isWorkingDay) workingDays++;

        const daily = recordsMap[dk] || [];
        const rec = daily.find((r) => {
          const rEmpId = String(r.employeeId || '').toLowerCase();
          const rUid   = String(r.userId || r.id || '').toLowerCase();
          const rHik   = String(r.hikvisionId || '');
          const tEmpId = String(emp.employeeId || '').toLowerCase();
          const tUid   = String(emp.id || emp.attendanceUid || '').toLowerCase();
          const tHik   = String(emp.hikvisionId || '');
          return (tEmpId && /^amb-/i.test(rEmpId) && rEmpId === tEmpId) ||
                 (tUid   && (rUid === tUid)) ||
                 (tHik   && rHik && rHik === tHik);
        });

        if (rec) {
          const st = (rec.status || '').toLowerCase();
          const { workMins } = computeWorkBreak(rec);
          totalMins += workMins;

          if (st === 'present') present++;
          else if (st === 'late') { present++; late++; }
          else if (st === 'leave' || st === 'on_leave' || rec.workStatus === 'on_leave') leavesCount++;
          else if (st === 'absent' && isWorkingDay) absent++;
        } else if (isWorkingDay && d <= new Date()) {
          absent++;
        }
      });

      const effectiveTotal = Math.max(1, present + absent + leavesCount);
      const ratePct = Math.round((present / effectiveTotal) * 100);
      const avgHours = workingDays > 0 ? (totalMins / 60 / Math.max(1, present)).toFixed(1) : '0';

      return { emp, present, late, absent, leaves: leavesCount, workingDays, totalMins, avgHours, ratePct };
    });
  }, [activeEmployees, recordsMap, dayKeys]);

  const overallAttKpis = useMemo(() => {
    let totPresent = 0, totLate = 0, totAbsent = 0, totLeaves = 0;
    employeeAttendanceStats.forEach((st) => {
      totPresent += st.present; totLate += st.late;
      totAbsent += st.absent; totLeaves += st.leaves;
    });
    const sum = Math.max(1, totPresent + totAbsent + totLeaves);
    return { totPresent, totLate, totAbsent, totLeaves, overallRate: Math.round((totPresent / sum) * 100) };
  }, [employeeAttendanceStats]);

  // ---------------------------------------------------------
  // PAYROLL SUMMARY
  // ---------------------------------------------------------
  const payrollSummary = useMemo(() => {
    const records = payroll || [];
    const deptTotals = {};
    let totalGross = 0; let totalDed = 0; let totalNet = 0;

    records.forEach(r => {
      const c = (initialPayrollComponents && initialPayrollComponents[r.employeeId]) || r.components || {};
      const gross = Number(r.baseSalary || 0) + Number(r.customBonus || 0) + Number(r.customIncentive || 0) + Number(r.hra || c.hra || 0) + Number(r.allowances || c.allowances || 0);
      const ded = Number(r.lopDeduction || 0) + Number(r.otherDeduction || 0) + Number(r.tax || r.tds || c.tax || 0) + Number(r.pf || c.pf || 0) + Number(r.loanEmi || c.loanEmi || 0);
      const net = Math.max(0, gross - ded);
      
      totalGross += gross; totalDed += ded; totalNet += net;
      
      const dept = r.department || 'General';
      if (!deptTotals[dept]) deptTotals[dept] = { gross: 0, ded: 0, net: 0, count: 0 };
      deptTotals[dept].gross += gross;
      deptTotals[dept].ded += ded;
      deptTotals[dept].net += net;
      deptTotals[dept].count += 1;
    });

    return { totalGross, totalDed, totalNet, deptTotals, records };
  }, [payroll]);

  // ---------------------------------------------------------
  // HEADCOUNT & DEPT ANALYTICS
  // ---------------------------------------------------------
  const deptRows = useMemo(() => {
    const list = employees || [];
    const depts = new Set(list.map((e) => e.department).filter(Boolean));
    if (depts.size === 0) {
      return initialDepartments.map((d) => ({
        name: d.name,
        headcount: list.filter((e) => e.department === d.name && e.status !== 'Relieved' && e.status !== 'Withdrawn').length,
        budget: d.budget,
        head: list.find((e) => e.employeeId === d.head)?.name || '—',
      }));
    }
    return Array.from(depts).map((deptName) => ({
      name: deptName,
      headcount: list.filter((e) => e.department === deptName && e.status !== 'Relieved' && e.status !== 'Withdrawn').length,
      budget: '₹12,00,000',
      head: list.find((e) => e.department === deptName)?.name || 'Lead',
    }));
  }, [employees]);

  // Derive joiners/exits from real employee data, not a static mock log.
  const currentYear = new Date().getFullYear();
  const joiners = (employees || []).filter((e) => {
    const d = e.joiningDate || e.createdAt?.toDate?.()?.toISOString() || e.createdAt;
    if (!d) return false;
    return new Date(d).getFullYear() === currentYear;
  });
  const exits = (employees || []).filter((e) => e.status === 'Relieved');
  const turnoverDenominator = activeEmployees.length + exits.length;
  const turnoverPct = turnoverDenominator > 0 ? ((exits.length / turnoverDenominator) * 100).toFixed(1) : '0.0';

  const statusRows = ['Active', 'Probation', 'Notice Period', 'Relieved'].map((s) => ({
    status: s,
    count: (employees || []).filter((e) => e.status === s).length,
  }));

  // ---------------------------------------------------------
  // EXPORT HANDLERS
  // ---------------------------------------------------------
  const handleExportAttendance = () => {
    const header = 'Employee Name,Employee ID,Department,Present Days,Late Days,Absent Days,Leaves,Avg Hours/Day,Attendance %';
    const rows = employeeAttendanceStats.map((s) => [
      s.emp.name, s.emp.employeeId || s.emp.id, s.emp.department || 'Academic',
      s.present, s.late, s.absent, s.leaves, `${s.avgHours}h`, `${s.ratePct}%`
    ]);
    downloadCsv(`Attendance_Report_${rangeType}.csv`, header, rows);
  };

  const handleExportPayroll = () => {
    const header = 'Employee,Department,Gross,Deductions,Net';
    const rows = payrollSummary.records.map((r) => {
      const c = (initialPayrollComponents && initialPayrollComponents[r.employeeId]) || r.components || {};
      const gross = Number(r.baseSalary || 0) + Number(r.customBonus || 0) + Number(r.customIncentive || 0) + Number(r.hra || c.hra || 0) + Number(r.allowances || c.allowances || 0);
      const ded = Number(r.lopDeduction || 0) + Number(r.otherDeduction || 0) + Number(r.tax || r.tds || c.tax || 0) + Number(r.pf || c.pf || 0) + Number(r.loanEmi || c.loanEmi || 0);
      return [r.name, r.department || '-', gross, ded, Math.max(0, gross - ded)];
    });
    downloadCsv(`Payroll_Summary.csv`, header, rows);
  };

  const tabs = [
    { id: 'dashboard', label: 'Analytics Dashboard', icon: 'grid' },
    { id: 'attendance', label: 'Attendance Report', icon: 'clock' },
    { id: 'leave', label: 'Leave Analytics', icon: 'calendar' },
    { id: 'payroll', label: 'Payroll Summary', icon: 'banknote' },
    { id: 'headcount', label: 'Headcount & Attrition', icon: 'users' },
    { id: 'department', label: 'Department Analytics', icon: 'sitemap' },
    { id: 'recruitment', label: 'Recruitment Pipeline', icon: 'briefcase' },
  ];

  return (
    <div className="hrms-mod-stack">
      {/* ── Report Categories ── */}
      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '8px', borderBottom: '1px solid #e5e7eb' }}>
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            style={{
              padding: '8px 16px',
              borderRadius: '20px',
              border: activeTab === t.id ? 'none' : '1px solid #e5e7eb',
              background: activeTab === t.id ? '#083a7d' : '#fff',
              color: activeTab === t.id ? '#fff' : '#4b5563',
              fontWeight: 600,
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            <HrmsIcon name={t.icon} size={14} /> {t.label}
          </button>
        ))}
      </div>

      {/* ── DASHBOARD TAB ── */}
      {activeTab === 'dashboard' && (
        <>
          <div className="hrms-grid-4">
            <div className="hrms-kpi-card">
              <span className="hrms-kpi-label">Total Headcount</span>
              <span className="hrms-kpi-val">{activeEmployees.length}</span>
              <span className="hrms-kpi-sub">{exits.length} exits this year</span>
            </div>
            <div className="hrms-kpi-card">
              <span className="hrms-kpi-label">Present Days (period)</span>
              <span className="hrms-kpi-val" style={{ color: '#16a34a' }}>{overallAttKpis.totPresent}</span>
              <span className="hrms-kpi-sub">All staff combined · attendance {overallAttKpis.overallRate}%</span>
            </div>
            <div className="hrms-kpi-card">
              <span className="hrms-kpi-label">Attrition Rate</span>
              <span className="hrms-kpi-val" style={{ color: '#dc2626' }}>{turnoverPct}%</span>
              <span className="hrms-kpi-sub">Target: &lt; 10%</span>
            </div>
            <div className="hrms-kpi-card">
              <span className="hrms-kpi-label">Payroll Cost (This Month)</span>
              <span className="hrms-kpi-val">{inr(payrollSummary.totalNet)}</span>
              <span className="hrms-kpi-sub">Gross: {inr(payrollSummary.totalGross)}</span>
            </div>
          </div>
          <div className="hrms-grid-2">
            <div className="hrms-card">
              <h3 className="hrms-card-title"><HrmsIcon name="trendUp" size={16} /> Headcount Trend</h3>
              <div className="hrms-bar-chart" style={{ height: '200px' }}>
                {/* Show current headcount as a single bar until historical data is available */}
                {[{ month: format(new Date(), 'MMM yyyy'), headcount: activeEmployees.length }].map((h) => (
                  <div key={h.month} className="hrms-bar-col">
                    <span className="hrms-bar-val">{h.headcount}</span>
                    <div className="hrms-bar" style={{ height: '80%', background: '#083a7d' }} />
                    <span className="hrms-bar-label">{h.month.split(' ')[0]}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="hrms-card">
              <h3 className="hrms-card-title"><HrmsIcon name="sitemap" size={16} /> Department Distribution</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px' }}>
                {deptRows.map(d => (
                  <div key={d.name}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px', fontWeight: 600 }}>
                      <span>{d.name}</span>
                      <span>{d.headcount} EMP</span>
                    </div>
                    <div style={{ width: '100%', height: '8px', background: '#f3f4f6', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', background: '#0a4ca3', width: `${(d.headcount / Math.max(1, activeEmployees.length)) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ── ATTENDANCE REPORT TAB ── */}
      {activeTab === 'attendance' && (
        <div className="hrms-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', gap: '4px', background: '#f3f4f6', padding: '4px', borderRadius: '8px' }}>
              {['today', 'this_week', 'this_month', 'salary_cycle'].map(type => (
                <button
                  key={type}
                  onClick={() => setRangeType(type)}
                  style={{
                    border: 'none',
                    padding: '6px 12px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: rangeType === type ? '#083a7d' : 'transparent',
                    color: rangeType === type ? '#fff' : '#6b7280',
                  }}
                >
                  {type.replace('_', ' ').toUpperCase()}
                </button>
              ))}
            </div>
            <button className="hrms-btn-sm btn-print" onClick={handleExportAttendance}>
              <HrmsIcon name="download" size={14} /> Export CSV
            </button>
          </div>
          
          {loadingAtt ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#6b7280' }}>Loading attendance matrix...</div>
          ) : (
            <div className="hrms-table-container">
              <table className="hrms-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Present</th>
                    <th>Absent</th>
                    <th>Leaves</th>
                    <th>Late</th>
                    <th>Avg Hrs</th>
                    <th>Att %</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {employeeAttendanceStats.map((st) => (
                    <tr key={st.emp.id} onClick={() => setSelectedEmpForModal(st.emp)} style={{ cursor: 'pointer' }}>
                      <td>
                        <strong>{st.emp.name}</strong><br/>
                        <span className="hrms-dept-pill">{st.emp.department || 'Gen'}</span>
                      </td>
                      <td><span style={{ color: '#16a34a', fontWeight: 600 }}>{st.present}</span></td>
                      <td><span style={{ color: st.absent > 0 ? '#dc2626' : '#9ca3af' }}>{st.absent}</span></td>
                      <td><span style={{ color: st.leaves > 0 ? '#0a4ca3' : '#9ca3af' }}>{st.leaves}</span></td>
                      <td><span style={{ color: st.late > 0 ? '#d97706' : '#9ca3af' }}>{st.late}</span></td>
                      <td>{st.avgHours}h</td>
                      <td>
                        <span className={`hrms-badge ${st.ratePct >= 80 ? 'badge-paid' : st.ratePct >= 60 ? 'badge-draft' : 'badge-danger'}`}>
                          {st.ratePct}%
                        </span>
                      </td>
                      <td>
                        <button className="hrms-btn-sm btn-print" onClick={(e) => { e.stopPropagation(); setSelectedEmpForModal(st.emp); }}>
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── LEAVE ANALYTICS TAB ── */}
      {activeTab === 'leave' && (
        <div className="hrms-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h3 className="hrms-card-title"><HrmsIcon name="calendar" size={16} /> Leave Distribution</h3>
            <button className="hrms-btn-sm btn-print" onClick={() => downloadCsv('leaves.csv', 'Name,Type,Days,Status', leaves.map(l => [l.name, l.type, l.days, l.status]))}>
              Export CSV
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px', marginBottom: '24px' }}>
            {['CL', 'SL', 'EL', 'COMP'].map(type => {
              const count = leaves.filter(l => l.type === type).reduce((sum, l) => sum + Number(l.days), 0);
              return (
                <div key={type} style={{ padding: '16px', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb', textAlign: 'center' }}>
                  <div style={{ fontSize: '24px', fontWeight: 700, color: '#083a7d' }}>{count}</div>
                  <div style={{ fontSize: '12px', color: '#6b7280', fontWeight: 600 }}>TOTAL {type} (Days)</div>
                </div>
              );
            })}
          </div>
          <div className="hrms-table-container">
            <table className="hrms-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Leave Type</th>
                  <th>Days</th>
                  <th>Status</th>
                  <th>Dates</th>
                </tr>
              </thead>
              <tbody>
                {leaves.length === 0 ? <tr><td colSpan={5} style={{textAlign:'center'}}>No leaves found.</td></tr> :
                  leaves.map((l, i) => (
                  <tr key={i}>
                    <td><strong>{l.name}</strong></td>
                    <td><span className="hrms-badge badge-draft">{l.type}</span></td>
                    <td>{l.days}</td>
                    <td><span className={`hrms-badge ${l.status === 'Approved' ? 'badge-paid' : 'badge-danger'}`}>{l.status || 'Pending'}</span></td>
                    <td>{l.fromDate} to {l.toDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── PAYROLL SUMMARY TAB ── */}
      {activeTab === 'payroll' && (
        <div className="hrms-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h3 className="hrms-card-title"><HrmsIcon name="banknote" size={16} /> Payroll Summary</h3>
            <button className="hrms-btn-sm btn-print" onClick={handleExportPayroll}>
              <HrmsIcon name="download" size={14} /> Export CSV
            </button>
          </div>
          
          <div className="hrms-grid-3" style={{ marginBottom: '24px' }}>
            <div className="hrms-kpi-card">
              <span className="hrms-kpi-label">Total Gross Pay</span>
              <span className="hrms-kpi-val">{inr(payrollSummary.totalGross)}</span>
            </div>
            <div className="hrms-kpi-card">
              <span className="hrms-kpi-label">Total Deductions</span>
              <span className="hrms-kpi-val" style={{ color: '#dc2626' }}>{inr(payrollSummary.totalDed)}</span>
            </div>
            <div className="hrms-kpi-card">
              <span className="hrms-kpi-label">Total Net Pay</span>
              <span className="hrms-kpi-val" style={{ color: '#16a34a' }}>{inr(payrollSummary.totalNet)}</span>
            </div>
          </div>

          <div className="hrms-table-container">
            <table className="hrms-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Gross Pay</th>
                  <th>Deductions</th>
                  <th>Net Pay</th>
                </tr>
              </thead>
              <tbody>
                {payrollSummary.records.map(r => {
                  const c = (initialPayrollComponents && initialPayrollComponents[r.employeeId]) || r.components || {};
                  const gross = Number(r.baseSalary || 0) + Number(r.customBonus || 0) + Number(r.customIncentive || 0) + Number(r.hra || c.hra || 0) + Number(r.allowances || c.allowances || 0);
                  const ded = Number(r.lopDeduction || 0) + Number(r.otherDeduction || 0) + Number(r.tax || r.tds || c.tax || 0) + Number(r.pf || c.pf || 0) + Number(r.loanEmi || c.loanEmi || 0);
                  const net = Math.max(0, gross - ded);
                  return (
                    <tr key={r.id}>
                      <td><strong>{r.name}</strong></td>
                      <td><span className="hrms-dept-pill">{r.department || '-'}</span></td>
                      <td>{inr(gross)}</td>
                      <td><span style={{ color: '#dc2626' }}>{inr(ded)}</span></td>
                      <td><strong style={{ color: '#16a34a' }}>{inr(net)}</strong></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── HEADCOUNT & ATTRITION TAB ── */}
      {activeTab === 'headcount' && (
        <div className="hrms-grid-2">
          <div className="hrms-card">
            <h3 className="hrms-card-title"><HrmsIcon name="users" size={16} /> Employee Status Breakdown</h3>
            <div className="hrms-table-container">
              <table className="hrms-table">
                <tbody>
                  {statusRows.map(s => (
                    <tr key={s.status}>
                      <td><strong>{s.status}</strong></td>
                      <td style={{ textAlign: 'right' }}>{s.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="hrms-card">
            <h3 className="hrms-card-title"><HrmsIcon name="lifecycle" size={16} /> Recent Movements</h3>
            <div className="hrms-table-container">
              <table className="hrms-table">
                <tbody>
                  {[...joiners.map(e => ({ ...e, type: 'Joiner', date: e.joiningDate || '' })),
                    ...exits.map(e => ({ ...e, type: 'Exit', date: e.relievingDate || '' }))
                  ].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 10).map((m, i) => (
                    <tr key={m.employeeId || m.id || i}>
                      <td>
                        <strong>{m.name}</strong><br/>
                        <span style={{ fontSize: '11px', color: '#6b7280' }}>{m.date}</span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <span className={`hrms-badge ${m.type === 'Joiner' ? 'badge-paid' : 'badge-danger'}`}>
                          {m.type}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── DEPARTMENT ANALYTICS TAB ── */}
      {activeTab === 'department' && (
        <div className="hrms-grid-3">
          {deptRows.map(d => (
            <div key={d.name} className="hrms-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={{ margin: 0, color: '#1f2937' }}>{d.name}</h4>
                <span className="hrms-badge badge-draft">{d.headcount} EMP</span>
              </div>
              <div style={{ fontSize: '13px', color: '#4b5563' }}>
                <strong>Head:</strong> {d.head}
              </div>
              <div style={{ fontSize: '13px', color: '#4b5563' }}>
                <strong>Budget:</strong> {d.budget}
              </div>
              <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid #e5e7eb' }}>
                {payrollSummary.deptTotals[d.name] ? (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                    <span>Monthly Payroll:</span>
                    <strong>{inr(payrollSummary.deptTotals[d.name].net)}</strong>
                  </div>
                ) : (
                  <div style={{ fontSize: '12px', color: '#9ca3af' }}>No payroll data</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── RECRUITMENT PIPELINE TAB ── */}
      {activeTab === 'recruitment' && (
        <div className="hrms-card">
          <h3 className="hrms-card-title"><HrmsIcon name="briefcase" size={16} /> Open Positions & Candidates</h3>
          <div className="hrms-grid-2">
            <div>
              <h4 style={{ marginBottom: '12px' }}>Open Positions</h4>
              <div className="hrms-table-container">
                <table className="hrms-table">
                  <thead>
                    <tr><th>Title</th><th>Department</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {initialOpenPositions.map(p => (
                      <tr key={p.id}>
                        <td><strong>{p.title}</strong></td>
                        <td>{p.department}</td>
                        <td><span className="hrms-badge badge-draft">{p.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div>
              <h4 style={{ marginBottom: '12px' }}>Recent Candidates</h4>
              <div className="hrms-table-container">
                <table className="hrms-table">
                  <thead>
                    <tr><th>Name</th><th>Role</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {candidates.length === 0 ? <tr><td colSpan={3}>No candidates found</td></tr> :
                     candidates.slice(0,5).map(c => (
                      <tr key={c.id}>
                        <td><strong>{c.name}</strong></td>
                        <td>{c.position || c.role || '-'}</td>
                        <td><span className="hrms-badge badge-paid">{c.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DRILL DOWN MODAL */}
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
