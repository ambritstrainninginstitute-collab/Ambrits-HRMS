import React, { useEffect, useState } from 'react';
import {
  initialOfficeSettings,
  initialEmployees,
  initialPayrollRecords,
  initialPayrollComponents,
  initialCandidates,
  initialAssets,
  initialAttendanceToday,
  initialApprovals,
  initialOpenPositions,
  initialAttendanceRegister,
  PAYROLL_CYCLE,
} from './mockData';
import AttendanceManagement from './components/attendance/AttendanceManagement';
import ShiftManagement from './components/schedule/ShiftManagement';
import LeaveManagement from './components/leave/LeaveManagement';
import HRDashboard from './components/dashboard/HRDashboard';
import EmployeeDatabase from './components/employee/EmployeeDatabase';
import LifecycleTracker from './components/employee/LifecycleTracker';
import OrganizationManagement from './components/organization/OrganizationManagement';
import EmployeeSelfService from './components/ess/EmployeeSelfService';
import TeamManagement from './components/team/TeamManagement';
import RecruitmentModule from './components/recruitment/RecruitmentModule';
import OnboardingTracker from './components/lifecycle/OnboardingTracker';
import OffboardingPipeline from './components/lifecycle/OffboardingPipeline';
import { PayrollReviewView, PayrollApprovalView, PayrollPaymentView } from './components/payroll/PayrollStageViews';
import EmployeeDocuments from './components/documents/EmployeeDocuments';
import HRLetters from './components/letters/HRLetters';
import HRHelpdesk from './components/helpdesk/HRHelpdesk';
import HRReports from './components/reports/HRReports';
import HrmsIcon from './components/common/HrmsIcon';
import { db } from './services/HrmsDataAdapter';
import { pushHrmsSalaryToAims } from './services/AimsExpensesPipeline';
import AttendanceService, { getTodayKey } from '../../services/AttendanceService';
import PayslipPrint from './components/payroll/PayslipPrint';
import './HrmsPortal.css';

// Sidebar navigation — modules 5–16 from the HRMS functional spec,
// plus the operational modules that already existed.
const NAV_SECTIONS = [
  {
    label: 'Overview',
    items: [
      { key: 'dashboard',    icon: 'grid',       label: 'Executive Dashboard' },
      { key: 'hrdashboard',  icon: 'trendUp',    label: 'HR Dashboard' },
    ],
  },
  {
    label: 'Time & Leave',
    items: [
      { key: 'attendance',   icon: 'fingerPrint', label: 'Attendance & Time' },
      { key: 'shifts',       icon: 'clock',       label: 'Shift & Work Schedule' },
      { key: 'leave',        icon: 'calendar',    label: 'Leave Management' },
    ],
  },
  {
    label: 'People',
    items: [
      { key: 'employees',    icon: 'users',      label: 'Employee Management' },
      { key: 'team',         icon: 'sitemap',    label: 'HR Manager / Team' },
      { key: 'organization', icon: 'building',   label: 'Organization' },
    ],
  },
  {
    label: 'Pay & Talent',
    items: [
      { key: 'payroll',      icon: 'banknote',   label: 'Payroll Management' },
      { key: 'recruitment',  icon: 'briefcase',  label: 'Recruitment / ATS' },
      { key: 'onboarding',   icon: 'lifecycle',  label: 'Onboarding' },
      { key: 'offboarding',  icon: 'logout',     label: 'Exit / Offboarding' },
    ],
  },
  {
    label: 'Documents & Ops',
    items: [
      { key: 'documents',    icon: 'folder',     label: 'Employee Documents' },
      { key: 'letters',      icon: 'fileText',   label: 'HR Letters' },
      { key: 'helpdesk',     icon: 'messageCircle', label: 'HR Helpdesk' },
      { key: 'assets',       icon: 'packageBox', label: 'Institute Assets' },
      { key: 'reports',      icon: 'layers',     label: 'HR Reports' },
    ],
  },
];

const TAB_TITLES = {
  dashboard:   'Executive Overview & Attendance Controls',
  attendance:  'Attendance & Time — Punches, Shifts & Corrections',
  shifts:      'Shift & Work Schedule',
  leave:       'Leave Management',
  hrdashboard: 'HR Dashboard — Workforce Overview',
  employees:   'Central Employee Database & Lifecycle',
  ess:         'Employee Self-Service',
  team:        'HR Manager / Team Management',
  organization:'Organization Management — Structure & Reporting Hierarchy',
  payroll:     'Payroll Management (Gross − Deductions = Net)',
  recruitment: 'Recruitment / ATS — Full Hiring Pipeline',
  onboarding:  'Onboarding',
  offboarding: 'Employee Exit / Offboarding',
  documents:   'Employee Documents',
  letters:     'HR Letters & Document Generation',
  helpdesk:    'Employee Requests / HR Helpdesk',
  assets:      'Institute Asset Inventory & Accountability',
  reports:     'HR Reports',
};

// Helper to merge local UI demo overrides (stored in sessionStorage)
// without performing any backend writes
const applyEmployeeOverrides = (list) => {
  if (!Array.isArray(list)) return list;
  try {
    const raw = sessionStorage.getItem('ambrits_hrms_ui_employee_overrides');
    if (!raw) return list;
    const overrides = JSON.parse(raw);
    return list.map((emp) => {
      const o = overrides[emp.id] || overrides[emp.employeeId];
      return o ? { ...emp, ...o } : emp;
    });
  } catch {
    return list;
  }
};

export default function HrmsPortal() {
  const [activeTab, setActiveTab] = useState('dashboard');

  // Settings & Emergency Toggle State
  const [settings, setSettings] = useState(initialOfficeSettings);
  const [employees, setEmployees] = useState(() => {
    try {
      const cached = sessionStorage.getItem('ambrits_employees_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return applyEmployeeOverrides(parsed);
      }
    } catch {}
    return applyEmployeeOverrides(initialEmployees);
  });
  const [payroll, setPayroll] = useState(initialPayrollRecords);
  const [candidates, setCandidates] = useState([]);
  const [assets, setAssets] = useState([]);
  const [attendance, setAttendance] = useState(() => {
    try {
      const todayKey = getTodayKey ? getTodayKey() : new Date().toISOString().split('T')[0];
      const cached = AttendanceService.getCachedRecords ? AttendanceService.getCachedRecords(todayKey) : null;
      if (Array.isArray(cached) && cached.length > 0) return cached;
    } catch {}
    return initialAttendanceToday;
  });
  const [approvals] = useState([]);
  const [openPositions] = useState([]);
  const [expandedKpi, setExpandedKpi] = useState(null); // 'staff' | 'payroll' | 'applicants' | 'notice'

  // Attendance register lives at portal level so the header date-picker
  // can drive which day's punches the Attendance tab shows.
  const [attendanceRegister, setAttendanceRegister] = useState(initialAttendanceRegister);
  const [registerDate, setRegisterDate] = useState(() => new Date().toISOString().split('T')[0]);

  // ── STRICT READ-ONLY TAP: Real Biometric/Web Attendance, Leaves, Shifts & Employees ───
  useEffect(() => {
    let active = true;
    db.getLiveAttendance(registerDate).then((liveRows) => {
      if (active && liveRows && liveRows.length > 0) {
        setAttendanceRegister(prev => {
          const others = prev.filter(r => r.date !== registerDate);
          return [...liveRows, ...others];
        });
        const todayKey = getTodayKey ? getTodayKey() : new Date().toISOString().split('T')[0];
        if (registerDate === todayKey) {
          setAttendance(liveRows);
        }
      }
    }).catch(e => console.warn('[HrmsAdminPortal] Live attendance read:', e));
    return () => { active = false; };
  }, [registerDate]);

  // Live real-time subscription to today's biometric / web punches
  useEffect(() => {
    let active = true;
    const todayKey = getTodayKey ? getTodayKey() : new Date().toISOString().split('T')[0];
    const unsub = AttendanceService.subscribeToDate ? AttendanceService.subscribeToDate(
      todayKey,
      (liveRecords) => {
        if (active && Array.isArray(liveRecords) && liveRecords.length > 0) {
          setAttendance(liveRecords);
        }
      },
      (err) => console.warn('[HrmsAdminPortal] Today attendance subscribe:', err)
    ) : () => {};

    return () => {
      active = false;
      if (typeof unsub === 'function') unsub();
    };
  }, []);

  useEffect(() => {
    let active = true;
    const unsub = db.subscribeEmployees ? db.subscribeEmployees((liveEmps) => {
      if (active && liveEmps && liveEmps.length > 0) {
        setEmployees(applyEmployeeOverrides(liveEmps));
      }
    }) : () => {};

    db.getEmployees().then((liveEmps) => {
      if (active && liveEmps && liveEmps.length > 0) {
        setEmployees(applyEmployeeOverrides(liveEmps));
      }
    }).catch(e => console.warn('[HrmsAdminPortal] Live employees read:', e));

    db.getPayrollRecords().then((livePayroll) => {
      if (active && livePayroll && livePayroll.length > 0) {
        setPayroll(livePayroll);
      }
    }).catch(e => console.warn('[HrmsAdminPortal] Live payroll read:', e));

    // Live candidates from hrms_candidates (read-only) — falls back to mock if empty
    db.getCandidates().then((liveCandidates) => {
      if (active && liveCandidates && liveCandidates.length > 0) {
        setCandidates(liveCandidates);
      }
    }).catch(e => console.warn('[HrmsAdminPortal] Live candidates read:', e));

    // Live assets from hrms_assets (read-only) — falls back to mock if empty
    db.getAssets().then((liveAssets) => {
      if (active && liveAssets && liveAssets.length > 0) {
        setAssets(liveAssets);
      }
    }).catch(e => console.warn('[HrmsAdminPortal] Live assets read:', e));

    // Live settings from hrms_settings
    if (typeof db.getSettings === 'function') {
      db.getSettings().then((liveSettings) => {
        if (active && liveSettings && typeof liveSettings.allowManualWebPunch === 'boolean') {
          setSettings(prev => ({ ...prev, ...liveSettings }));
        }
      }).catch(e => console.warn('[HrmsAdminPortal] Live settings read:', e));
    }

    return () => {
      active = false;
      if (typeof unsub === 'function') unsub();
    };
  }, []);

  // ponytail: payroll already fetched in [] effect above — removed duplicate [employees] re-fetch

  // Mobile nav drawer (multi-platform UI)
  const [navOpen, setNavOpen] = useState(false);
  const closeNav = () => setNavOpen(false);
  useEffect(() => {
    document.body.classList.toggle('hrms-nav-open', navOpen);
    return () => document.body.classList.remove('hrms-nav-open');
  }, [navOpen]);

  // Scroll the portal back to the top whenever the active tab changes —
  // the scrolling container is .hrms-main, not the window.
  useEffect(() => {
    const main = document.querySelector('.hrms-main');
    if (main) main.scrollTop = 0;
    window.scrollTo(0, 0);
  }, [activeTab]);

  // Modal for Payslip View
  const [selectedPayslip, setSelectedPayslip] = useState(null);
  const [selectedIncentiveStaff, setSelectedIncentiveStaff] = useState(null);
  const [incentiveTab, setIncentiveTab] = useState('cycle');

  // Toggle Emergency Attendance Web Clock-in
  const handleToggleEmergencyPunch = () => {
    setSettings(prev => {
      const nextSettings = {
        ...prev,
        allowManualWebPunch: !prev.allowManualWebPunch,
      };
      if (typeof db.saveSettings === 'function') {
        db.saveSettings(nextSettings).catch(e => console.warn('[HrmsAdminPortal] saveSettings error:', e));
      }
      return nextSettings;
    });
  };

  // Move the featured employee through the lifecycle (page-level Employee Lifecycle card)
  const handleLifecycleChange = (id, updates) => {
    setEmployees((prev) => {
      const next = prev.map((emp) =>
        emp.id === id || emp.employeeId === id ? { ...emp, ...updates } : emp,
      );
      try {
        const raw = sessionStorage.getItem('ambrits_hrms_ui_employee_overrides');
        const existing = raw ? JSON.parse(raw) : {};
        existing[id] = { ...(existing[id] || {}), ...updates };
        sessionStorage.setItem('ambrits_hrms_ui_employee_overrides', JSON.stringify(existing));
      } catch (e) {
        console.warn('Lifecycle override store error:', e);
      }
      return next;
    });
  };

  // Representative employee shown by the page-level lifecycle tracker:
  // always pick a non-relieved employee so a live current-stage is visible.
  const featuredEmployee =
    employees.find(emp => emp.status !== 'Relieved') || employees[0];

  // ── MODULE 7 payroll engine ──
  // Structured components (HRA, allowances, OT, tax, PF, loan, advance)
  // layered onto the balanced sheet's editable values.
  const componentsOf = (employeeId) => initialPayrollComponents[employeeId] || {};

  const grossEarningsOf = (row) => {
    const c = componentsOf(row.employeeId);
    const overtimePay = (c.overtimeHours || 0) * (c.overtimeRate || 0);
    return (
      (row.baseSalary || 0) +
      (c.hra || 0) +
      (c.allowances || 0) +
      (row.customBonus || 0) +
      (row.customIncentive || 0) +
      overtimePay
    );
  };

  const totalDeductionsOf = (row) => {
    const c = componentsOf(row.employeeId);
    return (
      (row.lopDeduction || 0) +
      (row.otherDeduction || 0) +
      (c.tax || 0) +
      (c.pf || 0) +
      (c.loanEmi || 0) +
      (c.advanceRecovered || 0)
    );
  };

  // Calculate Net Pay dynamically in INR (₹): Gross − Deductions = Net.
  const calculateNetPay = (row) =>
    Math.max(0, grossEarningsOf(row) - totalDeductionsOf(row));

  // Cycle totals for the Gross − Deductions = Net formula strip.
  const totalGross = payroll.reduce((s, r) => s + grossEarningsOf(r), 0);
  const totalDeductions = payroll.reduce((s, r) => s + totalDeductionsOf(r), 0);
  const totalNet = payroll.reduce((s, r) => s + calculateNetPay(r), 0);
  const draftCount = payroll.filter((r) => r.status === 'Draft').length;
  const inReviewCount = payroll.filter((r) => r.status === 'In Review').length;
  const approvedCount = payroll.filter((r) => r.status === 'Approved').length;
  const paidCount = payroll.filter((r) => r.status === 'Paid').length;

  // MODULE 7 payroll workflow:
  // Attendance → Payroll Calculation → Review → Approval → Payslip → Payment
  // Every step is CLICKABLE and opens that stage's dedicated screen
  // (Review / Approval / Payment get their own views, like the reference app).
  const [payrollStage, setPayrollStage] = useState('dashboard');
  const [reviewSelection, setReviewSelection] = useState([]);

  const payrollFlow = [
    { key: 'dashboard', label: 'Dashboard', icon: 'grid', done: true,
      blurb: 'Full payroll sheet for the cycle — every employee, every component.' },
    { key: 'attendance', label: 'Attendance', icon: 'fingerPrint', done: true,
      sub: `${PAYROLL_CYCLE} • 26 days fed`,
      blurb: 'Input stage — every payroll row is fed from the monthly attendance register (26 working days).' },
    { key: 'calculation', label: 'Calculation', icon: 'grid', done: payroll.length > 0,
      sub: `${payroll.length} drafts computed`,
      blurb: 'Gross = Basic + HRA + Allowances + Bonuses + Incentives + Overtime. Deductions = LOP + Loans + Advance + Tax + PF + Other.' },
    { key: 'review', label: 'Review', icon: 'clipboard', done: draftCount === 0,
      sub: `${draftCount} draft row${draftCount === 1 ? '' : 's'}`,
      blurb: 'Draft rows awaiting HR review — verify components, then send for approval.' },
    { key: 'approval', label: 'Approval', icon: 'shieldCheck', done: approvedCount + paidCount === payroll.length,
      sub: `${inReviewCount} awaiting sign-off`,
      blurb: 'Reviewed payrolls waiting for the Principal\u2019s approval.' },
    { key: 'payslip', label: 'Payslip', icon: 'fileText', done: approvedCount + paidCount > 0,
      sub: approvedCount + paidCount > 0 ? 'ready to print' : 'after approval',
      blurb: 'Printable A4 payslips for reviewed and approved rows.' },
    { key: 'payment', label: 'Payment', icon: 'creditCard', done: paidCount === payroll.length,
      sub: `${paidCount}/${payroll.length} paid`,
      blurb: 'Bank transfers for approved salaries — “Mark as Paid” settles with a TXN ID.' },
  ];
  const firstPendingFlow = payrollFlow.findIndex((s) => !s.done);
  const activeFlowStep = payrollFlow.find((s) => s.key === payrollStage) || null;

  // The dashboard sheet shows every row; stage screens filter within themselves.
  const visiblePayroll = payroll;

  // Update an editable payroll field (HR adjusts baseSalary, LOP, bonus, deduction, incentive)
  const handlePayrollChange = (id, field, value) => {
    setPayroll(prev => prev.map(row => {
      if (row.id === id) {
        const numVal = parseFloat(value) || 0;
        let updated = { ...row, [field]: numVal };

        if (field === 'baseSalary') {
          // Off-shift / LOP is not auto-deducted unless explicitly entered by admin
          const lopDeduction = row.lopDeduction || 0;
          updated = {
            ...updated,
            baseSalary: numVal,
            lopDeduction,
            notInAims: numVal === 0,
            aimsWarning: numVal === 0 ? '⚠️ Not in AIMS' : null,
            isCustomSalary: numVal > 0,
          };
          const empTargetId = row.empDocId || row.employeeId || row.id;
          if (empTargetId && typeof db.updateEmployee === 'function') {
            db.updateEmployee(empTargetId, { baseSalary: numVal, isCustomSalary: true }).catch(err => {
              console.warn('[HRMS] Failed to update employee base salary:', err);
            });
          }
          if (typeof db.updatePayrollRecord === 'function') {
            db.updatePayrollRecord(row.id, { baseSalary: numVal, lopDeduction, isCustomSalary: true }).catch(err => {
              console.warn('[HRMS] Failed to update payroll base salary:', err);
            });
          }
          setEmployees(empPrev => empPrev.map(emp =>
            (emp.id === empTargetId || emp.employeeId === empTargetId || emp.id === row.id)
              ? { ...emp, baseSalary: numVal, notInAims: false, aimsWarning: null }
              : emp
          ));
        } else if (field === 'lopDeduction' || field === 'customBonus' || field === 'customIncentive' || field === 'otherDeduction') {
          if (typeof db.updatePayrollRecord === 'function') {
            db.updatePayrollRecord(row.id, { [field]: numVal }).catch(() => {});
          }
        }
        return updated;
      }
      return row;
    }));
  };

  // Dynamic 30-day custom salary cycle anchor editor (Client-configured, 100% reactive, zero backend writes)
  const handleSalaryDayChange = (empId, newDay) => {
    const numDay = Math.max(1, Math.min(28, Number(newDay) || 10));

    // 1. Update in-memory employees state
    setEmployees((prev) =>
      prev.map((emp) => {
        if (emp.id === empId || emp.employeeId === empId) {
          return {
            ...emp,
            salaryDay: numDay,
            cycleCutoffDay: numDay,
            workSchedule: { ...(emp.workSchedule || {}), salaryDay: numDay },
          };
        }
        return emp;
      })
    );

    // 2. Persist to isolated hrms_employees collection and local session overrides
    try {
      const raw = sessionStorage.getItem('ambrits_hrms_ui_employee_overrides');
      const existing = raw ? JSON.parse(raw) : {};
      existing[empId] = {
        ...(existing[empId] || {}),
        salaryDay: numDay,
        cycleCutoffDay: numDay,
        'workSchedule.salaryDay': numDay,
      };
      sessionStorage.setItem('ambrits_hrms_ui_employee_overrides', JSON.stringify(existing));
    } catch (e) {
      console.warn('Salary day override store notice:', e);
    }
    if (typeof db.updateEmployee === 'function') {
      db.updateEmployee(empId, {
        salaryDay: numDay,
        cycleCutoffDay: numDay,
        'workSchedule.salaryDay': numDay,
      }).catch(err => console.warn('[HRMS] Salary day db persist notice:', err?.message || err));
    }

    // 3. Dynamically recompute that employee's 30-day window, incentives & LOP in payroll
    setPayroll((prev) =>
      prev.map((row) => {
        if (
          row.empDocId === empId ||
          row.employeeId === empId ||
          row.id === empId ||
          row.id === `pay-${empId}`
        ) {
          const now = new Date();
          const start = new Date(now.getFullYear(), now.getMonth() - 1, numDay);
          const end = new Date(now.getFullYear(), now.getMonth(), numDay - 1);
          end.setHours(23, 59, 59, 999);
          const startKey = start.toISOString().split('T')[0];
          const endKey = end.toISOString().split('T')[0];
          const fmtShort = (d) =>
            d ? d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '';

          // Filter student incentives for this exact 30-day window
          const allInc =
            row.allAimsIncentivesList && row.allAimsIncentivesList.length > 0
              ? row.allAimsIncentivesList
              : row.aimsIncentivesList || [];
          const cycleInc = allInc.filter((i) => !i.date || (i.date >= startKey && i.date <= endKey));
          const activeInc = cycleInc.length > 0 ? cycleInc : allInc;
          const totalInc = activeInc.reduce((s, i) => s + (i.amount || 0), 0);

          return {
            ...row,
            salaryDay: numDay,
            cycleStartDate: startKey,
            cycleEndDate: endKey,
            cycleWindowLabel: `${fmtShort(start)} – ${fmtShort(end)}`,
            cycleDays: 30,
            aimsIncentivesList: cycleInc,
            customIncentive: totalInc,
            incentiveCount: activeInc.length,
            cycleIncentiveCount: cycleInc.length,
          };
        }
        return row;
      })
    );
  };

  // Payroll status chain: Draft → In Review → Approved → Paid
  // (Review by HR Manager, Approval by the Principal, Payment via bank transfer).
  const REVIEWER_NAME = 'HR Manager';
  const APPROVER_NAME = 'Ambrits Academic Director';

  const sendForApproval = (ids) => {
    setPayroll(prev => prev.map(row => (
      ids.includes(row.id) && (row.status === 'Draft' || row.status === 'Pending')
        ? { ...row, status: 'In Review', reviewedBy: REVIEWER_NAME }
        : row
    )));
    setReviewSelection([]);
  };

  const approvePayroll = (id) => {
    setPayroll(prev => prev.map(row => (
      row.id === id && row.status === 'In Review'
        ? { ...row, status: 'Approved', approvedBy: APPROVER_NAME }
        : row
    )));
  };

  const approveAllPayroll = () => {
    setPayroll(prev => prev.map(row => (
      row.status === 'In Review' ? { ...row, status: 'Approved', approvedBy: APPROVER_NAME } : row
    )));
  };

  const markPayrollPaid = (id) => {
    setPayroll(prev => prev.map(row => (
      row.id === id
        ? {
            ...row,
            status: 'Paid',
            paidDate: new Date().toISOString().split('T')[0],
            payMethod: 'Bank Transfer',
            txnId: `TXN-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${(row.employeeId || '00').slice(-2)}`,
          }
        : row
    )));
  };

  // Sheet shortcut button: advances one step of the chain (or undoes a payment).
  const advancePayrollStatus = (id) => {
    setPayroll(prev => prev.map(row => {
      if (row.id !== id) return row;
      if (row.status === 'Draft' || row.status === 'Pending') return { ...row, status: 'In Review', reviewedBy: REVIEWER_NAME };
      if (row.status === 'In Review') return { ...row, status: 'Approved', approvedBy: APPROVER_NAME };
      if (row.status === 'Approved') {
        const net = calculateNetPay(row);
        const paidDate = new Date().toISOString().split('T')[0];
        const updatedRow = {
          ...row,
          status: 'Paid',
          paidDate,
          payMethod: 'Bank Transfer',
          txnId: `TXN-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${(row.employeeId || '00').slice(-2)}`,
        };
        // Circular sync: Push salary payout to AIMS expenses
        pushHrmsSalaryToAims(updatedRow, net, PAYROLL_CYCLE).then(res => {
          console.info('[AIMS Sync] Pushed approved salary to AIMS accounting:', res);
        }).catch(err => {
          console.warn('[AIMS Sync] Background sync notice:', err?.message || err);
        });
        if (typeof db.updatePayrollRecord === 'function') {
          db.updatePayrollRecord(row.id, { status: 'Paid', paidDate, netSalary: net, txnId: updatedRow.txnId });
        }
        return updatedRow;
      }
      return { ...row, status: 'Pending', paidDate: null, txnId: null, payMethod: null, reviewedBy: null, approvedBy: null };
    }));
  };

  // Move candidate through ATS stages (legacy statuses power the pipeline board)
  const handleCandidateStageChange = (id, newStage) => {
    setCandidates(prev => {
      const candidate = prev.find(c => c.id === id);
      if (candidate && (newStage === 'Hired' || newStage === 'Joined')) {
        // Business rule: Auto-convert hired candidate to employee in Probation
        setEmployees(existing => {
          const alreadyExists = existing.some(e => e.name?.toLowerCase().trim() === candidate.name?.toLowerCase().trim());
          if (alreadyExists) return existing;
          const existingNumbers = existing
            .map(e => parseInt((e.employeeId || '').replace(/\D/g, ''), 10))
            .filter(n => !isNaN(n));
          const nextNum = existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : 1;
          const employeeId = `AMB-${String(nextNum).padStart(3, '0')}`;
          const newEmp = {
            id: `emp-${Date.now()}`,
            employeeId,
            name: candidate.name,
            role: candidate.position || 'Faculty Trainer',
            department: candidate.department || 'Academic Faculty & Counseling',
            email: candidate.email || `${candidate.name.toLowerCase().replace(/\s+/g, '')}@ambrits.com`,
            phone: candidate.phone || '+91 93919 93919',
            joiningDate: new Date().toISOString().split('T')[0],
            baseSalary: Number(candidate.expectedSalary) || 40000,
            status: 'Probation',
            leaveBalance: { casual: 6, sick: 6, unpaid: 0 },
            assignedAssets: [],
            performanceScore: 100,
            workLocation: 'Main Campus — Hyderabad',
          };
          if (typeof db.addEmployee === 'function') {
            db.addEmployee(newEmp).catch(err => console.warn('[HRMS] Add employee from candidate error:', err));
          }
          return [newEmp, ...existing];
        });
      }
      return prev.map(can => can.id === id ? { ...can, status: newStage } : can);
    });

    if (typeof db.updateCandidateStage === 'function') {
      db.updateCandidateStage(id, newStage).catch(err => {
        console.warn('[HRMS] Candidate stage update notice:', err?.message || err);
      });
    }
  };

  return (
    <div className="hrms-container">
      {/* ── Mobile top bar (drawer trigger) ── */}
      <header className="hrms-mobile-bar">
        <button
          type="button"
          className="hrms-nav-toggle"
          onClick={() => setNavOpen(true)}
          aria-label="Open navigation"
          aria-expanded={navOpen}
        >
          <HrmsIcon name="menu" size={20} />
        </button>
        <span className="hrms-mobile-title">
          <span className="hrms-logo-box">AM</span>
          Ambrits HRMS
        </span>
      </header>

      {/* ── Sidebar Navigation ── */}
      <aside className={`hrms-sidebar ${navOpen ? 'open' : ''}`}>
        <div className="hrms-brand">
          <div className="hrms-logo-box">AM</div>
          <div>
            <h2 className="hrms-brand-title">Ambrits HRMS</h2>
            <span className="hrms-brand-badge">Enterprise v3.0</span>
          </div>
        </div>

        <nav className="hrms-nav">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label} className="hrms-nav-section">
              <div className="hrms-nav-label">{section.label}</div>
              {section.items.map((item) => (
                <button
                  key={item.key}
                  className={`hrms-nav-item ${activeTab === item.key ? 'active' : ''}`}
                  onClick={() => { setActiveTab(item.key); closeNav(); }}
                >
                  <HrmsIcon name={item.icon} size={16} />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="hrms-sidebar-footer">
          <div className="hrms-status-dot"></div>
          <span>Client App: <strong>Active & Isolated</strong></span>
        </div>
      </aside>

      {/* ── Mobile drawer overlay ── */}
      {navOpen && (
        <div
          className="hrms-nav-overlay"
          onClick={closeNav}
          aria-hidden="true"
        />
      )}

      {/* ── Main Content Area ── */}
      <main className="hrms-main">
        {/* Top Header */}
        <header className="hrms-header">
          <div>
            <h1 className="hrms-page-title">{TAB_TITLES[activeTab]}</h1>
            <p className="hrms-page-subtitle">Ambrits Training Institute • Production Isolated Portal</p>
          </div>

          <div className="hrms-header-actions">
            {activeTab === 'attendance' && (
              <>
                <label className="hrms-date-picker" title="Filter register by date">
                  <HrmsIcon name="calendar" size={14} className="hrms-date-ic" />
                  <input
                    type="date"
                    value={registerDate}
                    onChange={(e) => setRegisterDate(e.target.value)}
                    aria-label="Attendance date"
                  />
                </label>
                <button
                  type="button"
                  className="hrms-export-btn"
                  onClick={() => {
                    const rows = attendanceRegister.filter((r) => r.date === registerDate);
                    const header = 'Employee ID,Employee,Department,Shift,In,Out,Status,Worked Hours,Source\n';
                    const body = rows
                      .map((r) => {
                        const mins = r.inTime && r.outTime
                          ? Math.max(0, Math.round((new Date(`2000-01-01T${r.outTime}`) - new Date(`2000-01-01T${r.inTime}`)) / 60000) - (r.breakMinutes || 0))
                          : null;
                        const hrs = mins != null ? `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m` : '—';
                        return [r.employeeId, r.name, r.department, r.shift, r.inTime || '—', r.outTime || '—', r.status, hrs, r.punchSource]
                          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
                          .join(',');
                      })
                      .join('\n');
                    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `attendance-${registerDate}.csv`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  <HrmsIcon name="downloadIn" size={14} /> Export
                </button>
              </>
            )}
            <a href="/hrms/portal" className="hrms-portal-switch-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#2563eb', color: '#fff', padding: '7px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: 600, textDecoration: 'none' }}>
              <HrmsIcon name="user" size={14} /> Open Employee Portal (ESS)
            </a>
            <a href="/admin" className="hrms-back-btn">← Back to Legacy Attendance</a>
          </div>
        </header>

        {/* ── Executive dashboard & emergency toggle ── */}
        {activeTab === 'dashboard' && (
          <div className="hrms-tab-content">
            <div className={`hrms-emergency-card ${settings.allowManualWebPunch ? 'warning-active' : ''}`}>
              <div className="hrms-emergency-info">
                <div className="hrms-emergency-icon">
                  <HrmsIcon
                    name={settings.allowManualWebPunch ? 'alertTriangle' : 'shieldCheck'}
                    size={32}
                    strokeWidth={1.6}
                    style={{ color: settings.allowManualWebPunch ? '#dc2626' : '#16a34a' }}
                  />
                </div>
                <div>
                  <h3 className="hrms-emergency-title">
                    Biometric Hardware Fallback Control: {settings.allowManualWebPunch ? 'EMERGENCY WEB CLOCK-IN ACTIVE' : 'NORMAL HARDWARE ATTENDANCE'}
                  </h3>
                  <p className="hrms-emergency-desc">
                    {settings.allowManualWebPunch
                      ? 'Biometric device offline override is ENABLED. Staff can currently clock in/out via web buttons.'
                      : 'Hardware device online. Manual web buttons are hidden. Attendance strictly requires biometric machine punches.'}
                  </p>
                </div>
              </div>

              <button
                onClick={handleToggleEmergencyPunch}
                className={`hrms-toggle-btn ${settings.allowManualWebPunch ? 'btn-danger' : 'btn-primary'}`}
                title="Toggle manual web clock-in during biometric device outages"
              >
                {settings.allowManualWebPunch ? 'Switch to Hardware Attendance' : 'Enable Emergency Web Mode'}
              </button>
            </div>

            <div className="hrms-grid-4">
              {/* Card 1: Total Active Staff */}
              <div
                className={`hrms-kpi-card hrms-kpi-interactive ${expandedKpi === 'staff' ? 'hrms-kpi-active' : ''}`}
                onClick={() => setExpandedKpi(prev => prev === 'staff' ? null : 'staff')}
                role="button"
                tabIndex={0}
                aria-expanded={expandedKpi === 'staff'}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpandedKpi(prev => prev === 'staff' ? null : 'staff'); } }}
              >
                <div className="hrms-kpi-header-row">
                  <span className="hrms-kpi-label">Total Active Staff</span>
                  <span className="hrms-kpi-chevron">{expandedKpi === 'staff' ? '▲' : '▼'}</span>
                </div>
                <span className="hrms-kpi-val">{employees.filter(e => e.status !== 'Relieved').length}</span>
                <span className="hrms-kpi-sub">Excluding relieved staff</span>
                <span className="hrms-kpi-hint">{expandedKpi === 'staff' ? '▲ Click to collapse' : '▼ Click to view staff details'}</span>
              </div>

              {/* Card 2: Monthly Net Payroll */}
              <div
                className={`hrms-kpi-card hrms-kpi-interactive ${expandedKpi === 'payroll' ? 'hrms-kpi-active' : ''}`}
                onClick={() => setExpandedKpi(prev => prev === 'payroll' ? null : 'payroll')}
                role="button"
                tabIndex={0}
                aria-expanded={expandedKpi === 'payroll'}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpandedKpi(prev => prev === 'payroll' ? null : 'payroll'); } }}
              >
                <div className="hrms-kpi-header-row">
                  <span className="hrms-kpi-label">Monthly Net Payroll</span>
                  <span className="hrms-kpi-chevron">{expandedKpi === 'payroll' ? '▲' : '▼'}</span>
                </div>
                <span className="hrms-kpi-val">
                  ₹{payroll.reduce((s, r) => s + calculateNetPay(r), 0).toLocaleString('en-IN')}
                </span>
                <span className="hrms-kpi-sub">{PAYROLL_CYCLE} cycle</span>
                <span className="hrms-kpi-hint">{expandedKpi === 'payroll' ? '▲ Click to collapse' : '▼ Click for calculation breakdown'}</span>
              </div>

              {/* Card 3: Google Form Applicants */}
              <div
                className={`hrms-kpi-card hrms-kpi-interactive ${expandedKpi === 'applicants' ? 'hrms-kpi-active' : ''}`}
                onClick={() => setExpandedKpi(prev => prev === 'applicants' ? null : 'applicants')}
                role="button"
                tabIndex={0}
                aria-expanded={expandedKpi === 'applicants'}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpandedKpi(prev => prev === 'applicants' ? null : 'applicants'); } }}
              >
                <div className="hrms-kpi-header-row">
                  <span className="hrms-kpi-label">Google Form Applicants</span>
                  <span className="hrms-kpi-chevron">{expandedKpi === 'applicants' ? '▲' : '▼'}</span>
                </div>
                <span className="hrms-kpi-val">{candidates.length}</span>
                <span className="hrms-kpi-sub">Active pipeline candidates</span>
                <span className="hrms-kpi-hint">{expandedKpi === 'applicants' ? '▲ Click to collapse' : '▼ Click to view recruitment'}</span>
              </div>

              {/* Card 4: Staff on 60-Day Notice */}
              <div
                className={`hrms-kpi-card hrms-kpi-interactive ${expandedKpi === 'notice' ? 'hrms-kpi-active' : ''}`}
                onClick={() => setExpandedKpi(prev => prev === 'notice' ? null : 'notice')}
                role="button"
                tabIndex={0}
                aria-expanded={expandedKpi === 'notice'}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpandedKpi(prev => prev === 'notice' ? null : 'notice'); } }}
              >
                <div className="hrms-kpi-header-row">
                  <span className="hrms-kpi-label">Staff on 60-Day Notice</span>
                  <span className="hrms-kpi-chevron">{expandedKpi === 'notice' ? '▲' : '▼'}</span>
                </div>
                <span className="hrms-kpi-val">{employees.filter(e => e.status === 'Notice Period').length}</span>
                <span className="hrms-kpi-sub">
                  {(() => {
                    const onNotice = employees.find(e => e.status === 'Notice Period');
                    if (!onNotice) return 'No staff on notice';
                    const exit = onNotice.expectedExitDate
                      ? new Date(onNotice.expectedExitDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
                      : '';
                    return `${onNotice.name}${exit ? ` (${exit})` : ''}`;
                  })()}
                </span>
                <span className="hrms-kpi-hint">{expandedKpi === 'notice' ? '▲ Click to collapse' : '▼ Click to view notice details'}</span>
              </div>
            </div>

            {/* ── EXPANDABLE KPI BREAKDOWN PANELS ── */}
            {expandedKpi === 'staff' && (
              <div className="hrms-kpi-expanded-drawer">
                <div className="hrms-drawer-head">
                  <div>
                    <div className="hrms-drawer-title">
                      <HrmsIcon name="users" size={18} />
                      Active Institute Staff Directory ({employees.filter(e => e.status !== 'Relieved').length} Staff Members)
                    </div>
                    <div className="hrms-drawer-subtitle">
                      Excluding relieved staff • Live roster across faculty, counseling, and operations
                    </div>
                  </div>
                  <button type="button" className="hrms-drawer-close" onClick={() => setExpandedKpi(null)}>✕ Close</button>
                </div>

                <div className="hrms-calc-metric-pills">
                  <div className="hrms-calc-pill">
                    <div className="hrms-calc-pill-label">Total Active Staff</div>
                    <div className="hrms-calc-pill-val" style={{ color: '#2563eb' }}>{employees.filter(e => e.status !== 'Relieved').length}</div>
                  </div>
                  <div className="hrms-calc-pill">
                    <div className="hrms-calc-pill-label">Academic & PTE Faculty</div>
                    <div className="hrms-calc-pill-val">{employees.filter(e => (e.department || '').toLowerCase().includes('academic') || (e.department || '').toLowerCase().includes('pte')).length}</div>
                  </div>
                  <div className="hrms-calc-pill">
                    <div className="hrms-calc-pill-label">Counseling & Admissions</div>
                    <div className="hrms-calc-pill-val">{employees.filter(e => (e.department || '').toLowerCase().includes('counseling') || (e.department || '').toLowerCase().includes('admission')).length}</div>
                  </div>
                  <div className="hrms-calc-pill">
                    <div className="hrms-calc-pill-label">Campus Operations</div>
                    <div className="hrms-calc-pill-val">{employees.filter(e => (e.department || '').toLowerCase().includes('operations')).length}</div>
                  </div>
                </div>

                <div className="hrms-table-container">
                  <table className="hrms-table">
                    <thead>
                      <tr>
                        <th>Staff Member</th>
                        <th>Emp ID</th>
                        <th>Designation & Role</th>
                        <th>Department</th>
                        <th>Work Location</th>
                        <th>Salary Anchor Day</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {employees.filter(e => e.status !== 'Relieved').map(emp => (
                        <tr key={emp.id || emp.employeeId}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#e0e7ff', color: '#3730a3', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700 }}>
                                {(emp.name || 'E').slice(0, 1).toUpperCase()}
                              </div>
                              <strong>{emp.name}</strong>
                            </div>
                          </td>
                          <td><code>{emp.employeeId || emp.id}</code></td>
                          <td>{emp.designation || emp.role || 'Faculty Trainer'}</td>
                          <td>{emp.department || 'Academic Faculty'}</td>
                          <td>{emp.workLocation || 'Main Campus'}</td>
                          <td>{emp.salaryDay ? `${emp.salaryDay}th of month` : '10th of month'}</td>
                          <td>
                            <span className={`hrms-badge ${emp.status === 'Active' ? 'badge-confirmed' : 'badge-draft'}`}>
                              {emp.status || 'Active'}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="hrms-btn-sm"
                              style={{ padding: '3px 8px', fontSize: 11 }}
                              onClick={() => { setActiveTab('employees'); setExpandedKpi(null); }}
                            >
                              Manage →
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {expandedKpi === 'payroll' && (() => {
              const netPayrollTotal = payroll.reduce((s, r) => s + calculateNetPay(r), 0);
              const baseSalaryTotal = payroll.reduce((s, r) => s + (r.baseSalary || 0), 0);
              const totalIncentives = payroll.reduce((s, r) => s + (r.customIncentive || 0), 0);
              const totalDeductions = payroll.reduce((s, r) => s + totalDeductionsOf(r), 0);
              const staffWithIncentives = payroll.filter(r => (r.customIncentive || 0) > 0);

              return (
                <div className="hrms-kpi-expanded-drawer">
                  <div className="hrms-drawer-head">
                    <div>
                      <div className="hrms-drawer-title">
                        <HrmsIcon name="banknote" size={18} />
                        Monthly Net Payroll Breakdown & Calculation (₹{netPayrollTotal.toLocaleString('en-IN')})
                      </div>
                      <div className="hrms-drawer-subtitle">
                        Current 30-Day Cycle • Formula: Net Payable = Total Base Salary + Total (Incentive) − Total Deductions
                      </div>
                    </div>
                    <button type="button" className="hrms-drawer-close" onClick={() => setExpandedKpi(null)}>✕ Close</button>
                  </div>

                  <div className="hrms-calc-summary-banner">
                    <div className="hrms-calc-summary-formula">
                      Formula: Net Payable = Total Base Salary + Total (Incentive) − Total Deductions
                    </div>
                    <div className="hrms-calc-summary-text">
                      <strong>Calculation Breakdown:</strong> Net payroll for this cycle is <strong>₹{netPayrollTotal.toLocaleString('en-IN')}</strong>, calculated as{' '}
                      {staffWithIncentives.length > 0 ? (
                        <>
                          {staffWithIncentives.map((r, i) => (
                            <span key={r.employeeId || r.id}>
                              {i > 0 && ' and '}
                              <strong className="hrms-calc-incentive-highlight">
                                ₹{(r.customIncentive || 0).toLocaleString('en-IN')} from {r.name} (Incentive)
                              </strong>
                            </span>
                          ))}
                        </>
                      ) : (
                        <span>₹0 (Incentive)</span>
                      )}
                      {' '}with <strong>₹{baseSalaryTotal.toLocaleString('en-IN')}</strong> Base Salary and <strong>₹{totalDeductions.toLocaleString('en-IN')}</strong> LOP Deductions.
                    </div>
                    <div style={{ marginTop: '8px', fontSize: 12, color: '#047857', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span>ℹ️</span>
                      <span><em>Note: Base salaries show ₹0 because in AIMS database no fixed base salary is configured for staff. Monthly net payout is 100% driven by verified student admissions & performance (Incentive) credits.</em></span>
                    </div>
                  </div>

                  <div className="hrms-calc-metric-pills">
                    <div className="hrms-calc-pill">
                      <div className="hrms-calc-pill-label">Total Net Payout</div>
                      <div className="hrms-calc-pill-val" style={{ color: '#059669' }}>₹{netPayrollTotal.toLocaleString('en-IN')}</div>
                    </div>
                    <div className="hrms-calc-pill">
                      <div className="hrms-calc-pill-label">Total Performance (Incentive)</div>
                      <div className="hrms-calc-pill-val" style={{ color: '#16a34a' }}>₹{totalIncentives.toLocaleString('en-IN')}</div>
                    </div>
                    <div className="hrms-calc-pill">
                      <div className="hrms-calc-pill-label">Total Base Salary</div>
                      <div className="hrms-calc-pill-val" style={{ color: '#64748b' }}>₹{baseSalaryTotal.toLocaleString('en-IN')}</div>
                    </div>
                    <div className="hrms-calc-pill">
                      <div className="hrms-calc-pill-label">Total Deductions (LOP)</div>
                      <div className="hrms-calc-pill-val" style={{ color: '#dc2626' }}>₹{totalDeductions.toLocaleString('en-IN')}</div>
                    </div>
                  </div>

                  <div className="hrms-table-container">
                    <table className="hrms-table">
                      <thead>
                        <tr>
                          <th>Staff Member</th>
                          <th>Department</th>
                          <th>Base Salary</th>
                          <th>Performance (Incentive)</th>
                          <th>Working Days</th>
                          <th>Deductions</th>
                          <th>Net Payable</th>
                          <th>Calculation Breakdown</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {payroll.map(r => {
                          const base = r.baseSalary || 0;
                          const inc = r.customIncentive || 0;
                          const ded = totalDeductionsOf(r);
                          const net = calculateNetPay(r);
                          return (
                            <tr key={r.id || r.employeeId}>
                              <td>
                                <strong>{r.name}</strong>
                                <br />
                                <code style={{ fontSize: 11 }}>{r.employeeId}</code>
                              </td>
                              <td>{r.department}</td>
                              <td>
                                {base > 0 ? `₹${base.toLocaleString('en-IN')}` : (
                                  <span className="hrms-badge badge-draft" title="No fixed salary in AIMS">₹0 (Not in AIMS)</span>
                                )}
                              </td>
                              <td>
                                <span className="hrms-calc-incentive-highlight">
                                  ₹{inc.toLocaleString('en-IN')} (Incentive)
                                </span>
                                {r.cycleIncentiveCount ? (
                                  <div style={{ fontSize: 10, color: '#15803d', marginTop: 2 }}>
                                    {r.cycleIncentiveCount} student admissions
                                  </div>
                                ) : null}
                              </td>
                              <td>{r.daysPresent ?? 26} / {r.workingDays ?? 26} Days</td>
                              <td>
                                {ded > 0 ? (
                                  <span style={{ color: '#dc2626', fontWeight: 600 }}>−₹{ded.toLocaleString('en-IN')}</span>
                                ) : (
                                  '₹0'
                                )}
                              </td>
                              <td>
                                <strong style={{ color: '#0f172a', fontSize: 14 }}>
                                  ₹{net.toLocaleString('en-IN')}
                                </strong>
                              </td>
                              <td>
                                <span style={{ fontSize: 12, color: '#334155', fontFamily: 'monospace' }}>
                                  ₹{base} Base + ₹{inc.toLocaleString('en-IN')} (Incentive) − ₹{ded} = ₹{net.toLocaleString('en-IN')}
                                </span>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="hrms-btn-sm"
                                  style={{ padding: '3px 8px', fontSize: 11 }}
                                  onClick={() => setSelectedPayslip(r)}
                                >
                                  Payslip 📄
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr style={{ fontWeight: 800, background: '#f8fafc', borderTop: '2px solid #cbd5e1' }}>
                          <td colSpan={2}>Cycle Grand Total</td>
                          <td>₹{baseSalaryTotal.toLocaleString('en-IN')}</td>
                          <td>
                            <span className="hrms-calc-incentive-highlight">
                              ₹{totalIncentives.toLocaleString('en-IN')} (Incentive)
                            </span>
                          </td>
                          <td>—</td>
                          <td>₹{totalDeductions.toLocaleString('en-IN')}</td>
                          <td style={{ color: '#059669', fontSize: 15 }}>
                            ₹{netPayrollTotal.toLocaleString('en-IN')}
                          </td>
                          <td colSpan={2} style={{ fontSize: 12, color: '#059669' }}>
                            ₹{baseSalaryTotal} Base + ₹{totalIncentives.toLocaleString('en-IN')} (Incentive) − ₹{totalDeductions} = ₹{netPayrollTotal.toLocaleString('en-IN')} Net Payout
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  <div style={{ marginTop: 16, display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="hrms-btn-sm btn-primary"
                      onClick={() => { setActiveTab('payroll'); setExpandedKpi(null); }}
                    >
                      Open Full Payroll Register (Payroll Tab) →
                    </button>
                  </div>
                </div>
              );
            })()}

            {expandedKpi === 'applicants' && (
              <div className="hrms-kpi-expanded-drawer">
                <div className="hrms-drawer-head">
                  <div>
                    <div className="hrms-drawer-title">
                      <HrmsIcon name="briefcase" size={18} />
                      Google Form Applicant Pipeline ({candidates.length} Active Applicants)
                    </div>
                    <div className="hrms-drawer-subtitle">
                      Recruitment candidates submitted via Careers Google Form & referrals
                    </div>
                  </div>
                  <button type="button" className="hrms-drawer-close" onClick={() => setExpandedKpi(null)}>✕ Close</button>
                </div>

                {candidates.length === 0 ? (
                  <div style={{ padding: '32px 24px', textAlign: 'center', background: '#f8fafc', borderRadius: '8px', border: '1px dashed #cbd5e1' }}>
                    <div style={{ fontSize: '28px', marginBottom: '8px' }}>📋</div>
                    <div style={{ fontSize: '15px', fontWeight: 700, color: '#1e293b' }}>0 Active Applicants in Pipeline</div>
                    <p style={{ fontSize: '13px', color: '#64748b', maxWidth: '520px', margin: '6px auto 16px' }}>
                      No candidate applications are currently pending evaluation. When prospective teaching faculty and counselors submit the Ambrits Careers Google Form, their resumes, qualifications, and applied positions will automatically sync here.
                    </p>
                    <button
                      type="button"
                      className="hrms-btn-sm btn-primary"
                      onClick={() => { setActiveTab('recruitment'); setExpandedKpi(null); }}
                    >
                      Open Recruitment ATS Board →
                    </button>
                  </div>
                ) : (
                  <div className="hrms-table-container">
                    <table className="hrms-table">
                      <thead>
                        <tr>
                          <th>Candidate Name</th>
                          <th>Position Applied</th>
                          <th>Source</th>
                          <th>Experience</th>
                          <th>Expected Salary</th>
                          <th>Pipeline Stage</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {candidates.map(c => (
                          <tr key={c.id}>
                            <td><strong>{c.name}</strong><br /><small>{c.email}</small></td>
                            <td>{c.position}</td>
                            <td>{c.source}</td>
                            <td>{c.experienceYears} Years</td>
                            <td>₹{(c.expectedSalary || 0).toLocaleString('en-IN')}</td>
                            <td><span className="hrms-badge badge-draft">{c.status}</span></td>
                            <td>
                              <button type="button" className="hrms-btn-sm" onClick={() => { setActiveTab('recruitment'); setExpandedKpi(null); }}>
                                Evaluate →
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

            {expandedKpi === 'notice' && (
              <div className="hrms-kpi-expanded-drawer">
                <div className="hrms-drawer-head">
                  <div>
                    <div className="hrms-drawer-title">
                      <HrmsIcon name="calendar" size={18} />
                      Staff on 60-Day Notice Period ({employees.filter(e => e.status === 'Notice Period').length} on Notice)
                    </div>
                    <div className="hrms-drawer-subtitle">
                      Institute exit management & 60-day academic batch handover tracking
                    </div>
                  </div>
                  <button type="button" className="hrms-drawer-close" onClick={() => setExpandedKpi(null)}>✕ Close</button>
                </div>

                {employees.filter(e => e.status === 'Notice Period').length === 0 ? (
                  <div style={{ padding: '28px 24px', background: '#f0fdf4', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                      <div style={{ fontSize: '24px' }}>🛡️</div>
                      <div>
                        <div style={{ fontSize: '15px', fontWeight: 700, color: '#15803d' }}>
                          ✓ 100% Staff Retention — Zero Staff Currently on Notice
                        </div>
                        <p style={{ fontSize: '13px', color: '#166534', margin: '4px 0 10px' }}>
                          All 5 active faculty trainers and admissions counselors are in active service. No employee has submitted resignation or is serving a notice period.
                        </p>
                        <div style={{ fontSize: '12px', color: '#14532d', background: '#dcfce7', padding: '8px 12px', borderRadius: '6px', border: '1px solid #86efac' }}>
                          <strong>Ambrits 60-Day Notice Policy:</strong> Academic trainers and student counselors are contractually required to serve a 60-day notice period upon resignation to ensure ongoing IELTS/PTE cohorts complete exams without disruption.
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="hrms-table-container">
                    <table className="hrms-table">
                      <thead>
                        <tr>
                          <th>Employee Name</th>
                          <th>Emp ID</th>
                          <th>Department</th>
                          <th>Resignation Date</th>
                          <th>Expected Last Working Day</th>
                          <th>Notice Days Remaining</th>
                          <th>Handover Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {employees.filter(e => e.status === 'Notice Period').map(emp => (
                          <tr key={emp.id || emp.employeeId}>
                            <td><strong>{emp.name}</strong></td>
                            <td><code>{emp.employeeId || emp.id}</code></td>
                            <td>{emp.department}</td>
                            <td>{emp.resignationDate ? new Date(emp.resignationDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</td>
                            <td>{emp.expectedExitDate ? new Date(emp.expectedExitDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</td>
                            <td>
                              <span className="hrms-badge badge-orange" style={{ fontWeight: 700 }}>
                                {emp.expectedExitDate ? Math.max(0, Math.ceil((new Date(emp.expectedExitDate) - new Date()) / (1000 * 60 * 60 * 24))) : 60} Days Left
                              </span>
                            </td>
                            <td>{emp.handoverStatus || 'Handover in Progress'}</td>
                            <td>
                              <button type="button" className="hrms-btn-sm" onClick={() => { setActiveTab('offboarding'); setExpandedKpi(null); }}>
                                Exit Vault →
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
          </div>
        )}

        {/* ── Module 4: Attendance & Time ── */}
        {activeTab === 'attendance' && (
          <div className="hrms-tab-content">
            <AttendanceManagement
              register={attendanceRegister}
              setRegister={setAttendanceRegister}
              registerDate={registerDate}
              employees={employees}
            />
          </div>
        )}

        {/* ── Module 5: Shift & Work Schedule ── */}
        {activeTab === 'shifts' && (
          <div className="hrms-tab-content">
            <ShiftManagement employees={employees} />
          </div>
        )}

        {/* ── Module 6: Leave Management ── */}
        {activeTab === 'leave' && (
          <div className="hrms-tab-content">
            <LeaveManagement employees={employees} />
          </div>
        )}

        {/* ── HR Dashboard — workforce overview ── */}
        {activeTab === 'hrdashboard' && (
          <div className="hrms-tab-content">
            <HRDashboard
              employees={employees}
              attendance={attendance}
              approvals={approvals}
              positions={openPositions}
              payroll={payroll}
              onNavigate={(tab) => { setActiveTab(tab); closeNav(); }}
            />
          </div>
        )}

        {/* ── Central employee database & lifecycle ── */}
        {activeTab === 'employees' && (
          <div className="hrms-tab-content">
            <div className="hrms-lifecycle-page-card">
              <div className="hrms-lifecycle-page-head">
                <div>
                  <h4 className="hrms-lifecycle-page-title">
                    <HrmsIcon name="lifecycle" size={15} /> Employee Lifecycle
                  </h4>
                  <p className="hrms-lifecycle-page-sub">
                    Standard employee progression stages{' '}
                    <strong>Probation → Confirmed → Active → Notice Period → Resigned → Relieved</strong>.
                    {featuredEmployee &&
                      ` Tracking ${featuredEmployee.name} (${featuredEmployee.status}). Click a stage to move them.`}
                  </p>
                </div>
              </div>
              {featuredEmployee && (
                <LifecycleTracker
                  employee={featuredEmployee}
                  onStageChange={handleLifecycleChange}
                />
              )}
            </div>
            <EmployeeDatabase employees={employees} setEmployees={setEmployees} />
          </div>
        )}

        {/* ── Module 8: Employee Self-Service ── */}
        {activeTab === 'ess' && (
          <div className="hrms-tab-content">
            <EmployeeSelfService
              employees={employees}
              onUpdateProfile={(id, patch) => {
                setEmployees(prev => prev.map(e => (e.id === id || e.employeeId === id) ? { ...e, ...patch } : e));
              }}
            />
          </div>
        )}

        {/* ── Module 9: Manager / Team Management ── */}
        {activeTab === 'team' && (
          <div className="hrms-tab-content">
            <TeamManagement
              employees={employees}
              attendanceRegister={attendanceRegister}
              attendanceToday={attendance}
            />
          </div>
        )}

        {/* ── Organization Management ── */}
        {activeTab === 'organization' && (
          <div className="hrms-tab-content">
            <OrganizationManagement employees={employees} />
          </div>
        )}

        {/* ── Module 7: Payroll Management ── */}
        {activeTab === 'payroll' && (
          <div className="hrms-tab-content">
            <div className="hrms-banner-info">
              <HrmsIcon name="lightbulb" size={18} className="hrms-banner-ic" /> <strong>Balanced Payroll Mode ({PAYROLL_CYCLE}):</strong> Gross (Basic + HRA + Allowances + Bonus + Incentive + OT) − Deductions (LOP + Tax + PF + Loan + Advance + Other) = <strong>Net Salary</strong>. Type into the boxes to adjust LOP, bonuses or deductions before approval.
            </div>

            {/* Payroll workflow: Dashboard | Attendance → Calculation → Review → Approval
                → Payslip → Payment. Review / Approval / Payment open dedicated stage
                screens (checklists, sign-off queues, bank-transfer history). */}
            <div className="hrms-payroll-flow">
              {payrollFlow.map((step, i) => (
                <button
                  key={step.key}
                  type="button"
                  className={`hrms-flow-step ${step.done ? 'done' : i === firstPendingFlow ? 'current' : ''} ${payrollStage === step.key ? 'active' : ''}`}
                  onClick={() => setPayrollStage(step.key)}
                  title={step.blurb}
                >
                  {step.icon && <HrmsIcon name={step.icon} size={14} />}
                  <span className="hrms-flow-label">{step.label}</span>
                  {step.sub && <small>{step.sub}</small>}
                </button>
              ))}
            </div>
            {activeFlowStep && payrollStage !== 'dashboard' && (
              <div className="hrms-flow-banner">
                <HrmsIcon name="lightbulb" size={14} />
                <span><strong>{activeFlowStep.label}:</strong> {activeFlowStep.blurb}</span>
              </div>
            )}

            {/* ── Stage screens for Review / Approval / Payment ── */}
            {payrollStage === 'review' && (
              <PayrollReviewView
                rows={payroll}
                netOf={calculateNetPay}
                grossOf={grossEarningsOf}
                dedOf={totalDeductionsOf}
                selection={reviewSelection}
                onToggle={(id) => setReviewSelection((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))}
                onToggleAll={(ids) => setReviewSelection(ids)}
                onSend={sendForApproval}
              />
            )}
            {payrollStage === 'approval' && (
              <PayrollApprovalView
                rows={payroll}
                netOf={calculateNetPay}
                grossOf={grossEarningsOf}
                onApprove={approvePayroll}
                onApproveAll={approveAllPayroll}
              />
            )}
            {payrollStage === 'payment' && (
              <PayrollPaymentView
                rows={payroll}
                netOf={calculateNetPay}
                employees={employees}
                onMarkPaid={markPayrollPaid}
              />
            )}

            {/* Basic calculation strip: Gross Salary − Deductions = Net Salary */}
            <div className="hrms-payroll-formula">
              <div className="hrms-formula-box box-gross">
                <span>Gross Salary</span>
                <strong>₹{totalGross.toLocaleString('en-IN')}</strong>
              </div>
              <span className="hrms-formula-op">−</span>
              <div className="hrms-formula-box box-ded">
                <span>Deductions</span>
                <strong>₹{totalDeductions.toLocaleString('en-IN')}</strong>
              </div>
              <span className="hrms-formula-op">=</span>
              <div className="hrms-formula-box box-net">
                <span>Net Salary</span>
                <strong>₹{totalNet.toLocaleString('en-IN')}</strong>
              </div>
            </div>

            {/* ── Dashboard stage: the full payroll sheet ── */}
            {payrollStage !== 'review' && payrollStage !== 'approval' && payrollStage !== 'payment' && (
            <div className="hrms-table-container">
              <table className="hrms-table hrms-payroll-table">
                <thead>
                  <tr>
                    <th>Emp ID</th>
                    <th>Employee Name</th>
                    <th>Dept</th>
                    <th>Basic Salary</th>
                    <th>HRA</th>
                    <th>Allowances</th>
                    <th>Bonuses</th>
                    <th>Incentives</th>
                    <th>Overtime</th>
                    <th>Present / Days</th>
                    <th>Gross (₹)</th>
                    <th>LOP Ded.</th>
                    <th>Loans (EMI)</th>
                    <th>Salary Advance</th>
                    <th>Tax (TDS)</th>
                    <th>Statutory (PF)</th>
                    <th>Other Ded.</th>
                    <th>Total Ded. (₹)</th>
                    <th>Net Salary (₹)</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {visiblePayroll.map(row => {
                    const c = componentsOf(row.employeeId);
                    const overtimePay = (c.overtimeHours || 0) * (c.overtimeRate || 0);
                    const gross = grossEarningsOf(row);
                    const totalDed = totalDeductionsOf(row);
                    const net = calculateNetPay(row);
                    return (
                      <tr key={row.id}>
                        <td>
                          <code>{row.employeeId}</code>
                          {row.notInAims && !row.baseSalary && (
                            <span style={{ display: 'block', fontSize: 10, color: '#DC2626', fontWeight: 800 }}>
                              ⚠️ Not in AIMS
                            </span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <strong>{row.name}</strong>
                            {row.notInAims && !row.baseSalary ? (
                              <span style={{ fontSize: 10, background: '#FEE2E2', color: '#DC2626', padding: '1px 5px', borderRadius: 4, fontWeight: 700 }}>
                                Missing AIMS Salary
                              </span>
                            ) : (row.baseSalary > 0 && (row.isCustomSalary || !row.aimsWarning)) ? (
                              <span style={{ fontSize: 10, background: '#EFF6FF', color: '#1D4ED8', padding: '1px 5px', borderRadius: 4, fontWeight: 600 }}>
                                Dynamic Salary
                              </span>
                            ) : null}
                          </div>
                          {/* Dynamic 30-Day Custom Salary Cycle Window */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 4, flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 10, color: '#475569', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                              📅 {row.cycleWindowLabel || (row.cycleStartDate && row.cycleEndDate ? `${row.cycleStartDate.slice(5)} – ${row.cycleEndDate.slice(5)}` : '30-Day Cycle')}
                            </span>
                            <span style={{ fontSize: 9, color: '#0369A1', background: '#E0F2FE', padding: '1px 5px', borderRadius: 3, fontWeight: 800 }}>
                              Day {row.salaryDay || 10}
                            </span>
                            <select
                              value={row.salaryDay || 10}
                              onChange={(e) => handleSalaryDayChange(row.empDocId || row.employeeId || row.id, e.target.value)}
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                color: '#0369A1',
                                background: '#F0F9FF',
                                border: '1px solid #BAE6FD',
                                borderRadius: 4,
                                padding: '1px 3px',
                                cursor: 'pointer',
                              }}
                              title="Dynamic 30-day salary anchor day. Select day to adjust."
                            >
                              {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                                <option key={d} value={d}>Anchor: {d}th</option>
                              ))}
                            </select>
                          </div>
                        </td>
                        <td><span className="hrms-dept-pill">{row.department}</span></td>
                        {/* Earnings */}
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 105 }}>
                            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                              <span style={{ position: 'absolute', left: 7, fontSize: 11, color: '#64748B', fontWeight: 700 }}>₹</span>
                              <input
                                type="number"
                                className="hrms-cell-input salary-input"
                                style={{
                                  paddingLeft: 19,
                                  width: '100%',
                                  fontWeight: 700,
                                  borderColor: row.baseSalary > 0 ? '#CBD5E1' : '#FCA5A5',
                                  backgroundColor: row.baseSalary > 0 ? '#FFFFFF' : '#FFF1F2',
                                }}
                                placeholder="0"
                                value={row.baseSalary || ''}
                                onChange={(e) => handlePayrollChange(row.id, 'baseSalary', e.target.value)}
                                title="Dynamic Salary — Enter client-configured base salary"
                              />
                            </div>
                            {row.notInAims && !row.baseSalary && (
                              <span style={{ fontSize: 9, color: '#DC2626', fontWeight: 700, lineHeight: 1 }}>
                                ⚠️ Type to set
                              </span>
                            )}
                          </div>
                        </td>
                        <td>₹{(c.hra || 0).toLocaleString('en-IN')}</td>
                        <td>₹{(c.allowances || 0).toLocaleString('en-IN')}</td>
                        {/* Editable Bonuses */}
                        <td>
                          <input
                            type="number"
                            className="hrms-cell-input bonus-input"
                            value={row.customBonus}
                            onChange={(e) => handlePayrollChange(row.id, 'customBonus', e.target.value)}
                          />
                        </td>
                        {/* Editable Incentives */}
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <input
                              type="number"
                              className="hrms-cell-input bonus-input"
                              value={row.customIncentive}
                              onChange={(e) => handlePayrollChange(row.id, 'customIncentive', e.target.value)}
                            />
                            {(row.incentiveCount > 0 || (row.allAimsIncentivesList && row.allAimsIncentivesList.length > 0)) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedIncentiveStaff(row);
                                  setIncentiveTab(row.cycleIncentiveCount > 0 ? 'cycle' : 'all');
                                }}
                                style={{
                                  background: '#E0F2FE',
                                  border: '1px solid #BAE6FD',
                                  color: '#0369A1',
                                  fontSize: 10,
                                  fontWeight: 700,
                                  borderRadius: 4,
                                  padding: '2px 6px',
                                  cursor: 'pointer',
                                  textAlign: 'left',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                }}
                                title="Click to view itemized students & dates from AIMS"
                              >
                                🎁 {row.cycleIncentiveCount || row.incentiveCount || 0} in AIMS (₹{(row.customIncentive || 0).toLocaleString('en-IN')}) 🔍
                              </button>
                            )}
                          </div>
                        </td>
                        <td>
                          ₹{overtimePay.toLocaleString('en-IN')}
                          {c.overtimeHours > 0 && <small className="hrms-ot-note">{c.overtimeHours}h × ₹{c.overtimeRate}</small>}
                        </td>
                        <td>{row.daysPresent} / {row.workingDays}</td>
                        <td><strong>₹{gross.toLocaleString('en-IN')}</strong></td>
                        {/* Deductions */}
                        {/* Editable LOP */}
                        <td>
                          <input
                            type="number"
                            className="hrms-cell-input deduction-input"
                            value={row.lopDeduction}
                            onChange={(e) => handlePayrollChange(row.id, 'lopDeduction', e.target.value)}
                          />
                        </td>
                        <td>₹{(c.loanEmi || 0).toLocaleString('en-IN')}</td>
                        <td>₹{(c.advanceRecovered || 0).toLocaleString('en-IN')}</td>
                        <td>₹{(c.tax || 0).toLocaleString('en-IN')}</td>
                        <td>₹{(c.pf || 0).toLocaleString('en-IN')}</td>
                        {/* Editable Other Deduction */}
                        <td>
                          <input
                            type="number"
                            className="hrms-cell-input deduction-input"
                            value={row.otherDeduction}
                            onChange={(e) => handlePayrollChange(row.id, 'otherDeduction', e.target.value)}
                          />
                        </td>
                        <td>₹{totalDed.toLocaleString('en-IN')}</td>

                        {/* Net Salary Computed Live: Gross − Deductions */}
                        <td><strong className="hrms-net-val">₹{net.toLocaleString('en-IN')}</strong></td>

                        <td>
                          <span className={`hrms-badge ${row.status === 'Paid' ? 'badge-paid' : row.status === 'Approved' ? 'badge-approved' : row.status === 'In Review' ? 'badge-review' : 'badge-draft'}`}>
                            {row.status}
                          </span>
                        </td>

                        <td>
                          <div className="hrms-btn-group">
                            <button
                              className="hrms-btn-sm btn-print"
                              onClick={() => setSelectedPayslip({
                                ...row,
                                netPay: net,
                              })}
                            >
                              <HrmsIcon name="fileText" size={14} /> Payslip
                            </button>
                            <button
                              className={`hrms-btn-sm ${row.status === 'Paid' ? 'btn-paid-done' : 'btn-pay'}`}
                              onClick={() => advancePayrollStatus(row.id)}
                              title={row.status === 'Paid' ? 'Click to reset status' : 'Click to settle salary & push to AIMS expenses'}
                              style={row.status === 'Paid' ? { background: '#10B981', color: '#FFFFFF', borderColor: '#059669', fontWeight: 700 } : {}}
                            >
                              {row.status === 'Paid' ? 'Paid ✓' : row.status === 'Draft' ? 'Review' : row.status === 'In Review' ? 'Approve' : 'Mark Paid'}
                            </button>
                          </div>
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

        {/* ── Module 10: Recruitment / ATS ── */}
        {activeTab === 'recruitment' && (
          <div className="hrms-tab-content">
            <RecruitmentModule candidates={candidates} onStageChange={handleCandidateStageChange} />
          </div>
        )}

        {/* ── Module 11: Onboarding ── */}
        {activeTab === 'onboarding' && (
          <div className="hrms-tab-content">
            <OnboardingTracker />
          </div>
        )}

        {/* ── Module 15: Exit / Offboarding ── */}
        {activeTab === 'offboarding' && (
          <div className="hrms-tab-content">
            <OffboardingPipeline />
          </div>
        )}

        {/* ── Module 12: Employee Documents ── */}
        {activeTab === 'documents' && (
          <div className="hrms-tab-content">
            <EmployeeDocuments employees={employees} />
          </div>
        )}

        {/* ── Module 13: HR Letters ── */}
        {activeTab === 'letters' && (
          <div className="hrms-tab-content">
            <HRLetters employees={employees} candidates={candidates} />
          </div>
        )}

        {/* ── Module 14: HR Helpdesk ── */}
        {activeTab === 'helpdesk' && (
          <div className="hrms-tab-content">
            <HRHelpdesk />
          </div>
        )}

        {/* ── Institute Asset Register ── */}
        {activeTab === 'assets' && (
          <div className="hrms-tab-content">
            <div className="hrms-table-container">
              <table className="hrms-table">
                <thead>
                  <tr>
                    <th>Asset ID</th>
                    <th>Item Description</th>
                    <th>Category</th>
                    <th>Assigned Custodian</th>
                    <th>Value in INR (₹)</th>
                    <th>Condition</th>
                  </tr>
                </thead>
                <tbody>
                  {assets.length === 0 && (
                    <tr>
                      <td colSpan="6" className="hrms-kanban-empty" style={{ textAlign: 'center', padding: '20px' }}>
                        No institute assets registered.
                      </td>
                    </tr>
                  )}
                  {assets.map(ast => (
                    <tr key={ast.id}>
                      <td><code>{ast.id}</code></td>
                      <td><strong>{ast.name}</strong></td>
                      <td><span className="hrms-dept-pill">{ast.category}</span></td>
                      <td>{ast.assignedTo || 'Unassigned'}</td>
                      <td>₹{Number(ast.cost || 0).toLocaleString('en-IN')}</td>
                      <td>
                        <span className={`hrms-badge ${ast.condition?.includes('Lost') ? 'badge-danger' : 'badge-paid'}`}>
                          {ast.condition || 'Good'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Module 16: HR Reports ── */}
        {activeTab === 'reports' && (
          <div className="hrms-tab-content">
            <HRReports
              employees={employees}
              attendanceRegister={attendanceRegister}
              payroll={payroll}
              candidates={candidates}
            />
          </div>
        )}
      </main>

      {/* ── STUDENT INCENTIVES BREAKDOWN MODAL ── */}
      {selectedIncentiveStaff && (() => {
        const cycleList = selectedIncentiveStaff.aimsIncentivesList || [];
        const allList = selectedIncentiveStaff.allAimsIncentivesList && selectedIncentiveStaff.allAimsIncentivesList.length > 0
          ? selectedIncentiveStaff.allAimsIncentivesList
          : cycleList;
        const activeList = incentiveTab === 'cycle' && cycleList.length > 0 ? cycleList : allList;
        const activeTotal = activeList.reduce((sum, i) => sum + (i.amount || 0), 0);

        return (
          <div className="hrms-modal-overlay" onClick={() => setSelectedIncentiveStaff(null)}>
            <div className="hrms-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '750px', maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <div className="hrms-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E2E8F0', padding: '16px 20px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Student Incentives Breakdown (Live AIMS)</h3>
                  <p style={{ margin: '4px 0 0', fontSize: 12, color: '#64748B' }}>
                    {selectedIncentiveStaff.name} ({selectedIncentiveStaff.department}) • Cycle: {selectedIncentiveStaff.cycleStartDate || 'Month Start'} to {selectedIncentiveStaff.cycleEndDate || 'Month End'}
                  </p>
                </div>
                <button className="hrms-close-btn" onClick={() => setSelectedIncentiveStaff(null)}>✕</button>
              </div>

              {/* Filter Tabs */}
              <div style={{ display: 'flex', gap: 8, padding: '12px 20px 0', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC' }}>
                <button
                  type="button"
                  onClick={() => setIncentiveTab('cycle')}
                  style={{
                    padding: '8px 16px',
                    border: 'none',
                    borderBottom: incentiveTab === 'cycle' ? '2px solid #2563EB' : '2px solid transparent',
                    background: 'transparent',
                    fontWeight: 700,
                    fontSize: 13,
                    color: incentiveTab === 'cycle' ? '#2563EB' : '#64748B',
                    cursor: 'pointer',
                  }}
                >
                  📅 This Cycle Window ({cycleList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setIncentiveTab('all')}
                  style={{
                    padding: '8px 16px',
                    border: 'none',
                    borderBottom: incentiveTab === 'all' ? '2px solid #2563EB' : '2px solid transparent',
                    background: 'transparent',
                    fontWeight: 700,
                    fontSize: 13,
                    color: incentiveTab === 'all' ? '#2563EB' : '#64748B',
                    cursor: 'pointer',
                  }}
                >
                  🎓 All Enrollments ({allList.length})
                </button>
              </div>

              <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', background: '#F1F5F9', padding: '12px 16px', borderRadius: 8, marginBottom: 16 }}>
                  <div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                      {incentiveTab === 'cycle' ? 'Cycle Students' : 'Total Students'}
                    </span>
                    <div style={{ fontSize: 20, fontWeight: 800, color: '#0F172A' }}>{activeList.length}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                      {incentiveTab === 'cycle' ? 'Cycle Incentives' : 'Total Earned Incentives'}
                    </span>
                    <div style={{ fontSize: 20, fontWeight: 800, color: '#059669' }}>₹{activeTotal.toLocaleString('en-IN')}</div>
                  </div>
                </div>

                <table className="hrms-table" style={{ width: '100%', fontSize: 12 }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left' }}>Student Name</th>
                      <th style={{ textAlign: 'left' }}>Course & Track</th>
                      <th style={{ textAlign: 'center' }}>Date Enrolled</th>
                      <th style={{ textAlign: 'right' }}>Incentive</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeList.length > 0 ? (
                      activeList.map((st, idx) => (
                        <tr key={st.id || idx}>
                          <td>
                            <strong>{st.studentName || 'Student'}</strong>
                          </td>
                          <td>
                            <span style={{
                              padding: '2px 6px',
                              borderRadius: 4,
                              fontSize: 10,
                              fontWeight: 700,
                              background: st.track?.includes('Fast') ? '#FEF3C7' : '#EFF6FF',
                              color: st.track?.includes('Fast') ? '#B45309' : '#1D4ED8',
                            }}>
                              {st.course} • {st.track}
                            </span>
                          </td>
                          <td style={{ textAlign: 'center', color: '#64748B' }}>
                            {st.date || '—'}
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: 700, color: '#059669' }}>
                            +₹{st.amount || (st.track?.includes('Fast') ? 500 : 200)}
                            {st.reviewBonus > 0 && <small style={{ display: 'block', fontSize: 9, color: '#D97706' }}>+₹25 Review</small>}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} style={{ textAlign: 'center', color: '#94A3B8', padding: '24px 0' }}>
                          No student enrollments found for this view.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div style={{ padding: '12px 20px', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F8FAFC' }}>
                <button
                  type="button"
                  className="hrms-btn-sm"
                  style={{ background: '#059669', color: '#FFFFFF', fontWeight: 700, border: 'none', padding: '6px 14px', borderRadius: 4, cursor: 'pointer' }}
                  onClick={() => {
                    handlePayrollChange(selectedIncentiveStaff.id, 'customIncentive', activeTotal);
                    setSelectedIncentiveStaff(null);
                  }}
                  title="Apply calculated total to employee payroll record"
                >
                  ✓ Apply ₹{activeTotal.toLocaleString('en-IN')} to Payroll
                </button>
                <button className="hrms-btn-sm" onClick={() => setSelectedIncentiveStaff(null)}>Close</button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── PRINTABLE PAYSLIP MODAL (Form XIX Compliant) ── */}
      {selectedPayslip && (
        <PayslipPrint
          payslipData={selectedPayslip}
          onClose={() => setSelectedPayslip(null)}
        />
      )}
    </div>
  );
}
