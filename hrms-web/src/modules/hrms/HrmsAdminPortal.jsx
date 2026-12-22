import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  initialOfficeSettings,
  initialPayrollComponents,
  initialAssets,
  PAYROLL_CYCLE,
} from './mockData';
// Section screens load when their section first opens (the Suspense round the sections below shows the wait).
const AttendanceManagement = lazy(() => import('./components/attendance/AttendanceManagement'));
const ShiftManagement = lazy(() => import('./components/schedule/ShiftManagement'));
const LeaveManagement = lazy(() => import('./components/leave/LeaveManagement'));
const HRDashboard = lazy(() => import('./components/dashboard/HRDashboard'));
const EmployeeDatabase = lazy(() => import('./components/employee/EmployeeDatabase'));
const OrganizationManagement = lazy(() => import('./components/organization/OrganizationManagement'));
const EmployeeSelfService = lazy(() => import('./components/ess/EmployeeSelfService'));
import TeamManagement from './components/team/TeamManagement';
const RecruitmentModule = lazy(() => import('./components/recruitment/RecruitmentModule'));
const OnboardingTracker = lazy(() => import('./components/lifecycle/OnboardingTracker'));
const OffboardingPipeline = lazy(() => import('./components/lifecycle/OffboardingPipeline'));
import { newHireFromCandidate } from './components/lifecycle/newHire';
import { sourceCounts } from './components/recruitment/candidateIntake';
import { HIRING_SECTIONS, hiringSection } from './components/recruitment/candidateCardUtils';
import { logAtsActivity, actionForStage } from './components/recruitment/atsActivity';
import { PayrollReviewView, PayrollApprovalView, PayrollPaymentView } from './components/payroll/PayrollStageViews';
import SalaryAppraisalSection from './components/payroll/SalaryAppraisalSection';
import AppraisalModal from './components/payroll/AppraisalModal';
import WageCalculatorModal from './components/payroll/WageCalculatorModal';
import { perDayWage } from './services/wageBasis';
const EmployeeDocuments = lazy(() => import('./components/documents/EmployeeDocuments'));
const HRLetters = lazy(() => import('./components/letters/HRLetters'));
const HRHelpdesk = lazy(() => import('./components/helpdesk/HRHelpdesk'));
const HRReports = lazy(() => import('./components/reports/HRReports'));
const ExpenseModule = lazy(() => import('./components/expenses/ExpenseModule'));
import PerformanceModule from './components/performance/PerformanceModule';
const HrmsSettings = lazy(() => import('./components/settings/HrmsSettings'));
const ClientErrorLog = lazy(() => import('./components/settings/ClientErrorLog'));
const AssetManagement = lazy(() => import('./components/assets/AssetManagement'));
import HrmsIcon from './components/common/HrmsIcon';
import { db } from './services/HrmsDataAdapter';
import { cycleDateKeys } from './services/HrmsFirestoreAdapter';
import { cycleForMonth, calendarMonthInput } from './services/incentiveCycles';
import { collection, getDocs as fsGetDocs, onSnapshot as fsOnSnapshot, doc as fsDoc, updateDoc as fsUpdateDoc } from 'firebase/firestore';
import { firestore, auth as fbAuth } from '../../config/firebase';
import { payrollBreakdown, cycleIncentives, paymentPatch, loanAfterPayment, AIMS_DOWN, ATTENDANCE_DOWN, payGateMessage, bankOf, bankLine, overdueSalaries, salaryBackfills } from './services/payrollRules';
import AttendanceService, { getTodayKey } from '../../services/AttendanceService';
import PayslipPrint from './components/payroll/PayslipPrint';
import { mailPayslip } from './components/payroll/PayslipArchive';
import { recipientEmail, maskEmail } from './services/hrMailClient';
import { monthKeyOf } from './components/payroll/payslipArchiveRows';
import { dmy } from './components/payroll/payslipArchiveRows';
import SalaryPaidHistory from './components/payroll/SalaryPaidHistory';
import SalaryPlanCard from './components/payroll/SalaryPlanCard';
import MarkPaidDialog, { PayrollPasswordDialog } from './components/payroll/MarkPaidDialog';
import { isExcludedAccount, isInactiveEmployee, computeAttendanceState, HR_INBOX } from './services/hrmsAccountUtils';
import NotificationBell from './components/common/NotificationBell';

const HR_BELL = [HR_INBOX]; // stable ref: the bell re-subscribes when this changes

// English ordinal suffix: 1st, 2nd, 3rd, 4th … but 11th, 12th, 13th.
const ordinal = (n) => { const r = n % 100; return /^(11|12|13)$/.test(r) ? 'th' : ['st', 'nd', 'rd'][r % 10 - 1] || 'th'; };
import { useEmployees } from './context/EmployeeContext';
import { useTodayKey } from './hooks/useTodayKey';
import { canOpen, canOpenAny, firstOpenable, seesStaff, SUMMARIES, loadsPayroll } from './config/accessControl';
const UserAccess = lazy(() => import('./components/settings/UserAccess'));
const AimsLoginLinks = lazy(() => import('./components/settings/AimsLoginLinks'));
import useTableLabels from './hooks/useTableLabels';
import useSharedPasswordForNewHires, { applySharedPassword } from './hooks/useSharedPasswordForNewHires';
import { toast } from '../../components/Toast';
import EmployeeProfile from './components/employee/EmployeeProfile';
import { syncHardwareAttendanceLoop, isEmployeeRegistered } from './services/HikvisionAutoProvisioningService';

// Before the machine check creates a joiner: is this person already in the database (any HR record, removed ones too, or any
// login)? The screen's list can still be loading, which is how Humaira was re-created as AMB-009..014.
const isKnownPerson = async (c) => {
  const [hr, logins] = await Promise.all([fsGetDocs(collection(firestore, 'hrms_employees')), fsGetDocs(collection(firestore, 'users'))]);
  const everyone = [...hr.docs, ...logins.docs].map((d) => ({ id: d.id, ...d.data() }));
  return isEmployeeRegistered(c.rawPunch || { employeeName: c.name, hikvisionId: c.hikvisionId }, everyone);
};
import './HrmsPortal.css';
import { salaryDayOf } from '../../services/salaryCycle';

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
      { key: 'organization', icon: 'building',   label: 'Organization' },
    ],
  },
  {
    label: 'Pay & Talent',
    items: [
      { key: 'payroll',      icon: 'banknote',   label: 'Payroll Management' },
      { key: 'expenses',     icon: 'creditCard', label: 'Expense Claims' },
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
      { key: 'settings',     icon: 'settings',   label: 'Policy Rules & Settings' },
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
  organization:'Organization Management — Structure & Reporting Hierarchy',
  payroll:     'Payroll Management (Gross − Deductions = Net)',
  expenses:    'Employee Expense Claims & Reimbursements Pipeline',
  recruitment: 'Recruitment / ATS — Full Hiring Pipeline',
  onboarding:  'Onboarding',
  offboarding: 'Employee Exit / Offboarding',
  documents:   'Employee Documents',
  letters:     'HR Letters & Document Generation',
  helpdesk:    'Employee Requests / HR Helpdesk',
  assets:      'Institute Asset Inventory & Accountability',
  reports:     'HR Reports',
  settings:    'Policy Rules & Settings — Statutory Rules & Live Overrides',
};

// Helper to merge local UI demo overrides (stored in sessionStorage)
// without performing any backend writes
const applyEmployeeOverrides = (list) => {
  if (!Array.isArray(list)) return list;
  const filtered = list.filter(e => !isExcludedAccount(e));
  try {
    const raw = sessionStorage.getItem('ambrits_hrms_ui_employee_overrides');
    if (!raw) return filtered;
    const overrides = JSON.parse(raw);
    return filtered.map((emp) => {
      const o = overrides[emp.id] || overrides[emp.employeeId];
      // A saved profile keeps a copy of the whole employee, old schedule included. Re-applied every refresh, it hid
      // any later schedule saved from Shift rules for the rest of the tab session, even after a reload.
      return o ? { ...emp, ...o, workSchedule: emp.workSchedule || o.workSchedule } : emp;
    });
  } catch {
    return filtered;
  }
};

// access = null for a super admin (everything); for a restricted login the Set of modules it may open (accessControl.js).

export default function HrmsPortal({ access = null, ownPortalLink = false }) {
  const can = (key) => canOpen(access, key);
  const canRead = (key, ...more) => canOpenAny(access, [key, ...more, ...SUMMARIES]);
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();
  const handleSignOut = () => { logout().catch(() => {}); };

  // ── URL-driven tab: derive activeTab from /hrms/{tab} ──
  const VALID_TABS = new Set([
    'dashboard', 'hrdashboard', 'attendance', 'shifts', 'leave',
    'employees', 'organization', 'payroll', 'expenses',
    'recruitment', 'onboarding', 'offboarding',
    'documents', 'letters', 'helpdesk', 'assets', 'reports', 'settings', 'ess',
  ]);
  const pathSegments = location.pathname.replace(/^\/hrms\/?/, '').split('/');
  const urlTab = pathSegments[0] || '';

  // Clean redirect for removed pages (team & performance)
  useEffect(() => {
    if (urlTab === 'team' || urlTab === 'performance') {
      navigate('/hrms/dashboard', { replace: true });
    }
  }, [urlTab, navigate]);

  const activeTab = VALID_TABS.has(urlTab) && can(urlTab) ? urlTab : (firstOpenable(access) || 'dashboard');
  // A restricted login typing a module it does not have lands on one it does (the rules refuse the data anyway).
  useEffect(() => {
    if (access && urlTab !== activeTab) navigate(`/hrms/${activeTab}`, { replace: true });
  }, [access, urlTab, activeTab, navigate]);
  const setActiveTab = (key) => navigate(`/hrms/${key}`, { replace: false });
  const hiringTab = hiringSection(pathSegments[1]);
  const openHiring = (key) => navigate(`/hrms/recruitment${HIRING_SECTIONS.find(([k]) => k === key)[2]}`);

  // Settings & Emergency Toggle State
  const [settings, setSettings] = useState(initialOfficeSettings);
  // EmployeeContext owns the live Firestore subscription; portal keeps a local
  // derived copy so mutations (add/edit/delete) can update the UI optimistically.
  const { employees: contextEmployees, loading: contextEmployeesLoading } = useEmployees();
  const [employees, setEmployees] = useState([]);
  // Everyone still on the team: what every roster and picker for NEW work uses. Leavers stay only where history needs them
  // (Employee Database, Payroll final settlement, Payslips, Letters, Documents, Offboarding).
  const activeStaff = useMemo(() => employees.filter((e) => !isInactiveEmployee(e)), [employees]);
  useEffect(() => {
    if (contextEmployees.length > 0) {
      const overridden = applyEmployeeOverrides(contextEmployees);
      setEmployees(overridden);
      if (!access) db.checkDueNotifications?.(overridden); // writes HR notifications: super admin only
    }
  }, [contextEmployees]);
  const [payroll, setPayroll] = useState([]);
  const salarySynced = useRef(new Set()); // each employee is repaired once per session
  // A salary shown on the payroll sheet but missing on the employee record (Employee Management shows ₹0): write it there.
  useEffect(() => {
    if (access) return;
    salaryBackfills(payroll, employees).forEach(({ employeeId, docId, base }) => {
      if (salarySynced.current.has(employeeId)) return;
      salarySynced.current.add(employeeId);
      db.updateEmployee(docId, { baseSalary: base })
        .then(() => setEmployees((prev) => prev.map((e) => (e.employeeId === employeeId ? { ...e, baseSalary: base, notInAims: false, aimsWarning: null } : e))))
        .catch((e) => console.warn('[HRMS] salary sync failed for', employeeId, e?.message));
    });
  }, [payroll, employees]); // eslint-disable-line react-hooks/exhaustive-deps
  const payrollWanted = useRef(false);
  const [candidates, setCandidates] = useState([]);
  const [candidatesState, setCandidatesState] = useState('loading'); // 'loading' | 'ready' | 'error': shown by the hiring screen only
  const [jobsState, setJobsState] = useState('loading');
  const [assets, setAssets] = useState([]);
  const [attendance, setAttendance] = useState(() => {
    try {
      const todayKey = getTodayKey ? getTodayKey() : new Date().toISOString().split('T')[0];
      const cached = AttendanceService.getCachedRecords ? AttendanceService.getCachedRecords(todayKey) : null;
      if (Array.isArray(cached) && cached.length > 0) return cached;
    } catch {}
    return [];
  });
  const [approvals, setApprovals] = useState([]);
  const [liveLeaves, setLiveLeaves] = useState([]);
  const [expensesList, setExpensesList] = useState([]);
  const [openPositions, setOpenPositions] = useState([]);
  const [expandedKpi, setExpandedKpi] = useState(null); // 'staff' | 'payroll' | 'applicants' | 'notice'
  const [selectedAppraisalRow, setSelectedAppraisalRow] = useState(null);
  const [wageRowId, setWageRowId] = useState(null); // payroll row whose per-day wage calculator is open
  const [salaryDrafts, setSalaryDrafts] = useState({});
  // payroll sheet columns: 'all' (default: the 23-column sheet with every editable box) or 'summary' (8 key columns, no sideways scroll); remembered per browser
  const [payCols, setPayCols] = useState(() => { try { return localStorage.getItem('hrms_pay_cols') === 'summary' ? 'summary' : 'all'; } catch { return 'all'; } });
  const changePayCols = (v) => { setPayCols(v); try { localStorage.setItem('hrms_pay_cols', v); } catch { /* private mode: the choice just is not remembered */ } };
  const [savedSalaryIds, setSavedSalaryIds] = useState({});
  // Attendance register lives at portal level so the header date-picker
  // can drive which day's punches the Attendance tab shows.
  const [attendanceRegister, setAttendanceRegister] = useState([]);

  const employeesReady = !contextEmployeesLoading;

  // ── URL-driven Attendance Register Date: syncs with ?date=YYYY-MM-DD ──
  const initialUrlDate = new URLSearchParams(location.search).get('date');
  const [registerDate, setRegisterDate] = useState(() => {
    if (initialUrlDate && /^\d{4}-\d{2}-\d{2}$/.test(initialUrlDate)) return initialUrlDate;
    return getTodayKey();
  });

  useEffect(() => {
    const d = new URLSearchParams(location.search).get('date');
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d) && d !== registerDate) {
      setRegisterDate(d);
    }
  }, [location.search]);

  const handleRegisterDateChange = (val) => {
    setRegisterDate(val);
    const sp = new URLSearchParams(location.search);
    if (val) {
      sp.set('date', val);
    } else {
      sp.delete('date');
    }
    const q = sp.toString();
    navigate(`${location.pathname}${q ? '?' + q : ''}`, { replace: false });
  };

  const [selectedProfileEmp, setSelectedProfileEmp] = useState(null);
  const [showEmergencyConfirmModal, setShowEmergencyConfirmModal] = useState(false);

  // ── HIKVISION BIOMETRIC HARDWARE AUTO-PROVISIONING LOOP ──
  useEffect(() => {
    if (access || !employees || employees.length === 0) return; // creates logins: super admin only
    const recordsToScan = [...(attendance || []), ...(attendanceRegister || [])];
    if (recordsToScan.length === 0) return;

    syncHardwareAttendanceLoop(
      recordsToScan,
      employees,
      (newEmp) => db.addEmployee(newEmp),
      (provisionedEmp) => {
        setEmployees(prev => {
          if (prev.some(e => e.id === provisionedEmp.id || e.employeeId === provisionedEmp.employeeId)) return prev;
          return applyEmployeeOverrides([provisionedEmp, ...prev]);
        });
        toast.success(
          '⚡ New Hardware Joiner Detected',
          `${provisionedEmp.name} scanned on Hikvision Biometric Device. Assigned ${provisionedEmp.employeeId}. Complete profile in Employee Database.`
        );
      },
      isKnownPerson,
    ).catch(err => console.warn('[HrmsAdminPortal] Hardware auto-provisioning warning:', err));
  }, [attendance, attendanceRegister, employees]);

  // ── STRICT READ-ONLY TAP: Real Biometric/Web Attendance, Leaves, Shifts & Employees ───
  useEffect(() => {
    if (!seesStaff(access)) return undefined;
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

  // Job postings — live, so a vacancy published here shows on the careers site
  // and in the ATS without a reload. Empty stays empty.
  useEffect(() => {
    if (!canRead('recruitment', 'onboarding')) return undefined;
    const unsub = db.subscribeJobPostings((jobs) => { setOpenPositions(jobs); setJobsState('ready'); }, () => setJobsState('error'));
    return () => { if (typeof unsub === 'function') unsub(); };
  }, []);

  // Today's key, rolling over at midnight. The subscription below used to be bound to the day the portal was opened.
  const todayKeyLive = useTodayKey(getTodayKey);
  useTableLabels();
  // New hires the biometric machine adds get the same shared password as everyone else (client's rule)
  useSharedPasswordForNewHires({
    enabled: !access,
    onApplied: (name) => toast.success('Password set', `${name} can log in with the standard employee password.`),
    onFailed: (name) => toast.error('Password not set', `Could not set the standard password for ${name}. Use the Set password button on the joiner banner.`),
  });

  // Live real-time subscription to today's biometric / web punches
  useEffect(() => {
    if (!seesStaff(access)) return undefined;
    let active = true;
    const todayKey = todayKeyLive;
    setAttendance((prev) => (prev.length && prev.some((r) => r.date && r.date !== todayKey) ? [] : prev)); // new day: drop yesterday's rows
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
  }, [todayKeyLive]);

  useEffect(() => {
    let active = true;

    // Every employee's payroll cycle and incentive window is computed from
    // "today" vs their own salary day (calcPayrollCycleWindow), so it only
    // needs a re-fetch to reflect a new day — but the snapshot listener below
    // only fires on a Firestore write. Leave this tab open across a salary
    // day with nobody editing payroll and the cycle window silently goes
    // stale. An hourly re-fetch is cheap and re-derives it from real "now".
    const refreshPayroll = async () => {
      if (!active || !canRead('payroll') || !payrollWanted.current) return;
      try {
        const allRows = await db.getPayrollRecords();
        console.log('[HrmsAdminPortal] payroll refresh: got', allRows?.length || 0, 'rows');
        if (active) setPayroll(allRows || []);
      } catch (e) {
        console.warn('[HrmsAdminPortal] payroll fetch failed:', e);
      }
    };

    // Live payroll via onSnapshot — salary edits reflect immediately.
    // If hrms_payroll has no rows yet (nothing generated this cycle), fall back
    // to db.getPayrollRecords(), which dynamically synthesizes rows from the
    // real Employee Database + real attendance + AIMS salary data.
    const unsubPayroll = !canRead('payroll') ? null : fsOnSnapshot(
      collection(firestore, 'hrms_payroll'),
      async snap => {
        if (!active) return;
        try {
          await refreshPayroll();
        } catch (e) {
          if (active && !snap.empty) {
            setPayroll(snap.docs.map(d => ({ id: d.id, ...d.data() })));
          }
        }
      },
      e => console.warn('[HrmsAdminPortal] payroll snapshot:', e.message),
    );
    const payrollRefreshTimer = setInterval(refreshPayroll, 60 * 60 * 1000);
    // ponytail: no live AIMS change listener (the browser has no AIMS session). AIMS reads are cached 60s, so the next
    // payroll refresh or reload after that shows new students. Add a server push if HR needs them instantly.

    // Live candidates via onSnapshot — real-time ATS updates
    const unsubCandidates = !canRead('recruitment', 'onboarding') ? null : fsOnSnapshot(
      collection(firestore, 'hrms_candidates'),
      snap => { if (active) { setCandidates(snap.docs.map(d => ({ id: d.id, ...d.data() }))); setCandidatesState('ready'); } },
      e => { console.warn('[HrmsAdminPortal] candidates snapshot:', e.message); if (active) setCandidatesState('error'); },
    );

    // Live assets from hrms_assets (read-only) — falls back to mock if empty
    if (seesStaff(access)) db.getAssets().then((liveAssets) => {
      if (active && liveAssets && liveAssets.length > 0) {
        setAssets(liveAssets);
      }
    }).catch(e => console.warn('[HrmsAdminPortal] Live assets read:', e));

    // Live settings from hrms_settings
    if (seesStaff(access) && typeof db.getSettings === 'function') {
      db.getSettings().then((liveSettings) => {
        if (active && liveSettings && typeof liveSettings.allowManualWebPunch === 'boolean') {
          setSettings(prev => ({ ...prev, ...liveSettings }));
        }
      }).catch(e => console.warn('[HrmsAdminPortal] Live settings read:', e));
    }

    // Real-time live leaves subscription (Firestore leaveRequests listener)
    let unsubLeaves = null;
    if (!canRead('leave', 'payroll', 'attendance', 'shifts', 'employees')) { /* hidden module: no read */ } else if (typeof db.subscribeToLiveLeaves === 'function') {
      unsubLeaves = db.subscribeToLiveLeaves((leaves) => {
        if (!active) return;
        setLiveLeaves(leaves || []);
      });
    } else if (typeof db.getLiveLeaves === 'function') {
      db.getLiveLeaves().then((leaves) => {
        if (active) setLiveLeaves(leaves || []);
      }).catch(e => console.warn('[HrmsAdminPortal] Live leaves initial read:', e));
    }

    // Expense claims — live subscription, not a one-time read. The sidebar
    // badge is derived from this list, so a stale snapshot left the badge
    // showing a count the Expenses page itself no longer had (deleted or
    // approved elsewhere still showed as "1 pending" until a full reload).
    let unsubExpenses = null;
    if (!canRead('expenses')) { /* hidden module: no read */ } else if (typeof db.subscribeToExpenses === 'function') {
      unsubExpenses = db.subscribeToExpenses((expenses) => {
        if (active && Array.isArray(expenses)) setExpensesList(expenses);
      });
    } else if (typeof db.getExpenses === 'function') {
      db.getExpenses().then((expenses) => {
        if (active && Array.isArray(expenses)) setExpensesList(expenses);
      }).catch(e => console.warn('[HrmsAdminPortal] Live expenses read notice:', e));
    }

    return () => {
      active = false;
      clearInterval(payrollRefreshTimer);
      if (typeof unsubLeaves === 'function') unsubLeaves();
      if (typeof unsubExpenses === 'function') unsubExpenses();
      if (typeof unsubCandidates === 'function') unsubCandidates();
      if (typeof unsubPayroll === 'function') unsubPayroll();
    };
  }, []);

  // ── Reactive Approvals Pipeline: dynamically recalculates whenever liveLeaves or expensesList changes ──
  useEffect(() => {
    const liveApprovals = [];
    if (Array.isArray(liveLeaves)) {
      liveLeaves
        .filter(l => {
          const s = (l.status || '').toLowerCase();
          return s === 'pending' || s === 'pending_manager' || s === 'pending_admin' || s === 'pending_hr' || s === 'pending review';
        })
        .forEach(l => {
          liveApprovals.push({
            id: l.id,
            type: `Leave Request (${l.type || 'CL'})`,
            employee: l.name || 'Faculty',
            employeeId: l.employeeId,
            detail: `${l.days || l.totalDays || 1} day(s) (${dmy(l.fromDate)} → ${dmy(l.toDate)}) — ${l.reason || 'Leave application'}`,
            submittedAt: l.appliedAt || new Date().toISOString(),
            status: l.status,
            module: 'leave',
          });
        });
    }

    if (Array.isArray(expensesList)) {
      expensesList
        // Every Pending_* stage awaits someone's signoff (Manager, Finance,
        // Admin, HR). Listing only two of them under-counted the queue.
        .filter(e => String(e.status || '').startsWith('Pending'))
        .forEach(e => {
          liveApprovals.push({
            id: e.id,
            type: `Expense Claim (${e.category || 'Travel'})`,
            employee: e.employeeName || e.employeeId,
            employeeId: e.employeeId,
            detail: `₹${Number(e.amount || 0).toLocaleString('en-IN')} — ${e.description || 'Business Expense'}`,
            submittedAt: e.date || new Date().toISOString(),
            status: e.status,
            module: 'expense',
          });
        });
    }

    setApprovals(liveApprovals);
  }, [liveLeaves, expensesList]);

  // ponytail: payroll already fetched in [] effect above — removed duplicate [employees] re-fetch

  // Payroll rows read a whole cycle of everyone's attendance, so they load on the first screen that shows them, not on every page.
  // Attendance corrected elsewhere: opening Payroll re-reads, so the row follows at once.
  const refreshPayrollQuietly = () => db.getPayrollRecords().then((rows) => setPayroll(rows || [])).catch((e) => console.warn('[HrmsAdminPortal] payroll refresh:', e));
  useEffect(() => { if (activeTab === 'dashboard' && canRead('payroll')) db.getPayslips({}).then((r) => setPaidSlipIds(new Set((r || []).map((s) => s.id)))).catch(() => {}); }, [activeTab]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (loadsPayroll(access, activeTab, payrollWanted.current)) { payrollWanted.current = true; refreshPayrollQuietly(); } }, [activeTab]); // eslint-disable-line react-hooks/exhaustive-deps

  const [refreshingPayroll, setRefreshingPayroll] = useState(false);
  const refreshPayrollNow = async () => {
    setRefreshingPayroll(true);
    try {
      const allRows = await db.getPayrollRecords();
      setPayroll(allRows || []);
      toast.success('Payroll Refreshed', "Cycle windows and incentives re-checked against today's date.");
    } catch (e) {
      toast.error('Refresh Failed', e?.message || 'Could not refresh payroll');
    } finally {
      setRefreshingPayroll(false);
    }
  };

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
  const [loanRow, setLoanRow] = useState(null); // payroll row whose loan is being set
  const [paidSlipIds, setPaidSlipIds] = useState(() => new Set()); // dashboard reminder: months already paid (payslip saved)
  const [mailResult, setMailResult] = useState(null); // persistent popup after a payslip mail: { ok, name, to, error, retry }
  const [payDialog, setPayDialog] = useState(null); // { id } while Mark Paid asks for password + mode
  const [undoDialog, setUndoDialog] = useState(null); // { id } while Undo asks for the password
  const [selectedIncentiveStaff, setSelectedIncentiveStaff] = useState(null);
  const [incentiveMonth, setIncentiveMonth] = useState(''); // 'YYYY-MM' picked in Cycle History; '' = show every past cycle
  useEffect(() => { setIncentiveMonth(''); }, [selectedIncentiveStaff?.id, selectedIncentiveStaff?.employeeId]);
  const [incentiveTab, setIncentiveTab] = useState('cycle');

  // Asset registration modal state
  const [isAssetModalOpen, setIsAssetModalOpen] = useState(false);
  const [isSubmittingAsset, setIsSubmittingAsset] = useState(false);
  const [newAssetForm, setNewAssetForm] = useState({
    name: '',
    category: 'Hardware',
    assignedTo: '',
    cost: '',
    condition: 'Good (Working)',
  });

  const handleCreateAsset = async (e) => {
    e?.preventDefault?.();
    if (!newAssetForm.name.trim()) {
      toast.warning('Asset Name Required', 'Please enter a name for the asset');
      return;
    }
    const item = {
      name: newAssetForm.name.trim(),
      category: newAssetForm.category,
      assignedTo: newAssetForm.assignedTo || 'Unassigned',
      cost: Number(newAssetForm.cost) || 0,
      condition: newAssetForm.condition,
    };
    setIsSubmittingAsset(true);
    try {
      const created = await db.addAsset(item);
      setAssets(prev => [created, ...prev]);
      setIsAssetModalOpen(false);
      setNewAssetForm({ name: '', category: 'Hardware', assignedTo: '', cost: '', condition: 'Good (Working)' });
      toast.success('Asset Added', `${item.name} registered successfully`);
    } catch (err) {
      console.warn('[HrmsAdminPortal] create asset error:', err);
      toast.error('Failed to Add Asset', err?.message || 'Database error occurred');
    } finally {
      setIsSubmittingAsset(false);
    }
  };

  const handleUpdateAssetCustodian = async (assetId, newCustodian) => {
    const prevAssets = [...assets];
    // Optimistic update
    setAssets(prev => prev.map(a => a.id === assetId ? { ...a, assignedTo: newCustodian } : a));
    try {
      if (db.updateAsset) {
        await db.updateAsset(assetId, { assignedTo: newCustodian });
      }
      toast.success('Custodian Updated', `Assigned to ${newCustodian}`);
    } catch (err) {
      console.warn('[HrmsAdminPortal] update asset custodian error:', err);
      // Roll back
      setAssets(prevAssets);
      toast.error('Update Failed', err?.message || 'Could not update asset custodian');
    }
  };

  // Toggle Emergency Attendance Web Clock-in
  const handleToggleEmergencyPunch = async () => {
    const prevSettings = { ...settings };
    const nextSettings = {
      ...prevSettings,
      allowManualWebPunch: !prevSettings.allowManualWebPunch,
    };
    setSettings(nextSettings);
    if (typeof db.saveSettings === 'function') {
      try {
        await db.saveSettings(nextSettings);
        toast.success('Settings Saved', `Web punch ${nextSettings.allowManualWebPunch ? 'enabled' : 'disabled'}`);
      } catch (e) {
        console.warn('[HrmsAdminPortal] saveSettings error:', e);
        setSettings(prevSettings);
        toast.error('Settings Failed', e?.message || 'Could not update punch setting');
      }
    }
  };

  const handleRequestToggleEmergency = () => {
    setShowEmergencyConfirmModal(true);
  };

  const handleConfirmToggleEmergencyPunch = async () => {
    setShowEmergencyConfirmModal(false);
    await handleToggleEmergencyPunch();
  };

  // Move the featured employee through the lifecycle (page-level Employee Lifecycle card)
  const handleLifecycleChange = (id, updates) => {
    let prevEmployees = [];
    setEmployees((prev) => {
      prevEmployees = prev;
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

    if (typeof db.updateEmployee === 'function' && id) {
      db.updateEmployee(id, updates)
        .then(() => toast.success('Lifecycle Stage Updated', `Status updated to ${updates.status || 'new stage'}`))
        .catch((err) => {
          console.warn('[HrmsAdminPortal] Lifecycle update error:', err);
          if (prevEmployees.length > 0) setEmployees(prevEmployees);
          toast.error('Stage Update Failed', err?.message || 'Could not save stage to database.');
        });
    }
  };

  // ── MODULE 7 payroll engine ──
  // Structured components (HRA, allowances, OT, tax, PF, loan, advance)
  // layered onto the balanced sheet's editable values.
  const componentsOf = (employeeId) => initialPayrollComponents[employeeId] || {};

  // Every payroll write carries the cycle it belongs to, so the next cycle starts fresh (payrollRules.savedBelongsToCycle).
  const cycleStamp = (row) => (row?.cycleEndDate ? { cycleStartDate: row.cycleStartDate, cycleEndDate: row.cycleEndDate } : {});

  // One gross/deductions/net formula, shared with ESS (payrollRules.payrollBreakdown).
  const breakdownOf = (row) => payrollBreakdown(row || {}, componentsOf(row?.employeeId), salaryDrafts[row?.id]);
  const getAppraisalIncrement = (row) => breakdownOf(row).appraisal;
  const getRevisedBaseSalary = (row) => breakdownOf(row).revisedBase;
  const grossEarningsOf = (row) => breakdownOf(row).gross;

  // Per-day wage: the parts HR ticked for this employee, over the days HR picked (default: Settings LOP divisor).
  const wageAmountsOf = (row) => {
    const c = componentsOf(row.employeeId);
    const inc = getAppraisalIncrement(row);
    return {
      base: getRevisedBaseSalary(row) - inc,
      appraisal: inc,
      hra: row.customHra != null && row.customHra !== '' ? Number(row.customHra) : (c.hra || 0),
      allowances: row.customAllowances != null && row.customAllowances !== '' ? Number(row.customAllowances) : (c.allowances || 0),
    };
  };
  const wageFallbackDays = settings?.leavePolicy?.lopDivisor ?? 26;
  const wageOf = (row) => perDayWage({ parts: row.wageParts, amounts: wageAmountsOf(row), days: row.wageDays, fallbackDays: wageFallbackDays });

  const saveWageSetup = async (row, patch) => {
    const empTargetId = row.empDocId || row.employeeId || row.id;
    try {
      await db.updateEmployee(empTargetId, patch);
    } catch (err) {
      toast.error('Could not save', err?.message || 'The per-day wage setup was not saved');
      throw err;
    }
    setPayroll((prev) => prev.map((r) => (r.id === row.id ? { ...r, ...patch } : r)));
    setEmployees((prev) => prev.map((e) => ((e.id === empTargetId || e.employeeId === empTargetId) ? { ...e, ...patch } : e)));
    toast.success('Saved', `Per-day wage setup saved for ${row.name}.`);
  };

  const statutoryOf = (row) => breakdownOf(row).stat;
  const totalDeductionsOf = (row) => breakdownOf(row).deductions;

  // Calculate Net Pay dynamically in INR (₹): Gross − Deductions = Net.
  const calculateNetPay = (row) => breakdownOf(row).net;

  // Helper to construct fully hydrated canonical payslip payload
  const getPayslipPayload = (row) => {
    const c = componentsOf(row.employeeId);
    const stat = statutoryOf(row);
    const netPay = calculateNetPay(row);
    const revisedBase = getRevisedBaseSalary(row);
    const inc = getAppraisalIncrement(row);
    const hra = row.customHra != null && row.customHra !== '' ? Number(row.customHra) : (c.hra || 0);
    const allowances = row.customAllowances != null && row.customAllowances !== '' ? Number(row.customAllowances) : (c.allowances || 0);
    const { loanEmi, loanBalance, overtime: overtimePay, otHours } = breakdownOf(row);
    const advanceRecovered = row.customAdvance != null && row.customAdvance !== '' ? Number(row.customAdvance) : (c.advanceRecovered || 0);
    return {
      ...row,
      ...c,
      baseSalary: revisedBase,
      unappraisedBaseSalary: row.baseSalary,
      appraisalIncrement: inc,
      hra,
      allowances,
      loanEmi,
      loanBalance,
      overtimeHours: otHours,
      overtimePay,
      advanceRecovered,
      pf: stat.employeePf,
      esi: stat.employeeEsi,
      pt: stat.professionalTax,
      professionalTax: stat.professionalTax,
      tax: stat.tds,
      tds: stat.tds,
      employerPf: stat.employerPf,
      employerEsi: stat.employerEsi,
      netPay,
    };
  };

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
  // ── URL-driven payroll workflow stage: /hrms/payroll/:stage ──
  const PAYROLL_STAGES = new Set(['sheet', 'appraisals', 'review', 'approval', 'payslip', 'payment', 'history']);
  const pathStage = urlTab === 'payroll' && PAYROLL_STAGES.has(pathSegments[1]) ? pathSegments[1] : null;
  const [internalPayrollStage, setInternalPayrollStage] = useState('sheet');
  const payrollStage = pathStage || internalPayrollStage;
  const setPayrollStage = (stage) => {
    setInternalPayrollStage(stage);
    navigate(stage === 'sheet' ? `/hrms/payroll${location.search}` : `/hrms/payroll/${stage}${location.search}`, { replace: false });
  };
  const [reviewSelection, setReviewSelection] = useState([]);

  const payrollFlow = [
    { key: 'sheet', label: 'Payroll Sheet', icon: 'grid', done: true,
      sub: `${PAYROLL_CYCLE} • ${payroll.length} drafts`,
      blurb: 'Full editable payroll sheet for the cycle — every employee, every component, fed from the attendance register.' },
    { key: 'appraisals', label: 'Appraisals', icon: 'trendUp', done: payroll.some(r => Number(r.appraisalPercentage || 0) > 0),
      sub: `${payroll.filter(r => Number(r.appraisalPercentage || 0) > 0).length} active hikes`,
      blurb: 'Dynamic salary appraisals — grant percentage hikes, record effective dates, and dynamically revise base pay.' },
    { key: 'review', label: 'Review (optional)', icon: 'clipboard', done: draftCount === 0,
      sub: `${draftCount} draft row${draftCount === 1 ? '' : 's'}`,
      blurb: 'Draft rows awaiting HR review — verify components, then send for approval.' },
    { key: 'approval', label: 'Approval (optional)', icon: 'shieldCheck', done: approvedCount + paidCount === payroll.length,
      sub: `${inReviewCount} awaiting sign-off`,
      blurb: 'Reviewed payrolls waiting for the Principal\u2019s approval. Optional: a salary can be paid straight from Payment.' },
    { key: 'payment', label: 'Payment', icon: 'creditCard', done: paidCount === payroll.length,
      sub: `${paidCount}/${payroll.length} paid`,
      blurb: 'Approved salaries: "Mark as Paid" asks for the payroll password, then UPI with its screenshot, Cash, or Bank transfer with its reference number. The payslip is mailed after payment.' },
    { key: 'history', label: 'Payments & payslips', icon: 'fileText', done: true,
      sub: 'history, record, print',
      blurb: 'Every salary paid, by date: record a payment you forgot to enter, edit one, print or mail a payslip.' },
  ];
  const firstPendingFlow = payrollFlow.findIndex((s) => !s.done);
  const activeFlowStep = payrollFlow.find((s) => s.key === payrollStage) || null;

  // The dashboard sheet shows every row; stage screens filter within themselves.
  const visiblePayroll = payroll;

  // Update draft salary for inline editing in payroll table
  const handleSalaryDraftChange = (rowId, val) => {
    setSalaryDrafts((prev) => ({ ...prev, [rowId]: val }));
  };

  const handleCancelSalaryDraft = (rowId) => {
    setSalaryDrafts((prev) => {
      const next = { ...prev };
      delete next[rowId];
      return next;
    });
  };

  // Explicit Save option for salary editing — bidirectional sync with appraisal, gross, and firestore
  const handleCommitSalary = async (rowId) => {
    const row = payroll.find((r) => r.id === rowId);
    if (!row) return;

    const draft = salaryDrafts[rowId];
    const numVal = Math.max(0, parseFloat(draft !== undefined ? draft : row.baseSalary) || 0);
    const pct = Number(row.appraisalPercentage) || 0;
    const newIncrement = pct > 0 ? Math.round((numVal * pct) / 100) : 0;
    const revisedBase = numVal + newIncrement;
    const empTargetId = row.empDocId || row.employeeId || row.id;

    // 1. Update in-memory payroll
    setPayroll((prev) =>
      prev.map((r) =>
        r.id === rowId
          ? {
              ...r,
              baseSalary: numVal,
              previousBaseSalary: numVal,
              appraisalIncrement: newIncrement,
              revisedBaseSalary: revisedBase,
              notInAims: numVal === 0,
              aimsWarning: numVal === 0 ? '⚠️ Salary not set' : null,
              isCustomSalary: numVal > 0,
            }
          : r
      )
    );

    // 2. Update in-memory employees
    setEmployees((prev) =>
      prev.map((emp) =>
        emp.id === empTargetId || emp.employeeId === empTargetId || emp.id === row.id
          ? {
              ...emp,
              baseSalary: numVal,
              previousBaseSalary: numVal,
              appraisalIncrement: newIncrement,
              revisedBaseSalary: revisedBase,
              notInAims: numVal === 0,
              aimsWarning: numVal === 0 ? null : emp.aimsWarning,
              isCustomSalary: numVal > 0,
            }
          : emp
      )
    );

    // 3. Clear draft and show saved indicator
    setSalaryDrafts((prev) => {
      const next = { ...prev };
      delete next[rowId];
      return next;
    });
    setSavedSalaryIds((prev) => ({ ...prev, [rowId]: true }));
    setTimeout(() => {
      setSavedSalaryIds((prev) => {
        const next = { ...prev };
        delete next[rowId];
        return next;
      });
    }, 2500);

    // 4. Persist to Firestore/Adapter
    try {
      if (typeof db.updatePayrollRecord === 'function') {
        await db.updatePayrollRecord(row.id, {
          baseSalary: numVal,
          previousBaseSalary: numVal,
          appraisalIncrement: newIncrement,
          revisedBaseSalary: revisedBase,
          isCustomSalary: numVal > 0,
          ...cycleStamp(row),
        });
      }
      if (empTargetId && typeof db.updateEmployee === 'function') {
        await db.updateEmployee(empTargetId, {
          baseSalary: numVal,
          previousBaseSalary: numVal,
          appraisalIncrement: newIncrement,
          revisedBaseSalary: revisedBase,
          isCustomSalary: numVal > 0,
        });
      }
      toast.success(
        'Salary & Appraisal Saved',
        `${row.name}: Base salary ₹${numVal.toLocaleString('en-IN')} saved. ${
          pct > 0
            ? `Appraisal recalculated to +₹${newIncrement.toLocaleString('en-IN')} (+${pct}% hike -> Revised: ₹${revisedBase.toLocaleString('en-IN')}).`
            : ''
        }`
      );
    } catch (err) {
      console.warn('[HRMS] Failed to persist salary update:', err);
      toast.error('Salary Save Failed', err?.message || 'Updated locally');
    }
  };

  // Update an editable payroll field (HR adjusts baseSalary, LOP, bonus, deduction, incentive)
  const handlePayrollChange = (id, field, value) => {
    setPayroll(prev => prev.map(row => {
      if (row.id === id) {
        const numVal = parseFloat(value) || 0;
        let updated = { ...row, [field]: numVal, ...(field === 'lopDeduction' ? { lopManual: true } : {}) };

        if (field === 'baseSalary') {
          const lopDeduction = row.lopDeduction || 0;
          const pct = Number(row.appraisalPercentage) || 0;
          const newIncrement = pct > 0 ? Math.round((numVal * pct) / 100) : 0;
          const revisedBase = numVal + newIncrement;
          updated = {
            ...updated,
            baseSalary: numVal,
            previousBaseSalary: numVal,
            appraisalIncrement: newIncrement,
            revisedBaseSalary: revisedBase,
            lopDeduction,
            notInAims: numVal === 0,
            aimsWarning: numVal === 0 ? '⚠️ Salary not set' : null,
            isCustomSalary: numVal > 0,
          };
          const empTargetId = row.empDocId || row.employeeId || row.id;
          const prevEmps = [...employees];
          const prevPay = [...payroll];
          if (empTargetId && typeof db.updateEmployee === 'function') {
            db.updateEmployee(empTargetId, {
              baseSalary: numVal,
              previousBaseSalary: numVal,
              appraisalIncrement: newIncrement,
              revisedBaseSalary: revisedBase,
              isCustomSalary: true,
            }).catch(err => {
              console.warn('[HRMS] Failed to update employee base salary:', err);
              setEmployees(prevEmps);
              setPayroll(prevPay);
              toast.error('Salary Update Failed', err?.message || 'Could not update employee base salary');
            });
          }
          if (typeof db.updatePayrollRecord === 'function') {
            db.updatePayrollRecord(row.id, {
              baseSalary: numVal,
              previousBaseSalary: numVal,
              appraisalIncrement: newIncrement,
              revisedBaseSalary: revisedBase,
              isCustomSalary: true,
              ...cycleStamp(row),
            }).catch(err => {
              console.warn('[HRMS] Failed to update payroll base salary:', err);
              setPayroll(prevPay);
              toast.error('Payroll Sync Failed', err?.message || 'Could not update payroll record');
            });
          }
          setEmployees(empPrev => empPrev.map(emp =>
            (emp.id === empTargetId || emp.employeeId === empTargetId || emp.id === row.id)
              ? {
                  ...emp,
                  baseSalary: numVal,
                  previousBaseSalary: numVal,
                  appraisalIncrement: newIncrement,
                  revisedBaseSalary: revisedBase,
                  notInAims: false,
                  aimsWarning: null,
                }
              : emp
          ));
        } else if (
          field === 'lopDeduction' ||
          field === 'customBonus' ||
          field === 'customArrears' ||
          field === 'customIncentive' ||
          field === 'otherDeduction' ||
          field === 'customPf' ||
          field === 'customTax' ||
          field === 'customPt' ||
          field === 'customHra' ||
          field === 'customAllowances' ||
          field === 'customLoanEmi' ||
          field === 'customAdvance' ||
          field === 'overtimeHours'
        ) {
          const prevPay = [...payroll];
          if (typeof db.updatePayrollRecord === 'function') {
            // getPayrollRecords() only finds a saved doc if it carries employeeId
            // (matched against synthesis) and cycle (matched by its query). A
            // patch with just { [field]: numVal } wrote neither on first save —
            // the edit landed in Firestore correctly but was invisible to every
            // future read, so the next snapshot refresh re-synthesized the row
            // from the employee record (which never has these fields) and the
            // screen silently reverted the value back to 0/default within ~2s.
            db.updatePayrollRecord(row.id, {
              [field]: numVal,
              ...(field === 'lopDeduction' ? { lopManual: true } : {}), // HR typed it: automatic LOP stops for this row
              employeeId: row.employeeId,
              cycle: row.cycle || 'Current Cycle',
              ...cycleStamp(row),
            }).catch((err) => {
              setPayroll(prevPay);
              toast.error('Update Failed', err?.message || `Failed to update ${field}`);
            });
          }
        }
        return updated;
      }
      return row;
    }));
  };

  // Dynamic salary appraisal grant & live recalculation handler
  const handleApplyAppraisal = async ({
    employeeId,
    empDocId,
    employeeName,
    department,
    baseSalary,
    previousBaseSalary,
    appraisalPercentage,
    appraisalDate,
    appraisalIncrement,
    newBaseSalary,
    notes,
    previousPercentage,
    silent = false,
  }) => {
    const numPct = Number(appraisalPercentage) || 0;
    const numBase = Number(baseSalary != null ? baseSalary : previousBaseSalary) || 0;
    const isRemoval = numPct <= 0; // 0% removes the hike; the base stays and the history logs it
    const increment = numPct > 0 && numBase > 0 ? Math.round((numBase * numPct) / 100) : (isRemoval ? 0 : (Number(appraisalIncrement) || 0));
    const numNew = isRemoval ? numBase : (Number(newBaseSalary) || (numBase + increment));
    const effDate = appraisalDate || new Date().toISOString().split('T')[0];
    const shownDate = isRemoval ? '' : effDate;
    const targetEmpId = empDocId || employeeId;

    const prevPay = [...payroll];
    const prevEmps = [...employees];

    // 1. Update in-memory payroll
    setPayroll((prev) =>
      prev.map((row) => {
        const match =
          row.id === `pay-${targetEmpId}` ||
          row.empDocId === targetEmpId ||
          row.employeeId === employeeId ||
          row.id === targetEmpId;
        if (match) {
          return {
            ...row,
            baseSalary: numBase > 0 ? numBase : (row.baseSalary || numNew),
            previousBaseSalary: numBase > 0 ? numBase : (row.baseSalary || numNew),
            appraisalPercentage: numPct,
            appraisalDate: shownDate,
            appraisalIncrement: increment,
            revisedBaseSalary: numNew,
            appraisalNotes: isRemoval ? '' : (notes || ''),
            notInAims: false,
            aimsWarning: null,
            isCustomSalary: true,
          };
        }
        return row;
      })
    );

    // 2. Update in-memory employees
    setEmployees((prev) =>
      prev.map((emp) => {
        const match = emp.id === targetEmpId || emp.employeeId === employeeId;
        if (match) {
          return {
            ...emp,
            baseSalary: numBase > 0 ? numBase : (emp.baseSalary || numNew),
            previousBaseSalary: numBase > 0 ? numBase : (emp.baseSalary || numNew),
            appraisalPercentage: numPct,
            appraisalDate: shownDate,
            appraisalIncrement: increment,
            revisedBaseSalary: numNew,
            appraisalNotes: isRemoval ? '' : (notes || ''),
            ...(isRemoval ? {} : { lastAppraisalDate: effDate }),
            notInAims: false,
            aimsWarning: null,
            isCustomSalary: true,
          };
        }
        return emp;
      })
    );

    // 3. Persist to Firestore / Adapter
    try {
      if (typeof db.submitSalaryAppraisal === 'function') {
        await db.submitSalaryAppraisal({
          employeeId,
          empDocId: targetEmpId,
          employeeName:
            employeeName ||
            employees.find((e) => e.id === targetEmpId || e.employeeId === employeeId)?.name ||
            employeeId,
          department:
            department ||
            employees.find((e) => e.id === targetEmpId || e.employeeId === employeeId)?.department ||
            'Academic Faculty',
          baseSalary: numBase,
          previousBaseSalary: numBase,
          appraisalPercentage: numPct,
          appraisalDate: effDate,
          appraisalIncrement: increment,
          newBaseSalary: numNew,
          notes: notes || '',
          previousPercentage,
        });
      } else {
        const updateData = {
          baseSalary: numBase > 0 ? numBase : numNew,
          previousBaseSalary: numBase > 0 ? numBase : numNew,
          appraisalPercentage: numPct,
          appraisalDate: effDate,
          appraisalIncrement: increment,
          revisedBaseSalary: numNew,
          isCustomSalary: true,
        };
        if (typeof db.updateEmployee === 'function' && targetEmpId) {
          await db.updateEmployee(targetEmpId, updateData);
        }
        if (typeof db.updatePayrollRecord === 'function') {
          await db.updatePayrollRecord(`pay-${targetEmpId}`, updateData);
        }
      }
      if (!silent) {
        toast.success(
          isRemoval ? 'Appraisal Removed' : 'Appraisal Applied & Synced',
          isRemoval
            ? `${employeeName || 'Employee'} is back to the base salary of ₹${numBase.toLocaleString('en-IN')}. The removal is in the appraisal history.`
            : `+${numPct}% hike effective ${effDate} saved for ${employeeName || 'employee'}. Base: ₹${numBase.toLocaleString('en-IN')} | Hike: +₹${increment.toLocaleString('en-IN')} | Revised Total: ₹${numNew.toLocaleString('en-IN')}`
        );
      }
      return true;
    } catch (err) {
      console.warn('[HRMS] Failed to persist appraisal:', err);
      setPayroll(prevPay);
      setEmployees(prevEmps);
      toast.error('Appraisal Failed', err?.message || 'Could not persist appraisal to database');
      return false;
    }
  };

  // Undo appraisals: each row goes back to its base salary (0% hike) and every removal is written to the appraisal history.
  const handleRemoveAppraisals = async (rows) => {
    const targets = (rows || []).filter((r) => Number(r.appraisalPercentage || 0) > 0);
    if (!targets.length) return 0;
    let done = 0;
    for (const row of targets) {
      const ok = await handleApplyAppraisal({
        employeeId: row.employeeId,
        empDocId: row.empDocId || row.employeeId,
        employeeName: row.name,
        department: row.department,
        baseSalary: Number(row.baseSalary) || 0,
        previousBaseSalary: Number(row.baseSalary) || 0,
        appraisalPercentage: 0,
        appraisalIncrement: 0,
        newBaseSalary: Number(row.baseSalary) || 0,
        notes: 'Appraisal removed',
        previousPercentage: Number(row.appraisalPercentage) || 0,
        silent: true,
      });
      if (ok) done += 1;
    }
    if (done === targets.length) {
      toast.success('Appraisal Removed', done === 1 ? `${targets[0].name} is back to the base salary.` : `${done} employees are back to their base salary. Every removal is in the appraisal history.`);
    } else {
      toast.error('Some removals failed', `${done} of ${targets.length} were removed. Open the history and try the rest again.`);
    }
    return done;
  };

  // Dynamic 30-day custom salary cycle anchor editor (Client-configured, 100% reactive, zero backend writes)
  const handleSalaryDayChange = (empId, newDay) => {
    const numDay = Math.max(1, Math.min(28, Number(newDay) || 10));
    const prevEmployees = [...employees];
    const prevPayroll = [...payroll];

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
      existing[empId] = { ...(existing[empId] || {}), salaryDay: numDay, cycleCutoffDay: numDay };
      sessionStorage.setItem('ambrits_hrms_ui_employee_overrides', JSON.stringify(existing));
    } catch (e) {
      console.warn('Salary day override store notice:', e);
    }
    if (typeof db.updateEmployee === 'function') {
      // no dotted key: setDoc(merge) stored "workSchedule.salaryDay" as a literal field name
      const emp = employees.find((e) => e.id === empId || e.employeeId === empId);
      const uid = emp?.authUid || emp?.attendanceUid || emp?.uid;
      // the login copy too (what ScheduleEditor writes), so the attendance app and merged rows read the same day
      if (uid) fsUpdateDoc(fsDoc(firestore, 'users', uid), { 'workSchedule.salaryDay': numDay }).catch((e) => console.warn('[HRMS] login salary day:', e?.message || e));
      db.updateEmployee(empId, { salaryDay: numDay, cycleCutoffDay: numDay }).catch(err => {
        console.warn('[HRMS] Salary day db persist notice:', err?.message || err);
        setEmployees(prevEmployees);
        setPayroll(prevPayroll);
        toast.error('Cycle Update Failed', err?.message || 'Could not persist salary cycle day');
      });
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
          const { start, end, startKey, endKey } = cycleDateKeys(numDay, new Date());
          const fmtShort = (d) =>
            d ? d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';

          // Filter student incentives for this exact 30-day window
          const allInc =
            row.allAimsIncentivesList && row.allAimsIncentivesList.length > 0
              ? row.allAimsIncentivesList
              : row.aimsIncentivesList || [];
          // This cycle's items only: falling back to all items paid lifetime incentives in one cycle.
          const cycleInc = cycleIncentives(allInc, startKey, endKey);
          const activeInc = cycleInc;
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

  // The extra day the unused-leave rule earned is saved with the row when it moves along the chain, so what was reviewed,
  // approved and paid stays fixed even if the Settings switch is turned off or an attendance entry is corrected later.
  // A bonus HR typed is already saved, so it adds nothing here.
  // Also stamps the row's cycle, so a bonus frozen in one cycle is not "saved" in the next (customBonusSaved is per cycle).
  const frozenBonus = (row) => ({
    ...cycleStamp(row),
    ...(row?.unusedLeaveBonus > 0 && !row.customBonusSaved
      ? { customBonus: Number(row.customBonus) || 0, unusedLeaveBonus: row.unusedLeaveBonus }
      : {}),
  });

  const sendForApproval = (ids) => {
    const prevPayroll = [...payroll];
    const targets = payroll.filter(row => ids.includes(row.id) && (row.status === 'Draft' || row.status === 'Pending'));
    setPayroll(prev => prev.map(row => (
      ids.includes(row.id) && (row.status === 'Draft' || row.status === 'Pending')
        ? { ...row, status: 'In Review', reviewedBy: REVIEWER_NAME }
        : row
    )));
    setReviewSelection([]);
    if (typeof db.updatePayrollRecord === 'function') {
      Promise.all(targets.map(row => db.updatePayrollRecord(row.id, { status: 'In Review', reviewedBy: REVIEWER_NAME, ...frozenBonus(row) })))
        .then(() => toast.success('Sent for Approval', `${targets.length} record(s) sent for approval`))
        .catch(err => {
          console.warn('[HRMS] Failed to send payroll for approval:', err);
          setPayroll(prevPayroll);
          toast.error('Send for Approval Failed', err?.message || 'Could not save review status');
        });
    }
  };

  const approvePayroll = (id) => {
    const prevPayroll = [...payroll];
    const target = payroll.find(row => row.id === id && row.status === 'In Review');
    if (!target) return;
    setPayroll(prev => prev.map(row => (
      row.id === id && row.status === 'In Review'
        ? { ...row, status: 'Approved', approvedBy: APPROVER_NAME }
        : row
    )));
    if (typeof db.updatePayrollRecord === 'function') {
      db.updatePayrollRecord(id, { status: 'Approved', approvedBy: APPROVER_NAME, ...frozenBonus(target) })
        .then(() => toast.success('Payroll Approved', `${target.name} approved`))
        .catch(err => {
          console.warn('[HRMS] Failed to approve payroll:', err);
          setPayroll(prevPayroll);
          toast.error('Approval Failed', err?.message || 'Could not save approval');
        });
    }
  };

  const approveAllPayroll = () => {
    const prevPayroll = [...payroll];
    const targets = payroll.filter(row => row.status === 'In Review');
    if (targets.length === 0) return;
    setPayroll(prev => prev.map(row => (
      row.status === 'In Review' ? { ...row, status: 'Approved', approvedBy: APPROVER_NAME } : row
    )));
    if (typeof db.updatePayrollRecord === 'function') {
      Promise.all(targets.map(row => db.updatePayrollRecord(row.id, { status: 'Approved', approvedBy: APPROVER_NAME, ...frozenBonus(row) })))
        .then(() => toast.success('Payroll Approved', `${targets.length} record(s) approved`))
        .catch(err => {
          console.warn('[HRMS] Failed to approve all payroll:', err);
          setPayroll(prevPayroll);
          toast.error('Approval Failed', err?.message || 'Could not save approvals');
        });
    }
  };

  // Archive Paid rows of this cycle that have NO payslip yet (paid before the archive existed, or after a failed save).
  // An existing payslip is what was paid and is never overwritten; a missing one uses the frozen paid net (payrollBreakdown).
  const saveAllPaidPayslips = async () => {
    const paid = payroll.filter((r) => r.status === 'Paid');
    const res = await Promise.allSettled(paid.map((r) => db.savePayslip(getPayslipPayload(r), { createOnly: true })));
    const ok = res.filter((x) => x.status === 'fulfilled');
    const created = ok.filter((x) => x.value?.created).length;
    if (ok.length < paid.length) toast.error('Some payslips not saved', `${paid.length - ok.length} of ${paid.length} failed: ${res.find((x) => x.status === 'rejected')?.reason?.message || 'unknown error'}`);
    else toast.success('Payslips saved', paid.length ? `${created} missing payslip(s) archived, ${ok.length - created} already in the archive (kept as paid)` : 'No paid salaries in this cycle yet');
  };

  // Mark Paid asks for the payroll password and how it was paid (dialog below), then confirmPayrollPaid saves.
  const markPayrollPaid = (id) => {
    const row = payroll.find(r => r.id === id);
    if (row?.aimsUnavailable) { toast.error(AIMS_DOWN, `${row.name}: Mark Paid is blocked until AIMS answers. Press "Refresh cycle & incentives".`); return; }
    if (row?.attendanceUnavailable) { toast.error(ATTENDANCE_DOWN, `${row.name}: press "Refresh cycle & incentives" and try again.`); return; }
    if (row) setPayDialog({ id });
  };

  const payBusy = useRef(new Set()); // rows with a pay/undo in flight: a double click must not pay twice
  // The AIMS salary expense is written/deleted on the server by the hrms_payslips trigger; the browser never writes AIMS.
  // Throws on failure, so the dialog stays open and says why. The screenshot goes up first; a failed payment removes it again.
  // Mail the payslip, then tell HR twice: a popup that stays until closed, and a bell notification (no amounts).
  const sendPayslipMail = (payload, emp, name) => {
    const to = recipientEmail(emp);
    const done = (ok, error) => {
      setMailResult({ ok, name, to: maskEmail(to), error, retry: () => sendPayslipMail(payload, emp, name) });
      db.notifyHr({ type: 'payslip', title: ok ? 'Payslip emailed' : 'Payslip email failed', body: `${name}: ${monthKeyOf(payload)} ${ok ? 'sent to' : 'not sent to'} ${maskEmail(to)}`, link: '/hrms/payroll' }).catch(() => {});
    };
    return mailPayslip(payload, emp).then(() => done(true), (e) => done(false, e?.message || 'mail failed'));
  };
  const confirmPayrollPaid = async (id, { paidDate, payMethod, proofFile, txnRef, sendMail }) => {
    if (payBusy.current.has(id)) return;
    const target = payroll.find(row => row.id === id);
    if (!target) return;
    const patch = paymentPatch({ paidDate, payMethod, txnRef, employeeId: target.employeeId, aimsUnavailable: target.aimsUnavailable, attendanceUnavailable: target.attendanceUnavailable, noPayBasis: Boolean(target.noAttendance && target.partialCycle && !target.lopManual) }, getTodayKey());
    const net = calculateNetPay(target);
    const paidLoanEmi = breakdownOf(target).loanEmi;
    const loanRecovered = target.loan ? paidLoanEmi : 0;
    payBusy.current.add(id);
    let paymentProof = null;
    let settled = false;
    try {
      // Never settle on cached attendance or leave: the row must match the server right now.
      const changedDays = await db.attendanceChangedSince(target.id);
      if (changedDays.length) {
        refreshPayrollQuietly();
        throw new Error(payGateMessage(changedDays));
      }
      if (proofFile) paymentProof = await db.uploadPaymentProof(target.employeeId, String(target.cycleEndDate || paidDate).slice(0, 7), proofFile);
      // Frozen with the payment (like frozenBonus): later views and archive use what was paid, not live AIMS / attendance / loan balance.
      const frozen = {
        netSalary: net, customIncentive: Number(target.customIncentive) || 0, paidLoanEmi, loanRecovered,
        lopDeduction: Number(target.lopDeduction) || 0, lopManual: Boolean(target.lopManual), lopDays: target.lopDays ?? null,
        absentDays: target.absentDays ?? null, coveredDays: target.coveredDays || 0, daysPresent: target.daysPresent ?? null,
        paidLeaveDays: target.paidLeaveDays || 0, unpaidLeaveDays: target.unpaidLeaveDays || 0,
        paymentProof, paidBy: fbAuth.currentUser?.email || 'HR', name: target.name,
      };
      const updatedRow = { ...target, ...patch, ...frozen };
      const r = await db.settlePayment({
        id, patch: { ...patch, ...frozen, ...frozenBonus(target) },
        payslip: getPayslipPayload(updatedRow), loanDelta: loanRecovered, employeeDocId: target.empDocId || target.employeeId,
        leaveCover: target.leaveCover || [], customLeaveQuota: Boolean(employees.find((e) => e.employeeId === target.employeeId)?.customLeaves),
      });
      settled = true;
      try { await (loanRecovered && !r?.loanApplied ? syncLoan(target, loanRecovered) : applyLoan(target, r?.loan)); }
      catch (e) { toast.error('Paid, but loan balance not updated', `${target.name}: correct the loan by hand. ${e?.message || ''}`); }
      setPayDialog(null);
      toast.success('Salary Paid', `${target.name} marked as paid`);
      if (sendMail) sendPayslipMail(getPayslipPayload(updatedRow), employees.find((e) => e.employeeId === target.employeeId), target.name); // after settling: a mail failure never touches the payment
      refreshPayrollQuietly();
    } catch (err) {
      console.warn('[HRMS] Failed to mark payroll as paid:', err);
      if (paymentProof && !settled) db.deletePaymentProof(paymentProof.path).catch(() => {});
      throw err;
    } finally {
      payBusy.current.delete(id);
    }
  };

  const applyLoan = (row, loan) => {
    if (!loan) return;
    setPayroll((prev) => prev.map((r) => (r.employeeId === row.employeeId ? { ...r, loan } : r)));
    setEmployees((prev) => prev.map((e) => ((e.id === row.empDocId || e.employeeId === row.employeeId) ? { ...e, loan } : e)));
  };

  // Loan recovered moves with payment: +EMI on Paid, -EMI on undo (payrollRules.loanAfterPayment).
  const syncLoan = async (row, amount) => {
    const loan = loanAfterPayment(row.loan, amount);
    if (!loan || !amount) return;
    await db.updateEmployee(row.empDocId || row.employeeId, { loan });
    setPayroll((prev) => prev.map((r) => (r.employeeId === row.employeeId ? { ...r, loan } : r)));
    setEmployees((prev) => prev.map((e) => ((e.id === row.empDocId || e.employeeId === row.employeeId) ? { ...e, loan } : e)));
  };

  // Set / edit an employee's loan: total amount + amount already repaid. EMI stays the sheet's Loan EMI value.
  const saveLoan = async ({ row, principal, recovered }) => {
    const p = Number(principal);
    const r = Number(recovered) || 0;
    if (!(p >= 0) || !(r >= 0) || r > p) { toast.error('Invalid loan', 'Amount repaid cannot be more than the loan.'); return; }
    const loan = p > 0 ? { principal: p, recovered: r, emi: Number(row.customLoanEmi) || 0 } : null;
    try {
      await db.updateEmployee(row.empDocId || row.employeeId, { loan });
      setPayroll((prev) => prev.map((x) => (x.employeeId === row.employeeId ? { ...x, loan } : x)));
      setEmployees((prev) => prev.map((e) => ((e.id === row.empDocId || e.employeeId === row.employeeId) ? { ...e, loan } : e)));
      setLoanRow(null);
      toast.success('Loan saved', loan ? `${row.name}: ₹${(p - r).toLocaleString('en-IN')} left to repay` : `${row.name}: loan removed`);
    } catch (e) {
      toast.error('Could not save loan', e?.message || 'Try again.');
    }
  };

  // Sheet shortcut button: advances one step of the chain (or undoes a payment).
  const advancePayrollStatus = (id) => {
    const row = payroll.find(r => r.id === id);
    if (!row) return;
    if (payBusy.current.has(id)) return; // an Undo is in flight: a second click must not fall into the Pending -> Send for Approval branch
    if (row.status === 'Draft' || row.status === 'Pending') return sendForApproval([id]);
    if (row.status === 'In Review') return approvePayroll(id);
    if (row.status === 'Approved') return markPayrollPaid(id);

    setUndoDialog({ id }); // Undo needs the payroll password
  };

  const confirmUndoPayment = async (id) => {
    const found = payroll.find(r => r.id === id);
    if (!found) return;
    const row = { ...found, ...found.paidEarlier }; // a payment on an earlier cycle is undone against that cycle's stamp and payslip
    // Undo payment: revert to Pending (one atomic write: status, loan recovery reversed, payslip withdrawn)
    payBusy.current.add(id);
    const prevPayroll = [...payroll];
    setPayroll(prev => prev.map(r => (
      r.id === id ? { ...r, status: 'Pending', paidDate: null, txnId: null, payMethod: null, reviewedBy: null, approvedBy: null, loanRecovered: 0 } : r
    )));
    const payslip = getPayslipPayload(row);
    return db.undoPayment({
      id, patch: { status: 'Pending', paidDate: null, txnId: null, payMethod: null, reviewedBy: null, approvedBy: null, loanRecovered: 0, ...cycleStamp(row) },
      payslip, employeeDocId: row.empDocId || row.employeeId,
    })
      .then((r) => (!r?.loanApplied ? syncLoan(row, -(Number(row.loanRecovered) || 0)) : applyLoan(row, r?.loan)))
      .then(() => { setUndoDialog(null); toast.success('Payment Undone', `${row.name} reverted to Pending`); refreshPayrollQuietly(); })
      .catch(err => {
        console.warn('[HRMS] Failed to undo payroll payment:', err);
        setPayroll(prevPayroll);
        throw err;
      })
      .finally(() => payBusy.current.delete(id));
  };

  // Move candidate through ATS stages (legacy statuses power the pipeline board)
  // Permanent removal of one application (card, answers, file list, uploaded files). Returns true when it worked.
  const handleDeleteCandidate = async (id) => {
    const prev = [...candidates];
    const gone = prev.find((c) => c.id === id);
    setCandidates((list) => list.filter((c) => c.id !== id));
    try {
      await db.deleteCandidate(id);
      toast.success('Candidate Deleted', `${gone?.name || 'The application'} and their files were removed.`);
      return true;
    } catch (err) {
      setCandidates(prev);
      toast.error('Delete Failed', err?.message || 'Could not delete this application. Nothing was lost; try again.');
      return false;
    }
  };

  const handleCandidateStageChange = (id, newStage, extraData = {}) => {
    const prevCandidates = [...candidates];
    const prevEmployees = [...employees];

    // Undo the one-way auto-hire: a candidate dragged back from Hired/Joined
    // to an earlier stage must not leave a phantom Active employee behind
    // (they'd still show up in Attendance/Reports/HR Dashboard, which all
    // skip only 'Relieved'). Withdraw, never delete — they may already have
    // real attendance or payroll history attached.
    const prevCandidate = candidates.find(c => c.id === id);
    const wasHired = prevCandidate && (prevCandidate.status === 'Hired' || prevCandidate.status === 'Joined');
    const rollingBack = wasHired && newStage !== 'Hired' && newStage !== 'Joined';
    if (rollingBack) {
      const matched = employees.find(e => e.name?.toLowerCase().trim() === prevCandidate.name?.toLowerCase().trim());
      if (matched && typeof db.updateEmployee === 'function') {
        setEmployees(existing => existing.map(e => (e.id === matched.id ? { ...e, status: 'Withdrawn' } : e)));
        db.updateEmployee(matched.employeeId || matched.id, { status: 'Withdrawn' }).catch(err => {
          setEmployees(prevEmployees);
          console.warn('[HRMS] Withdraw employee on ATS rollback error:', err);
          toast.error('Rollback Incomplete', err?.message || 'Could not withdraw the auto-created employee');
        });
      }
    }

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
            // Unknown stays empty — an invented email/phone gets used for real contact.
            email: candidate.email || '',
            phone: candidate.phone || '',
            joiningDate: new Date().toISOString().split('T')[0],
            baseSalary: Number(candidate.expectedSalary) || 0, // 0 = "Salary not set" flag, not a guess
            status: 'Probation',
            leaveBalance: { casual: 6, sick: 6, unpaid: 0 },
            assignedAssets: [],
            workLocation: 'Main Campus — Hyderabad',
          };
          // Onboarding checklist opens with every step pending — HR ticks them.
          db.addOnboardingHire(newHireFromCandidate(candidate, employeeId)).catch(err => {
            console.warn('[HRMS] Onboarding record error:', err);
            toast.error('Onboarding Not Started', err?.message || 'Could not create the onboarding checklist');
          });
          if (typeof db.addEmployee === 'function') {
            db.addEmployee(newEmp).catch(err => {
              console.warn('[HRMS] Add employee from candidate error:', err);
              setEmployees(prevEmployees);
              toast.error('Employee Creation Failed', err?.message || 'Could not auto-create employee profile');
            });
          }
          return [newEmp, ...existing];
        });
      }
      const emailPatch = extraData?.recipientEmail ? { email: extraData.recipientEmail } : {};
      return prev.map(can => can.id === id ? { ...can, status: newStage, stage: newStage, ...extraData, ...emailPatch } : can);
    });

    const persistPatch = {
      ...extraData,
      ...(extraData?.recipientEmail ? { email: extraData.recipientEmail } : {}),
    };

    if (typeof db.updateCandidateStage === 'function') {
      return db.updateCandidateStage(id, newStage, persistPatch)
        .then(() => {
          if (access && prevCandidate) logAtsActivity(actionForStage(prevCandidate.status, newStage), prevCandidate, { from: prevCandidate.status || 'Applied', to: newStage });
          toast.success('Stage Updated', `Candidate moved to ${newStage}`); return true;
        })
        .catch(err => {
          console.warn('[HRMS] Candidate stage update notice:', err?.message || err);
          setCandidates(prevCandidates);
          toast.error('Stage Update Failed', err?.message || 'Could not persist stage change');
          return false;
        });
    }
    return undefined;
  };

  // Rating survives rejection so a strong candidate isn't lost — see Talent Pool tab.
  const handleCandidateRatingChange = (id, rating, note) => {
    const prevCandidates = [...candidates];
    setCandidates(prev => prev.map(c => (c.id === id ? { ...c, rating, ratingNote: note } : c)));
    if (typeof db.updateCandidateRating === 'function') {
      db.updateCandidateRating(id, rating, note)
        .then(() => {
          if (access) logAtsActivity('rating', candidates.find(c => c.id === id) || { id }, { to: String(rating) });
          toast.success('Rating Saved', 'Candidate rating updated');
        })
        .catch(err => {
          console.warn('[HRMS] Candidate rating update notice:', err?.message || err);
          setCandidates(prevCandidates);
          toast.error('Save Failed', err?.message || 'Could not save rating');
        });
    }
  };

  // A walk-in HR types in joins the same list as the careers-form applicants. The live snapshot normally
  // delivers it; the row added here covers the mock path, and the id check stops it appearing twice.
  const handleAddCandidate = async (data) => {
    const created = await db.addCandidate(data);
    const row = { ...data, ...created };
    if (access) logAtsActivity('walkin', row); // HR logins only; a super admin's own work is not HR activity
    setCandidates(prev => (prev.some(c => c.id === row.id) ? prev : [row, ...prev]));
    return row;
  };

  const intake = sourceCounts(candidates); // online-form vs walk-in split for the Applicants card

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
          <span className="hrms-logo-box" role="img" aria-label="Ambrits" />
          Ambrits HRMS
        </span>
      </header>

      {/* ── Sidebar Navigation ── */}
      <aside className={`hrms-sidebar ${navOpen ? 'open' : ''}`}>
        <div className="hrms-brand">
          <div className="hrms-logo-box" role="img" aria-label="Ambrits" />
          <img className="hrms-brand-logo" src="/ambrits_hrms_logo_tight.png" alt="Ambrits HRMS, built on integrity" />
          <div>
            <h2 className="hrms-brand-title">Ambrits HRMS</h2>
          </div>
        </div>

        <nav className="hrms-nav">
          {NAV_SECTIONS.map((s) => ({ ...s, items: s.items.filter((i) => can(i.key)) })).filter((s) => s.items.length > 0).map((section) => (
            <div key={section.label} className="hrms-nav-section">
              <div className="hrms-nav-label">{section.label}</div>
              {section.items.map((item) => {
                const badgeCount =
                  item.key === 'leave' ? approvals.filter(a => a.module === 'leave').length :
                  item.key === 'expenses' ? approvals.filter(a => a.module === 'expense').length :
                  0;
                const subs = item.key === 'recruitment' && activeTab === item.key ? HIRING_SECTIONS : null;
                return (
                  <React.Fragment key={item.key}>
                  <button
                    className={`hrms-nav-item ${activeTab === item.key ? 'active' : ''} ${subs ? 'has-sub' : ''}`}
                    aria-expanded={item.key === 'recruitment' ? Boolean(subs) : undefined}
                    onClick={() => { setActiveTab(item.key); closeNav(); }}
                  >
                    <HrmsIcon name={item.icon} size={16} />
                    <span>{item.label}</span>
                    {badgeCount > 0 && (
                      <span className="hrms-nav-badge">{badgeCount}</span>
                    )}
                  </button>
                  {subs?.map(([key, label]) => (
                    <button key={key} type="button" data-testid={`nav-hiring-${key}`} className={`hrms-nav-item hrms-nav-sub ${hiringTab === key ? 'active' : ''}`}
                      aria-current={hiringTab === key ? 'page' : undefined} onClick={() => { openHiring(key); closeNav(); }}>
                      <span>{label}</span>
                    </button>
                  ))}
                  </React.Fragment>
                );
              })}
            </div>
          ))}
        </nav>
        {ownPortalLink && <button type="button" className="hrms-nav-item" data-testid="own-portal" onClick={() => { closeNav(); navigate('/hrms/portal/ess'); }}><HrmsIcon name="users" size={16} /><span>My employee portal</span></button>}
        <div className="hrms-drawer-footer">
          <button type="button" className="hrms-drawer-signout" onClick={handleSignOut}>
            <HrmsIcon name="logout" size={16} /> Sign out
          </button>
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

      {/* ── Phone bottom tab bar (CSS shows it on phones only): the four most-used sections + the full menu ── */}
      <nav className="hrms-bottom-nav" aria-label="Main navigation">
        {[
          { key: 'dashboard', icon: 'grid', label: 'Home' },
          { key: 'attendance', icon: 'fingerPrint', label: 'Attendance' },
          { key: 'leave', icon: 'calendar', label: 'Leave' },
          { key: 'employees', icon: 'users', label: 'People' },
        ].filter((item) => can(item.key)).map((item) => {
          const badge = item.key === 'leave' ? approvals.filter((a) => a.module === 'leave').length : 0;
          return (
            <button
              key={item.key}
              type="button"
              className={`hrms-bottom-item ${activeTab === item.key ? 'active' : ''}`}
              aria-current={activeTab === item.key ? 'page' : undefined}
              onClick={() => { setActiveTab(item.key); closeNav(); }}
            >
              <HrmsIcon name={item.icon} size={20} />
              <span>{item.label}</span>
              {badge > 0 && <span className="hrms-bottom-badge">{badge}</span>}
            </button>
          );
        })}
        <button
          type="button"
          className={`hrms-bottom-item ${navOpen || !['dashboard', 'attendance', 'leave', 'employees'].includes(activeTab) ? 'active' : ''}`}
          onClick={() => setNavOpen(true)}
          aria-label="Open all sections"
          aria-expanded={navOpen}
        >
          <HrmsIcon name="menu" size={20} />
          <span>More</span>
        </button>
      </nav>

      {/* ── Main Content Area ── */}
      <main className="hrms-main">
        {/* Top Header */}
        <header className="hrms-header">
          <div>
            <h1 className="hrms-page-title">{TAB_TITLES[activeTab]}</h1>
            <p className="hrms-page-subtitle">Ambrits Training Hub</p>
          </div>

          <div className="hrms-header-actions">
            {!access && <NotificationBell recipientIds={HR_BELL} />}
            {activeTab === 'attendance' && (
              <>
                <label className="hrms-date-picker" title="Filter register by date">
                  <HrmsIcon name="calendar" size={14} className="hrms-date-ic" />
                  <input
                    type="date"
                    value={registerDate}
                    onChange={(e) => handleRegisterDateChange(e.target.value)}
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
            <button
              type="button"
              className="hrms-back-btn hrms-signout-btn"
              onClick={handleSignOut}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#dc2626', border: '1px solid #b91c1c', color: '#ffffff', padding: '7px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
            >
              <HrmsIcon name="logout" size={14} /> Sign Out
            </button>
          </div>
        </header>

        <Suspense fallback={<p className="hrms-cell-muted">Loading…</p>}>
        {/* ── Executive dashboard & emergency toggle ── */}
        {/* ── Executive dashboard & emergency toggle ── */}
        {activeTab === 'dashboard' && (() => {
          const pendingHardwareJoiners = employees.filter(e => e.isHardwareDiscovered && !e.profileComplete);
          const activeEmployeesList = employees.filter(e => !isInactiveEmployee(e));
          // Shared with HR Dashboard & Attendance page so all three always agree —
          // checkout always wins, so a late/present staffer who clocked out is
          // counted as "left" here, not still active.
          const todayStates = attendance.map(r => computeAttendanceState(r, false));
          const todayPresentCount = todayStates.filter(s => s === 'present').length;
          const todayLateCount = todayStates.filter(s => s === 'late').length;
          const todayLeftCount = todayStates.filter(s => s === 'left').length;
          const todayPunchedTotal = todayPresentCount + todayLateCount + todayLeftCount;
          const todayAbsentCount = Math.max(0, activeEmployeesList.length - todayPunchedTotal);
          const todayPercent = Math.min(100, Math.round((todayPunchedTotal / (activeEmployeesList.length || 1)) * 100));

          return (
            <div className="hrms-tab-content">
              {/* 1. Hardware Auto-Provisioning Joiner Alert Banner */}
              {pendingHardwareJoiners.length > 0 && (
                <div className="hrms-hardware-alert-banner">
                  <div className="hrms-hardware-alert-icon">⚡</div>
                  <div className="hrms-hardware-alert-body">
                    <div className="hrms-hardware-alert-title">
                      {pendingHardwareJoiners.length} New Hardware Joiner{pendingHardwareJoiners.length > 1 ? 's' : ''} Detected via Hikvision Biometric Device
                    </div>
                    <div className="hrms-hardware-alert-desc">
                      Biometric punch scan received from client hardware device for unregistered staff. Name auto-captured from biometric terminal, sequential canonical Employee ID assigned. Pending HR profile completion.
                    </div>
                    <div className="hrms-hardware-joiners-list">
                      {pendingHardwareJoiners.map(emp => (
                        <div key={emp.id || emp.employeeId} className="hrms-hardware-joiner-chip">
                          <span><strong>{emp.name}</strong> (<code>{emp.employeeId}</code>)</span>
                          <button
                            type="button"
                            className="hrms-btn-sm btn-print"
                            title="Set the standard employee password on this person's login"
                            onClick={() => applySharedPassword(emp.id).then(
                              () => toast.success('Password set', `${emp.name} can log in with the standard employee password.`),
                              (e) => toast.error('Password not set', e?.message || 'Could not set the password'),
                            )}
                            style={{ padding: '3px 8px', fontSize: '11px', fontWeight: 700 }}
                          >
                            Set password 🔑
                          </button>
                          <button
                            type="button"
                            className="hrms-btn-sm btn-primary"
                            onClick={() => setSelectedProfileEmp(emp)}
                            style={{ padding: '3px 8px', fontSize: '11px', fontWeight: 700 }}
                          >
                            Complete Profile ✏️
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 3. Biometric Hardware Fallback Control (with safety confirmation) */}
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
                  onClick={handleRequestToggleEmergency}
                  className={`hrms-toggle-btn ${settings.allowManualWebPunch ? 'btn-danger' : 'btn-primary'}`}
                  title="Toggle manual web clock-in during biometric device outages"
                >
                  {settings.allowManualWebPunch ? 'Switch to Hardware Attendance' : 'Enable Emergency Web Mode'}
                </button>
              </div>

              {/* 4. Today's Live Attendance Pulse */}
              <div className="hrms-live-pulse-card">
                <div className="hrms-live-pulse-head">
                  <div className="hrms-live-pulse-title">
                    <HrmsIcon name="clock" size={18} style={{ color: '#0a4ca3' }} />
                    Today's Real-Time Attendance Pulse ({dmy(todayKeyLive)})
                  </div>
                  <Link to="/hrms/attendance" style={{ fontSize: '12.5px', fontWeight: 700, color: '#0a4ca3', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    View Live Punch Register →
                  </Link>
                </div>

                <div className="hrms-pulse-pills">
                  <div className="hrms-pulse-pill present">
                    <div className="hrms-pulse-pill-lbl">Present (On-Time)</div>
                    <div className="hrms-pulse-pill-val" style={{ color: '#15803d' }}>{todayPresentCount}</div>
                  </div>
                  <div className="hrms-pulse-pill late">
                    <div className="hrms-pulse-pill-lbl">Late Arrivals</div>
                    <div className="hrms-pulse-pill-val" style={{ color: '#b45309' }}>{todayLateCount}</div>
                  </div>
                  <div className="hrms-pulse-pill absent">
                    <div className="hrms-pulse-pill-lbl">Not Punched / Pending</div>
                    <div className="hrms-pulse-pill-val" style={{ color: '#b91c1c' }}>{todayAbsentCount}</div>
                  </div>
                  <div className="hrms-pulse-pill leave">
                    <div className="hrms-pulse-pill-lbl">Attendance Rate</div>
                    <div className="hrms-pulse-pill-val" style={{ color: '#083a7d' }}>{todayPercent}%</div>
                  </div>
                </div>

                <div className="hrms-pulse-bar-wrapper">
                  <div className="hrms-pulse-bar-fill present" style={{ width: `${Math.round((todayPresentCount / (activeEmployeesList.length || 1)) * 100)}%` }}></div>
                  <div className="hrms-pulse-bar-fill late" style={{ width: `${Math.round((todayLateCount / (activeEmployeesList.length || 1)) * 100)}%` }}></div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: '#6b7280' }}>
                  <span>{todayPunchedTotal} of {activeEmployeesList.length} staff clocked in today</span>
                  <span>{todayAbsentCount} staff pending arrival</span>
                </div>
              </div>

              {/* Reminder: a cycle has ended and the salary is not marked Paid (paid in cash/UPI and never entered?) */}
              {(() => {
                const due = overdueSalaries(payroll, getTodayKey(), paidSlipIds);
                if (!due.length) return null;
                return (
                  <button type="button" data-testid="overdue-salaries" onClick={() => setPayrollStage('payment')}
                    style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', margin: '0 0 12px', padding: '10px 14px', borderRadius: 10, border: '1px solid #fcd34d', background: '#fffbeb', color: '#92400e', fontSize: 13, cursor: 'pointer', textAlign: 'left' }}>
                    <HrmsIcon name="clock" size={18} />
                    <span><strong>{due.length} salar{due.length === 1 ? 'y' : 'ies'} not marked paid</strong> after the cycle ended (₹{due.reduce((s, r) => s + calculateNetPay(r), 0).toLocaleString('en-IN')}): {due.slice(0, 3).map((r) => r.name).join(', ')}{due.length > 3 ? ` +${due.length - 3}` : ''}. Paid already? Mark it paid with the real date.</span>
                  </button>
                );
              })()}

              {/* Most-used jobs, one click each (the owner is not a software person) */}
              <div data-testid="quick-actions" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, margin: '0 0 14px' }}>
                {[['Pay salaries', 'creditCard', () => setPayrollStage('payment')], ['Record a payment', 'banknote', () => setPayrollStage('history')],
                  ['Today\'s attendance', 'clock', () => setActiveTab('attendance')], ['Leave requests', 'calendar', () => setActiveTab('leave')],
                  ['Add employee', 'users', () => setActiveTab('employees')]].map(([label, icon, go]) => (
                  <button key={label} type="button" className="hrms-btn-sm btn-print" onClick={go}
                    style={{ minHeight: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 14, fontWeight: 600 }}>
                    <HrmsIcon name={icon} size={16} /> {label}
                  </button>
                ))}
              </div>

              {/* 5. 4 Core KPI Cards */}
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
                  <span className="hrms-kpi-val">{activeEmployeesList.length}</span>
                  <span className="hrms-kpi-sub">
                    {pendingHardwareJoiners.length > 0
                      ? `⚡ ${pendingHardwareJoiners.length} New Hardware Joiner${pendingHardwareJoiners.length > 1 ? 's' : ''}`
                      : 'Excluding relieved staff'}
                  </span>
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
                <span className="hrms-kpi-sub">{PAYROLL_CYCLE}</span>
                <span className="hrms-kpi-hint">{expandedKpi === 'payroll' ? '▲ Click to collapse' : '▼ Click for calculation breakdown'}</span>
              </div>

              {/* Card 3: Applicants (online forms + walk-ins) */}
              <div
                className={`hrms-kpi-card hrms-kpi-interactive ${expandedKpi === 'applicants' ? 'hrms-kpi-active' : ''}`}
                onClick={() => setExpandedKpi(prev => prev === 'applicants' ? null : 'applicants')}
                role="button"
                tabIndex={0}
                aria-expanded={expandedKpi === 'applicants'}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpandedKpi(prev => prev === 'applicants' ? null : 'applicants'); } }}
              >
                <div className="hrms-kpi-header-row">
                  <span className="hrms-kpi-label">Applicants</span>
                  <span className="hrms-kpi-chevron">{expandedKpi === 'applicants' ? '▲' : '▼'}</span>
                </div>
                <span className="hrms-kpi-val" data-testid="kpi-applicants">{candidates.length}</span>
                <span className="hrms-kpi-sub" data-testid="kpi-applicants-split">{intake.online} online forms · {intake.walkIn} walk-ins</span>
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
                      ? new Date(onNotice.expectedExitDate).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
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
                      Active Institute Staff Directory ({employees.filter(e => !isInactiveEmployee(e)).length} Staff Members)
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
                    <div className="hrms-calc-pill-val" style={{ color: '#0a4ca3' }}>{employees.filter(e => !isInactiveEmployee(e)).length}</div>
                  </div>
                  <div className="hrms-calc-pill">
                    <div className="hrms-calc-pill-label">Academic & PTE Faculty</div>
                    <div className="hrms-calc-pill-val">{activeStaff.filter(e => (e.department || '').toLowerCase().includes('academic') || (e.department || '').toLowerCase().includes('pte')).length}</div>
                  </div>
                  <div className="hrms-calc-pill">
                    <div className="hrms-calc-pill-label">Counseling & Admissions</div>
                    <div className="hrms-calc-pill-val">{activeStaff.filter(e => (e.department || '').toLowerCase().includes('counseling') || (e.department || '').toLowerCase().includes('admission')).length}</div>
                  </div>
                  <div className="hrms-calc-pill">
                    <div className="hrms-calc-pill-label">Campus Operations</div>
                    <div className="hrms-calc-pill-val">{activeStaff.filter(e => (e.department || '').toLowerCase().includes('operations')).length}</div>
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
                      {employees.filter(e => !isInactiveEmployee(e)).map(emp => (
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
                          <td>Day {salaryDayOf(emp)} of month</td>
                          <td>
                            <span className={`hrms-badge ${['Active', 'Confirmed'].includes(emp.status) ? 'badge-confirmed' : 'badge-draft'}`}>
                              {emp.status || 'Active'}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="hrms-btn-sm btn-primary"
                              style={{ padding: '3px 8px', fontSize: 11, fontWeight: 600 }}
                              onClick={() => { setSelectedProfileEmp(emp); setExpandedKpi(null); }}
                            >
                              Manage / Edit ✏️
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
                        Current salary cycle • Formula: Net Payable = Total Base Salary + Total (Incentive) − Total Deductions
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
                      <div className="hrms-calc-pill-val" style={{ color: '#6b7280' }}>₹{baseSalaryTotal.toLocaleString('en-IN')}</div>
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
                                  <span className="hrms-badge badge-draft" title="Set this employee's base salary in Payroll">₹0 (Salary not set)</span>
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
                              <td>{r.daysPresent ?? '—'} / {r.workingDays ?? '—'} Days</td>
                              <td>
                                {ded > 0 ? (
                                  <span style={{ color: '#dc2626', fontWeight: 600 }}>−₹{ded.toLocaleString('en-IN')}</span>
                                ) : (
                                  '₹0'
                                )}
                              </td>
                              <td>
                                <strong style={{ color: '#1f2937', fontSize: 14 }}>
                                  ₹{net.toLocaleString('en-IN')}
                                </strong>
                              </td>
                              <td>
                                <span style={{ fontSize: 12, color: '#374151', fontFamily: 'monospace' }}>
                                  ₹{base} Base + ₹{inc.toLocaleString('en-IN')} (Incentive) − ₹{ded} = ₹{net.toLocaleString('en-IN')}
                                </span>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="hrms-btn-sm"
                                  style={{ padding: '3px 8px', fontSize: 11 }}
                                  onClick={() => setSelectedPayslip(getPayslipPayload(r))}
                                >
                                  Payslip 📄
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr style={{ fontWeight: 800, background: '#f9fafb', borderTop: '2px solid #d1d5db' }}>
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
                    <Link
                      to="/hrms/payroll"
                      className="hrms-btn-sm btn-primary"
                      style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                      onClick={() => setExpandedKpi(null)}
                    >
                      Open Full Payroll Register (Payroll Tab) →
                    </Link>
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
                      Applicant Pipeline ({candidates.length} Applicants)
                    </div>
                    <div className="hrms-drawer-subtitle">
                      Online application forms ({intake.online}) and walk-ins added by HR ({intake.walkIn})
                    </div>
                  </div>
                  <button type="button" className="hrms-drawer-close" onClick={() => setExpandedKpi(null)}>✕ Close</button>
                </div>

                {candidates.length === 0 ? (
                  <div style={{ padding: '32px 24px', textAlign: 'center', background: '#f9fafb', borderRadius: '8px', border: '1px dashed #d1d5db' }}>
                    <div style={{ fontSize: '28px', marginBottom: '8px' }}>📋</div>
                    <div style={{ fontSize: '15px', fontWeight: 700, color: '#1f2937' }}>0 Active Applicants in Pipeline</div>
                    <p style={{ fontSize: '13px', color: '#6b7280', maxWidth: '520px', margin: '6px auto 16px' }}>
                      No candidate applications are currently pending evaluation. When prospective teaching faculty and counselors submit an Ambrits application form, or HR adds a walk-in, they will appear here.
                    </p>
                    <Link
                      to="/hrms/recruitment"
                      className="hrms-btn-sm btn-primary"
                      style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                      onClick={() => setExpandedKpi(null)}
                    >
                      Open Recruitment ATS Board →
                    </Link>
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
                            <td>{c.source || '—'}</td>
                            <td>{c.experienceYears != null ? `${c.experienceYears} Years` : '—'}</td>
                            <td>{c.expectedSalary > 0 ? `₹${Number(c.expectedSalary).toLocaleString('en-IN')}` : '—'}</td>
                            <td><span className="hrms-badge badge-draft">{c.status}</span></td>
                            <td>
                              <Link
                                to="/hrms/recruitment"
                                className="hrms-btn-sm"
                                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
                                onClick={() => setExpandedKpi(null)}
                              >
                                Evaluate →
                              </Link>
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
                            <td>{emp.resignationDate ? new Date(emp.resignationDate).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'}</td>
                            <td>{emp.expectedExitDate ? new Date(emp.expectedExitDate).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'}</td>
                            <td>
                              <span className="hrms-badge badge-orange" style={{ fontWeight: 700 }}>
                                {emp.expectedExitDate ? Math.max(0, Math.ceil((new Date(emp.expectedExitDate) - new Date()) / (1000 * 60 * 60 * 24))) : 60} Days Left
                              </span>
                            </td>
                            <td>{emp.handoverStatus || 'Handover in Progress'}</td>
                            <td>
                              <Link
                                to="/hrms/offboarding"
                                className="hrms-btn-sm"
                                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
                                onClick={() => setExpandedKpi(null)}
                              >
                                Exit Vault →
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* ── Quick Executive Operations Hub ── */}
            <div className="hrms-quick-hub-grid">
              <Link to="/hrms/attendance" className="hrms-quick-tile">
                <div className="hrms-quick-tile-head">
                  <HrmsIcon name="fingerPrint" size={20} style={{ color: '#0a4ca3' }} />
                  <span style={{ fontSize: '11px', color: '#0a4ca3', fontWeight: 700 }}>Open Tab →</span>
                </div>
                <div className="hrms-quick-tile-title">Biometric Attendance &amp; Time</div>
                <div className="hrms-quick-tile-sub">Daily punches, shifts, 90-day history calendar &amp; live biometric sync.</div>
              </Link>
              <Link to="/hrms/employees" className="hrms-quick-tile">
                <div className="hrms-quick-tile-head">
                  <HrmsIcon name="users" size={20} style={{ color: '#059669' }} />
                  <span style={{ fontSize: '11px', color: '#059669', fontWeight: 700 }}>Open Tab →</span>
                </div>
                <div className="hrms-quick-tile-title">Central Employee Database</div>
                <div className="hrms-quick-tile-sub">Manage staff profiles, complete hardware joiners, edit roles &amp; salary.</div>
              </Link>
              <Link to="/hrms/payroll" className="hrms-quick-tile">
                <div className="hrms-quick-tile-head">
                  <HrmsIcon name="banknote" size={20} style={{ color: '#7c3aed' }} />
                  <span style={{ fontSize: '11px', color: '#7c3aed', fontWeight: 700 }}>Open Tab →</span>
                </div>
                <div className="hrms-quick-tile-title">Monthly Payroll Engine</div>
                <div className="hrms-quick-tile-sub">Review 30-day salary sheets, student admission incentives &amp; payslips.</div>
              </Link>
              <Link to="/hrms/leave" className="hrms-quick-tile">
                <div className="hrms-quick-tile-head">
                  <HrmsIcon name="calendar" size={20} style={{ color: '#ea580c' }} />
                  <span style={{ fontSize: '11px', color: '#ea580c', fontWeight: 700 }}>Open Tab →</span>
                </div>
                <div className="hrms-quick-tile-title">Leave Management</div>
                <div className="hrms-quick-tile-sub">Faculty leave approvals, sandwich rule penalties &amp; quota balances.</div>
              </Link>
            </div>
          </div>
        );
      })()}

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
            <ShiftManagement employees={activeStaff} />
          </div>
        )}

        {/* ── Module 6: Leave Management ── */}
        {activeTab === 'leave' && (
          <div className="hrms-tab-content">
            <LeaveManagement
              employees={employees}
              liveLeaves={liveLeaves}
            />
          </div>
        )}

        {/* ── HR Dashboard — workforce overview ── */}
        {activeTab === 'hrdashboard' && (
          <div className="hrms-tab-content">
            <HRDashboard
              employees={employees}
              attendance={attendance}
              approvals={approvals}
              liveLeaves={liveLeaves}
              positions={openPositions}
              candidates={candidates}
              payroll={payroll}
              loading={!employeesReady}
              onNavigate={(tab) => { setActiveTab(tab); closeNav(); }}
              onOpenProfile={(emp) => setSelectedProfileEmp(emp)}
            />
          </div>
        )}

        {/* ── Central employee database ── */}
        {/* Lifecycle stage (Probation → … → Relieved) is set per-employee from
            their profile modal (click Status or Edit/Profile in the table below),
            not from a single page-level tracker. */}
        {activeTab === 'employees' && (
          <div className="hrms-tab-content">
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

        {/* ── Organization Management ── */}
        {activeTab === 'organization' && (
          <div className="hrms-tab-content">
            <OrganizationManagement employees={activeStaff} />
          </div>
        )}

        {/* ── Module 7: Payroll Management ── */}
        {activeTab === 'payroll' && (
          <div className="hrms-tab-content">
            {/* the cycle explainer and the Refresh button belong to the sheet and payment steps; the list of past payments does not need them */}
            {payrollStage !== 'history' && payrollStage !== 'payslip' && (
            <div className="hrms-banner-info" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <span title="Net salary = Gross (Basic + HRA + Allowances + Bonus + Incentive + Overtime) minus Deductions (LOP + Tax + PF + Loan + Advance + Other)"><HrmsIcon name="lightbulb" size={18} className="hrms-banner-ic" /> <strong>{PAYROLL_CYCLE}:</strong> type changes in the boxes (late days, bonus, deductions), then check and pay. Net salary = earnings − deductions.</span>
              <button type="button" className="hrms-btn-sm btn-undo" disabled={refreshingPayroll} onClick={refreshPayrollNow} title="Re-check every employee's cycle window and incentives against today's date">
                <HrmsIcon name="lifecycle" size={13} /> {refreshingPayroll ? 'Refreshing…' : 'Refresh cycle & incentives'}
              </button>
            </div>
            )}
            {payrollStage !== 'history' && payrollStage !== 'payslip' && payroll.some((r) => r.aimsUnavailable && r.status !== 'Paid') && (
              <div role="alert" data-testid="aims-down-banner" style={{ margin: '8px 0', padding: '10px 12px', borderRadius: 8, background: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', fontSize: 13 }}>
                <strong>{AIMS_DOWN}</strong> for {payroll.filter((r) => r.aimsUnavailable && r.status !== 'Paid').map((r) => r.name).join(', ')}.
                {' '}Their incentive is not 0, it could not be read. Mark Paid is blocked for them until AIMS answers; press "Refresh cycle & incentives". Other staff can be paid.
              </div>
            )}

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
            {activeFlowStep && payrollStage !== 'sheet' && payrollStage !== 'history' && payrollStage !== 'payslip' && ( // the Payments & payslips card explains itself
              <div className="hrms-flow-banner">
                <HrmsIcon name="lightbulb" size={14} />
                <span><strong>{activeFlowStep.label}:</strong> {activeFlowStep.blurb}</span>
              </div>
            )}

            {/* ── Stage screens for Appraisals / Review / Approval / Payment ── */}
            {payrollStage === 'appraisals' && (
              <SalaryAppraisalSection
                payroll={payroll}
                employees={employees}
                onApplyAppraisal={handleApplyAppraisal}
                onRemoveAppraisals={handleRemoveAppraisals}
                onBackToPayroll={() => setPayrollStage('sheet')}
                calculateNetPay={calculateNetPay}
                grossEarningsOf={grossEarningsOf}
              />
            )}
            {payrollStage === 'appraisals' && (
              <SalaryPlanCard
                employees={employees}
                onSaved={(id, plan) => { setEmployees((prev) => prev.map((e) => (e.id === id ? { ...e, salaryPlan: plan } : e))); refreshPayrollQuietly(); }}
                onAddArrears={(empId, amount) => { // same save as typing it on the sheet; a Paid row is frozen
                  const row = payroll.find((r) => r.employeeId === empId);
                  if (!row || row.status === 'Paid') return false;
                  handlePayrollChange(row.id, 'customArrears', amount);
                  return true;
                }}
              />
            )}
            {(payrollStage === 'payslip' || payrollStage === 'history') && (
              <div className="hrms-mod-stack">
                <SalaryPaidHistory due={payroll.filter((r) => r.status !== 'Paid').map((r) => ({ id: r.id, name: r.name, employeeId: r.employeeId, net: calculateNetPay(r), cycle: r.cycleWindowLabel || '' }))}
                  onPay={(id) => { setPayrollStage('payment'); markPayrollPaid(id); }} onSavePaid={saveAllPaidPayslips} />
              </div>
            )}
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
                onOpenHistory={() => setPayrollStage('history')}
              />
            )}

            {/* ── Dashboard stage: the full payroll sheet ── */}
            {payrollStage !== 'review' && payrollStage !== 'approval' && payrollStage !== 'payment' && payrollStage !== 'history' && payrollStage !== 'appraisals' && (
            <>
              {/* Dynamic Salary Appraisal Quick Bar */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 14,
                  padding: '12px 18px',
                  background: '#F0FDF4',
                  border: '1.5px solid #86EFAC',
                  borderRadius: 10,
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 13.5, fontWeight: 800, color: '#166534', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <HrmsIcon name="trendUp" size={17} style={{ color: '#16A34A' }} /> Salary hikes:
                  </span>
                  <span
                    style={{
                      fontSize: 12,
                      color: '#065F46',
                      background: '#DCFCE7',
                      border: '1px solid #86EFAC',
                      padding: '2px 8px',
                      borderRadius: 12,
                      fontWeight: 700,
                    }}
                  >
                    {payroll.filter((r) => Number(r.appraisalPercentage || 0) > 0).length} of {payroll.length} Employees Appraised
                  </span>
                  <span style={{ fontSize: 12, color: '#4b5563' }}>
                    Set effective date & percentage hike (% hike) with live base/gross recalculation.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPayrollStage('appraisals')}
                  className="hrms-btn-sm"
                  style={{
                    background: '#047857',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    border: 'none',
                    padding: '7px 16px',
                    borderRadius: 6,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 12.5,
                    boxShadow: '0 1px 4px rgba(4, 120, 87, 0.25)',
                  }}
                >
                  <HrmsIcon name="trendUp" size={14} />
                  Give a hike →
                </button>
              </div>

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

              <div className="hrms-pay-cols-toggle" role="group" aria-label="Payroll sheet columns">
                <button type="button" className={`hrms-filter-btn ${payCols === 'summary' ? 'active' : ''}`} onClick={() => changePayCols('summary')}>Summary</button>
                <button type="button" className={`hrms-filter-btn ${payCols === 'all' ? 'active' : ''}`} onClick={() => changePayCols('all')} title="Every column, with the boxes for HRA, bonus, deductions and so on">All columns (edit)</button>
              </div>
              <div className="hrms-table-container hrms-table-flush hrms-pay-sheet">
                <table className={`hrms-table hrms-payroll-table${payCols === 'summary' ? ' hrms-pay-summary' : ''}`}>
                  <thead>
                    <tr>
                      <th>Emp ID</th>
                      <th>Employee Name</th>
                      <th>Dept</th>
                      <th>Basic Salary</th>
                      <th>Appraisal (% / Date)</th>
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
                    <th>Prof. Tax (PT)</th>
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
                    const { overtime: overtimePay, otHours, loanBalance } = breakdownOf(row);
                    const gross = grossEarningsOf(row);
                    const totalDed = totalDeductionsOf(row);
                    const net = calculateNetPay(row);
                    const draftVal = salaryDrafts[row.id];
                    const currentSalaryVal = draftVal !== undefined ? draftVal : (row.baseSalary != null ? row.baseSalary : '');
                    const isSalaryDirty = draftVal !== undefined && String(draftVal) !== String(row.baseSalary != null ? row.baseSalary : '');
                    const isSalarySaved = !!savedSalaryIds[row.id];
                    return (
                      <tr key={row.id}>
                        <td>
                          <code>{row.employeeId}</code>
                          {row.notInAims && !row.baseSalary && (
                            <span style={{ display: 'block', fontSize: 10, color: '#DC2626', fontWeight: 800 }}>
                              ⚠️ Salary not set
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
                              <span style={{ fontSize: 10, background: '#eaf1fa', color: '#083a7d', padding: '1px 5px', borderRadius: 4, fontWeight: 600 }}>
                                Dynamic Salary
                              </span>
                            ) : null}
                          </div>
                          {/* Salary cycle window */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 4, flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 10, color: '#4b5563', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                              📅 {row.cycleWindowLabel || (row.cycleStartDate && row.cycleEndDate ? `${row.cycleStartDate.slice(5)} – ${row.cycleEndDate.slice(5)}` : 'Salary cycle')}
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
                                <option key={d} value={d}>Anchor: {d}{ordinal(d)}</option>
                              ))}
                            </select>
                          </div>
                        </td>
                        <td><span className="hrms-dept-pill">{row.department}</span></td>
                        {/* Earnings: Basic Salary with Inline Save and Bidirectional Sync */}
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 125 }}>
                            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                              <span style={{ position: 'absolute', left: 7, fontSize: 11, color: '#6b7280', fontWeight: 700 }}>₹</span>
                              <input
                                type="number" step="any"
                                className="hrms-cell-input salary-input"
                                style={{
                                  paddingLeft: 19,
                                  width: '100%',
                                  fontWeight: 700,
                                  borderColor: isSalaryDirty ? '#0a4ca3' : row.baseSalary > 0 ? '#d1d5db' : '#FCA5A5',
                                  backgroundColor: isSalaryDirty ? '#eaf1fa' : row.baseSalary > 0 ? '#FFFFFF' : '#FFF1F2',
                                  boxShadow: isSalaryDirty ? '0 0 0 2px rgba(37, 99, 235, 0.2)' : 'none',
                                  transition: 'all 0.15s ease',
                                }}
                                placeholder="0"
                                value={currentSalaryVal}
                                readOnly={!!row.salaryChange} // a scheduled change sets this cycle's salary; it is edited in Appraisals
                                onChange={(e) => handleSalaryDraftChange(row.id, e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    handleCommitSalary(row.id);
                                  }
                                }}
                                title="Dynamic Salary — Enter base salary and click Save (or press Enter)"
                              />
                            </div>

                            {/* Inline Save / Cancel actions when salary is modified */}
                            {isSalaryDirty && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                <button
                                  type="button"
                                  onClick={() => handleCommitSalary(row.id)}
                                  style={{
                                    background: '#059669',
                                    color: '#FFFFFF',
                                    border: 'none',
                                    borderRadius: 4,
                                    padding: '2px 8px',
                                    fontSize: 10,
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 3,
                                    boxShadow: '0 1px 3px rgba(5, 150, 105, 0.3)',
                                  }}
                                  title="Save salary and recalculate appraisal immediately"
                                >
                                  ✓ Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCancelSalaryDraft(row.id)}
                                  style={{
                                    background: '#f3f4f6',
                                    color: '#6b7280',
                                    border: '1px solid #d1d5db',
                                    borderRadius: 4,
                                    padding: '2px 6px',
                                    fontSize: 10,
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                  }}
                                  title="Cancel changes"
                                >
                                  ✕
                                </button>
                                <span style={{ fontSize: 9, color: '#0a4ca3', fontWeight: 600 }}>
                                  Enter ↵
                                </span>
                              </div>
                            )}

                            {row.probation && (
                              <span data-testid="salary-probation" style={{ fontSize: 9.5, color: '#b45309', fontWeight: 700 }}>
                                Probation Rs {Number(row.baseSalary).toLocaleString('en-IN')} until {row.probation.until.split('-').reverse().join('/')}, then Rs {row.probation.then.toLocaleString('en-IN')}
                              </span>
                            )}
                            {row.salaryChange && (
                              <span data-testid="salary-scheduled" style={{ fontSize: 9.5, color: '#0a4ca3', fontWeight: 700 }}>
                                Scheduled from {row.salaryChange.from.split('-').reverse().join('/')} (Appraisals)
                              </span>
                            )}
                            {row.nextSalaryChange && (
                              <span data-testid="salary-next" style={{ fontSize: 9.5, color: '#6b7280', fontWeight: 600 }}>
                                Next: ₹{Number(row.nextSalaryChange.base).toLocaleString('en-IN')} from {row.nextSalaryChange.from.split('-').reverse().join('/')}
                              </span>
                            )}

                            {/* Saved confirmation feedback */}
                            {isSalarySaved && !isSalaryDirty && (
                              <span style={{ fontSize: 9.5, color: '#059669', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                                ✓ Saved & Synced
                              </span>
                            )}

                            {row.notInAims && !row.baseSalary && !isSalaryDirty && !isSalarySaved && (
                              <span style={{ fontSize: 9, color: '#DC2626', fontWeight: 700, lineHeight: 1 }}>
                                ⚠️ Type & Save
                              </span>
                            )}
                          </div>
                        </td>
                        {/* Dynamic Appraisal Column */}
                        <td>
                          {Number(row.appraisalPercentage || 0) > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 125 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span
                                  style={{
                                    background: '#D1FAE5',
                                    color: '#065F46',
                                    border: '1px solid #6EE7B7',
                                    padding: '2px 7px',
                                    borderRadius: 10,
                                    fontWeight: 800,
                                    fontSize: 11,
                                    lineHeight: 1.2,
                                  }}
                                >
                                  📈 +{row.appraisalPercentage}%
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setSelectedAppraisalRow(row)}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: '#0a4ca3',
                                    cursor: 'pointer',
                                    fontSize: 11,
                                    padding: 0,
                                    textDecoration: 'underline',
                                    fontWeight: 700,
                                  }}
                                  title="Edit appraisal details & base salary"
                                >
                                  Edit
                                </button>
                              </div>
                              <span style={{ fontSize: 10, color: '#4b5563', fontWeight: 600 }}>
                                📅 {row.appraisalDate || 'Effective'}
                              </span>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                                <span style={{ fontSize: 10.5, color: '#059669', fontWeight: 800 }}>
                                  +₹{getAppraisalIncrement(row).toLocaleString('en-IN')}
                                </span>
                                <span style={{ fontSize: 9.5, color: '#6b7280', fontWeight: 600 }}>
                                  (Total: ₹{getRevisedBaseSalary(row).toLocaleString('en-IN')})
                                </span>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setSelectedAppraisalRow(row)}
                              style={{
                                background: '#f9fafb',
                                border: '1px dashed #9ca3af',
                                color: '#4b5563',
                                borderRadius: 6,
                                fontSize: 11,
                                fontWeight: 700,
                                padding: '4px 8px',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                whiteSpace: 'nowrap',
                              }}
                              title="Grant dynamic salary appraisal"
                            >
                              + Grant Hike
                            </button>
                          )}
                          {Number(row.appraisalPercentage || 0) <= 0 && row.pendingHike && (
                            <div data-testid="pending-hike" style={{ marginTop: 4, fontSize: 11, fontWeight: 700, color: '#92400E', background: '#FEF3C7', borderRadius: 6, padding: '2px 6px', display: 'inline-block' }}
                              title="This hike starts on its date. It does not change this cycle's salary.">
                              ⏳ +{Number(row.pendingHike.pct).toFixed(2).replace(/\.?0+$/, '')}% from {String(row.pendingHike.from).split('-').reverse().join('/')}
                            </div>
                          )}
                        </td>
                        {/* Editable HRA */}
                        <td>
                          <input
                            type="number" step="any"
                            className="hrms-cell-input bonus-input"
                            value={row.customHra != null && row.customHra !== '' ? row.customHra : (c.hra != null && c.hra > 0 ? c.hra : '')}
                            placeholder="0"
                            onChange={(e) => handlePayrollChange(row.id, 'customHra', e.target.value)}
                            title="House Rent Allowance (HRA) — Dynamic client setting"
                            style={{ minWidth: 60 }}
                          />
                        </td>
                        {/* Editable Allowances */}
                        <td>
                          <input
                            type="number" step="any"
                            className="hrms-cell-input bonus-input"
                            value={row.customAllowances != null && row.customAllowances !== '' ? row.customAllowances : (c.allowances != null && c.allowances > 0 ? c.allowances : '')}
                            placeholder="0"
                            onChange={(e) => handlePayrollChange(row.id, 'customAllowances', e.target.value)}
                            title="Special / Other Allowances — Dynamic client setting"
                            style={{ minWidth: 60 }}
                          />
                        </td>
                        {/* Editable Bonuses */}
                        <td>
                          <input
                            type="number" step="any"
                            className="hrms-cell-input bonus-input"
                            value={row.customBonus}
                            onChange={(e) => handlePayrollChange(row.id, 'customBonus', e.target.value)}
                            title={row.unusedLeaveNote || 'Bonus'}
                            data-testid="bonus-input"
                          />
                        </td>
                        {/* Read-only Incentives — AIMS-verified, HR cannot type over it */}
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            {row.aimsUnavailable
                              ? <strong style={{ fontSize: 12, color: '#B91C1C' }} title="AIMS did not answer: the incentive could not be read">{AIMS_DOWN}</strong>
                              : <strong style={{ fontSize: 13 }}>₹{(row.customIncentive || 0).toLocaleString('en-IN')}</strong>}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedIncentiveStaff(row);
                                setIncentiveTab('cycle');
                              }}
                              style={{
                                background: (row.incentiveCount > 0 || row.allAimsIncentivesList?.length > 0) ? '#E0F2FE' : '#f3f4f6',
                                border: (row.incentiveCount > 0 || row.allAimsIncentivesList?.length > 0) ? '1px solid #BAE6FD' : '1px solid #e5e7eb',
                                color: (row.incentiveCount > 0 || row.allAimsIncentivesList?.length > 0) ? '#0369A1' : '#6b7280',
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
                              🎁 {row.cycleIncentiveCount || row.incentiveCount || 0} in AIMS 🔍
                            </button>
                            {row.runningCycleIncentiveCount > 0 && (() => {
                              const f = (k) => new Date(`${k}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
                              return (
                                <span style={{ fontSize: 10, color: '#6b7280' }}>
                                  {`Running cycle ${f(row.runningCycleStart)} – ${f(row.runningCycleEnd)} so far: ₹${(row.runningCycleIncentiveTotal || 0).toLocaleString('en-IN')} (${row.runningCycleIncentiveCount} admissions) · paid next cycle`}
                                </span>
                              );
                            })()}
                          </div>
                        </td>
                        <td>
                          ₹{overtimePay.toLocaleString('en-IN')}
                          <input
                            type="number" step="any"
                            className="hrms-cell-input"
                            value={row.overtimeHours ?? ''}
                            placeholder={row.autoOvertimeHours ? `${row.autoOvertimeHours} (attendance)` : '0'}
                            onChange={(e) => handlePayrollChange(row.id, 'overtimeHours', e.target.value)}
                            title={`Overtime hours to pay. Attendance shows ${row.autoOvertimeHours || 0}h beyond shift (suggestion only, not paid until you type it). x ${row.overtimeMultiplier || 1} multiplier`}
                            style={{ minWidth: 50 }}
                          />
                          <small className="hrms-ot-note">{otHours}h OT</small>
                        </td>
                        <td>
                          {row.daysPresent ?? '—'} / {row.workingDays ?? '—'}
                          <small className="hrms-ot-note" data-testid="cycle-note">{row.cycleWindowLabel}{row.cycleState === 'finished' ? ' · ended, pay this first' : row.cycleState === 'exit' ? ' · left the company: final pay, leaves the sheet once paid' : ''}</small>
                        </td>
                        <td><strong>₹{gross.toLocaleString('en-IN')}</strong></td>
                        {/* Deductions */}
                        {/* Editable LOP */}
                        <td>
                          <input
                            type="number" step="any"
                            className="hrms-cell-input deduction-input"
                            value={row.lopDeduction}
                            onChange={(e) => handlePayrollChange(row.id, 'lopDeduction', e.target.value)}
                          />
                          <small className="hrms-ot-note" data-testid="lop-note" title={(row.leaveCover || []).map((c) => c.date).join(', ')}>
                            {row.attendanceUnavailable ? 'Attendance not read: refresh' : row.noAttendance ? 'No attendance found: nothing cut, check' : row.lopManual ? 'Typed by HR' : row.partialCycle ? `${row.payableDays} payable day(s)` : `${row.absentDays || 0} absent, ${row.coveredDays || 0} from leave, ${row.lopDays || 0} cut`}
                          </small>
                          {row.lopManual && row.status !== 'Paid' && (
                            <button type="button" className="hrms-btn-sm btn-undo" data-testid="lop-auto" onClick={() => db.updatePayrollRecord(row.id, { lopManual: false, employeeId: row.employeeId, cycle: row.cycle || 'Current Cycle', ...cycleStamp(row) }).then(refreshPayrollQuietly).catch((e) => toast.error('Update Failed', e?.message || 'Try again.'))}>Use automatic</button>
                          )}
                          <button
                            type="button"
                            data-testid="wage-open"
                            onClick={() => setWageRowId(row.id)}
                            title="Per-day wage calculator for this employee"
                            style={{ display: 'block', marginTop: 4, background: 'none', border: 'none', padding: 0, color: '#0a4ca3', fontSize: 10.5, fontWeight: 700, cursor: 'pointer', textAlign: 'left', whiteSpace: 'nowrap' }}
                          >
                            🧮 ₹{wageOf(row).perDay.toLocaleString('en-IN', { maximumFractionDigits: 0 })}/day
                          </button>
                        </td>
                        {/* Editable Loans (EMI) */}
                        <td>
                          <input
                            type="number" step="any"
                            className="hrms-cell-input deduction-input"
                            value={row.customLoanEmi != null && row.customLoanEmi !== '' ? row.customLoanEmi : (c.loanEmi != null && c.loanEmi > 0 ? c.loanEmi : '')}
                            placeholder="0"
                            onChange={(e) => handlePayrollChange(row.id, 'customLoanEmi', e.target.value)}
                            title="Loan EMI — Dynamic client setting"
                            style={{ minWidth: 60 }}
                          />
                          {loanBalance != null && <small className="hrms-ot-note">Balance ₹{loanBalance.toLocaleString('en-IN')}</small>}
                          <button type="button" className="hrms-btn-sm btn-undo" style={{ fontSize: 10, padding: '1px 6px', marginTop: 2 }}
                            title="Total loan amount: EMI is then deducted until it is repaid"
                            onClick={() => setLoanRow(row)}>
                            {row.loan?.principal ? 'Edit loan' : 'Set loan'}
                          </button>
                        </td>
                        {/* Editable Salary Advance */}
                        <td>
                          <input
                            type="number" step="any"
                            className="hrms-cell-input deduction-input"
                            value={row.customAdvance != null && row.customAdvance !== '' ? row.customAdvance : (c.advanceRecovered != null && c.advanceRecovered > 0 ? c.advanceRecovered : '')}
                            placeholder="0"
                            onChange={(e) => handlePayrollChange(row.id, 'customAdvance', e.target.value)}
                            title="Salary Advance Recovery — Dynamic client setting"
                            style={{ minWidth: 60 }}
                          />
                        </td>
                        {/* Editable Tax (TDS) */}
                        <td>
                          <input
                            type="number" step="any"
                            className="hrms-cell-input deduction-input"
                            value={row.customTax != null && row.customTax !== '' ? row.customTax : ''}
                            placeholder="0"
                            onChange={(e) => handlePayrollChange(row.id, 'customTax', e.target.value)}
                            title="Tax (TDS) — Default ₹0. Dynamic client setting."
                            style={{ minWidth: 60 }}
                          />
                        </td>
                        {/* Editable Statutory (PF) */}
                        <td>
                          <input
                            type="number" step="any"
                            className="hrms-cell-input deduction-input"
                            value={row.customPf != null && row.customPf !== '' ? row.customPf : ''}
                            placeholder="0"
                            onChange={(e) => handlePayrollChange(row.id, 'customPf', e.target.value)}
                            title="Provident Fund (PF) — Default ₹0. Dynamic client setting."
                            style={{ minWidth: 60 }}
                          />
                        </td>
                        {/* Editable Prof. Tax (PT) */}
                        <td>
                          <input
                            type="number" step="any"
                            className="hrms-cell-input deduction-input"
                            value={row.customPt != null && row.customPt !== '' ? row.customPt : ''}
                            placeholder="0"
                            onChange={(e) => handlePayrollChange(row.id, 'customPt', e.target.value)}
                            title="Professional Tax (PT) — Default ₹0. Dynamic client setting."
                            style={{ minWidth: 60 }}
                          />
                        </td>
                        {/* Editable Other Deduction */}
                        <td>
                          <input
                            type="number" step="any"
                            className="hrms-cell-input deduction-input"
                            value={row.otherDeduction}
                            onChange={(e) => handlePayrollChange(row.id, 'otherDeduction', e.target.value)}
                            style={{ minWidth: 60 }}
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
                              onClick={() => setSelectedPayslip(getPayslipPayload(row))}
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
                            {row.paidEarlier && (
                              <button type="button" data-testid="undo-earlier" className="hrms-btn-sm btn-undo" title={`Paid for ${row.paidEarlier.cycleWindowLabel || 'the last cycle'}`} onClick={() => setUndoDialog({ id: row.id })}>Undo last payment</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="hrms-pay-total">
                    {Array.from({ length: 23 }, (_, i) => (
                      <td key={i}>
                        {i === 1 ? 'Cycle Grand Total' : i === 11 ? `₹${totalGross.toLocaleString('en-IN')}` : i === 19 ? `₹${totalDeductions.toLocaleString('en-IN')}` : i === 20 ? `₹${totalNet.toLocaleString('en-IN')}` : null}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              </table>
            </div>
            </>
            )}
          </div>
        )}

        {/* ── Expense Claims Module ── */}
        {activeTab === 'expenses' && (
          <div className="hrms-tab-content">
            <ExpenseModule employees={activeStaff} userRole="admin" />
          </div>
        )}

        {/* ── Module 10: Recruitment / ATS ── */}
        {activeTab === 'recruitment' && (
          <div className="hrms-tab-content">
            <RecruitmentModule section={hiringTab} onSection={openHiring} candidatesState={candidatesState} jobsState={jobsState} canHire={can('employees') || can('onboarding')} canSetSharedSettings={can('settings')} candidates={candidates} openPositions={openPositions} onStageChange={handleCandidateStageChange} onRatingChange={handleCandidateRatingChange} onAddCandidate={handleAddCandidate} onDeleteCandidate={access ? undefined : handleDeleteCandidate} isSuperAdmin={!access} />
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
            <OffboardingPipeline employees={employees} setEmployees={setEmployees} />
          </div>
        )}

        {/* ── Module 12: Employee Documents ── */}
        {activeTab === 'documents' && (
          <div className="hrms-tab-content">
            <EmployeeDocuments employees={activeStaff} />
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
            <HRHelpdesk employees={activeStaff} />
          </div>
        )}

        {/* ── Institute Asset Register ── */}
        {activeTab === 'assets' && (
          <div className="hrms-tab-content">
            <AssetManagement employees={employees} />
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

        {/* ── Module 17: Policy Rules & Settings ── */}
        {activeTab === 'settings' && (
          <div className="hrms-tab-content">
            <HrmsSettings />
            {!access && <UserAccess />}
            {!access && <AimsLoginLinks />}
            {!access && <ClientErrorLog />}
          </div>
        )}
        </Suspense>
      </main>

      {/* ── STUDENT INCENTIVES BREAKDOWN MODAL ── */}
      {selectedIncentiveStaff && (() => {
        const rawCycleList = selectedIncentiveStaff.aimsIncentivesList || [];
        const rawAllList = selectedIncentiveStaff.allAimsIncentivesList && selectedIncentiveStaff.allAimsIncentivesList.length > 0
          ? selectedIncentiveStaff.allAimsIncentivesList
          : rawCycleList;

        // Deduplicate uniquely by student id and sort descending by date (newest first)
        const dedupeAndSort = (arr) => {
          const seen = new Set();
          const unique = [];
          for (let idx = 0; idx < arr.length; idx++) {
            const item = arr[idx];
            const key = item.id || `${item.studentName}-${item.date}-${item.track}-${idx}`;
            if (!seen.has(key)) {
              seen.add(key);
              unique.push(item);
            }
          }
          return unique.sort((a, b) => {
            const da = a.date || a.rawDate || '';
            const db = b.date || b.rawDate || '';
            return String(db).localeCompare(String(da));
          });
        };

        const cycleList = dedupeAndSort(rawCycleList);
        const allList = dedupeAndSort(rawAllList);
        const activeList = incentiveTab === 'cycle' ? cycleList : allList;
        const activeTotal = activeList.reduce((sum, i) => sum + (i.amount || 0), 0);
        const cycleTotal = cycleList.reduce((sum, i) => sum + (i.amount || 0), 0);

        // Real AIMS Lifetime Metrics
        const lifetimeTotal = allList.reduce((sum, i) => sum + (i.amount || 0), 0);
        const regularCount = allList.filter(i => !i.track?.includes('Fast')).length;
        const fastTrackCount = allList.filter(i => i.track?.includes('Fast')).length;
        const reviewCount = allList.filter(i => (i.reviewBonus || 0) > 0 || i.googleReviewDone).length;

        // Incentive history: every past cycle (this counselor's own salary-day
        // window, one month back at a time) with which students landed in it.
        // Built from allList — no extra AIMS read, no stored snapshots needed,
        // since a student's enrollment date never changes once it's recorded.
        const fmtCycleDate = (d) => d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
        const historySalaryDay = salaryDayOf(selectedIncentiveStaff);
        const cycleCard = (c, isCurrent) => ({
          key: c.startKey,
          label: `${fmtCycleDate(c.start)} – ${fmtCycleDate(c.end)}`,
          items: c.items,
          total: c.total,
          isCurrent,
        });
        const historyCycles = Array.from({ length: 12 }, (_, i) => {
          const now = new Date();
          // day 15 of month -i: setMonth() on the 31st overflowed, skipping and repeating months
          const ref = new Date(now.getFullYear(), now.getMonth() - i, 15);
          return cycleCard(cycleForMonth(historySalaryDay, ref.getFullYear(), ref.getMonth(), allList), i === 0);
        }).filter((c) => !c.isCurrent && c.items.length > 0); // current cycle already has its own tab

        // One month picked: that calendar month, 1st to last day (how incentives are counted), even when it is empty or older than 12 months.
        const pickedCycle = calendarMonthInput(incentiveMonth, allList);
        const shownCycles = pickedCycle ? [cycleCard(pickedCycle, false)] : historyCycles;
        const pickedLabel = pickedCycle
          ? new Date(Number(incentiveMonth.slice(0, 4)), Number(incentiveMonth.slice(5)) - 1, 15).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
          : '';
        const thisMonth = new Date();
        const maxMonth = `${thisMonth.getFullYear()}-${String(thisMonth.getMonth() + 1).padStart(2, '0')}`;

        return (
          <div className="hrms-modal-overlay" onClick={() => setSelectedIncentiveStaff(null)}>
            <div className="hrms-modal-content hrms-inc-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '820px', maxHeight: '92vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', borderRadius: 14 }}>
              {/* Header */}
              <div className="hrms-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e5e7eb', padding: '16px 24px', background: '#FFFFFF' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#1f2937' }}>AIMS Live Counselor Incentives</h3>
                    <span style={{ fontSize: 10, fontWeight: 800, background: '#DCFCE7', color: '#15803D', padding: '2px 8px', borderRadius: 99, border: '1px solid #BBF7D0' }}>
                      🟢 Live AIMS Synchronized
                    </span>
                  </div>
                  <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#6b7280' }}>
                    <strong>{selectedIncentiveStaff.name}</strong> ({selectedIncentiveStaff.department || 'Counseling'}) • Cycle: {selectedIncentiveStaff.cycleStartDate || 'Cycle Start'} to {selectedIncentiveStaff.cycleEndDate || 'Cycle End'}
                  </p>
                </div>
                <button className="hrms-close-btn" onClick={() => setSelectedIncentiveStaff(null)} style={{ fontSize: 18, cursor: 'pointer', border: 'none', background: 'transparent' }}>✕</button>
              </div>

              {/* AIMS Lifetime Metric Bar (Exact 1:1 match with AIMS Counselor Card) */}
              <div className="hrms-inc-metrics" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10, padding: '14px 24px', background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                <div style={{ background: '#FFFFFF', padding: '10px 12px', borderRadius: 8, border: '1px solid #e5e7eb', textAlign: 'center' }}>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>Regular</span>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#1f2937', marginTop: 2 }}>{regularCount}</div>
                  <span style={{ fontSize: 9.5, color: '#9ca3af' }}>₹200 / student</span>
                </div>
                <div style={{ background: '#FFFFFF', padding: '10px 12px', borderRadius: 8, border: '1px solid #e5e7eb', textAlign: 'center' }}>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>Fast Track</span>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#B45309', marginTop: 2 }}>{fastTrackCount}</div>
                  <span style={{ fontSize: 9.5, color: '#9ca3af' }}>₹500 / student</span>
                </div>
                <div style={{ background: '#FFFFFF', padding: '10px 12px', borderRadius: 8, border: '1px solid #e5e7eb', textAlign: 'center' }}>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>Reviews</span>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#0369A1', marginTop: 2 }}>{reviewCount}</div>
                  <span style={{ fontSize: 9.5, color: '#9ca3af' }}>₹25 / review</span>
                </div>
                <div style={{ background: '#FFFFFF', padding: '10px 12px', borderRadius: 8, border: '1px solid #e5e7eb', textAlign: 'center' }}>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>This Cycle</span>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#0a4ca3', marginTop: 2 }}>₹{cycleTotal.toLocaleString('en-IN')}</div>
                  <span style={{ fontSize: 9.5, color: '#60A5FA' }}>{cycleList.length} students</span>
                </div>
                <div style={{ background: '#ECFDF5', padding: '10px 12px', borderRadius: 8, border: '1px solid #A7F3D0', textAlign: 'center' }}>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: '#047857', textTransform: 'uppercase' }}>Total Earned</span>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#065F46', marginTop: 2 }}>₹{lifetimeTotal.toLocaleString('en-IN')}</div>
                  <span style={{ fontSize: 9.5, color: '#059669' }}>{allList.length} lifetime</span>
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="hrms-inc-tabs" style={{ display: 'flex', gap: 8, padding: '10px 24px 0', borderBottom: '1px solid #e5e7eb', background: '#FFFFFF' }}>
                <button
                  type="button"
                  onClick={() => setIncentiveTab('cycle')}
                  style={{
                    padding: '8px 16px',
                    border: 'none',
                    borderBottom: incentiveTab === 'cycle' ? '2.5px solid #0a4ca3' : '2.5px solid transparent',
                    background: 'transparent',
                    fontWeight: 700,
                    fontSize: 13,
                    color: incentiveTab === 'cycle' ? '#0a4ca3' : '#6b7280',
                    cursor: 'pointer',
                  }}
                >
                  📅 This Cycle Window ({cycleList.length} Students • ₹{cycleTotal.toLocaleString('en-IN')})
                </button>
                <button
                  type="button"
                  onClick={() => setIncentiveTab('all')}
                  style={{
                    padding: '8px 16px',
                    border: 'none',
                    borderBottom: incentiveTab === 'all' ? '2.5px solid #0a4ca3' : '2.5px solid transparent',
                    background: 'transparent',
                    fontWeight: 700,
                    fontSize: 13,
                    color: incentiveTab === 'all' ? '#0a4ca3' : '#6b7280',
                    cursor: 'pointer',
                  }}
                >
                  🎓 All Enrollments ({allList.length} Students • ₹{lifetimeTotal.toLocaleString('en-IN')})
                </button>
                <button
                  type="button"
                  onClick={() => setIncentiveTab('history')}
                  style={{
                    padding: '8px 16px',
                    border: 'none',
                    borderBottom: incentiveTab === 'history' ? '2.5px solid #0a4ca3' : '2.5px solid transparent',
                    background: 'transparent',
                    fontWeight: 700,
                    fontSize: 13,
                    color: incentiveTab === 'history' ? '#0a4ca3' : '#6b7280',
                    cursor: 'pointer',
                  }}
                >
                  📜 Cycle History ({historyCycles.length} past cycle{historyCycles.length === 1 ? '' : 's'})
                </button>
              </div>

              {incentiveTab === 'history' ? (
                <div className="hrms-inc-body" style={{ padding: '16px 24px', overflowY: 'auto', flex: 1, background: '#FFFFFF' }}>
                  {!pickedCycle && (
                    <p style={{ fontSize: 12, color: '#6b7280', marginTop: 0, marginBottom: 14 }}>
                      Each cycle runs from day {historySalaryDay} of a month to day {historySalaryDay - 1 || 1} of the next — {selectedIncentiveStaff.name}'s own salary day, same window payroll applies incentives against.
                    </p>
                  )}
                  <div className="hrms-inc-month" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginBottom: 14, padding: '10px 12px', background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 8 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 700, color: '#374151' }}>
                      Show one month
                      <input type="month" data-testid="incentive-month" value={incentiveMonth} max={maxMonth} placeholder="YYYY-MM"
                        onChange={(e) => setIncentiveMonth(e.target.value)}
                        style={{ padding: '7px 10px', border: '1.5px solid #d1d5db', borderRadius: 6, fontSize: 13, minHeight: 36 }} />
                    </label>
                    {pickedCycle && (
                      <button type="button" data-testid="incentive-month-clear" className="hrms-btn-sm btn-undo" onClick={() => setIncentiveMonth('')}>Show all</button>
                    )}
                    <span data-testid="incentive-month-note" style={{ fontSize: 11.5, color: '#6b7280', flex: '1 1 220px' }}>
                      {pickedCycle
                        ? `${pickedLabel}: ${fmtCycleDate(pickedCycle.start)} – ${fmtCycleDate(pickedCycle.end)}.${pickedCycle.undated > 0 ? ` ${pickedCycle.undated} enrollment${pickedCycle.undated === 1 ? ' has' : 's have'} no date and cannot be placed in a month.` : ''}`
                        : 'Pick a month and year to see only that month, from the 1st to the last day.'}
                    </span>
                  </div>
                  {!pickedCycle && historyCycles.length === 0 && (
                    <p style={{ textAlign: 'center', color: '#9ca3af', padding: '32px 0' }}>No completed cycles with enrollments yet.</p>
                  )}
                  {shownCycles.map((cyc) => (
                    <div key={cyc.key} style={{ border: '1px solid #e5e7eb', borderRadius: 8, marginBottom: 12, overflow: 'hidden' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                        <strong style={{ fontSize: 12.5, color: '#1f2937' }}>📅 {cyc.label}</strong>
                        <span style={{ fontSize: 12.5, fontWeight: 700, color: '#059669' }}>{cyc.items.length} student{cyc.items.length === 1 ? '' : 's'} • ₹{cyc.total.toLocaleString('en-IN')}</span>
                      </div>
                      {cyc.items.length === 0 ? (
                        <p data-testid="incentive-month-empty" style={{ textAlign: 'center', color: '#9ca3af', padding: '18px 0', margin: 0, fontSize: 12.5 }}>No student enrollments in this month.</p>
                      ) : (
                      <table className="hrms-table hrms-inc-history" style={{ width: '100%', fontSize: 11.5 }}>
                        <thead>
                          <tr style={{ background: '#FFFFFF' }}>
                            <th style={{ textAlign: 'left' }}>Student Name</th>
                            <th style={{ textAlign: 'left' }}>Course & Track</th>
                            <th style={{ textAlign: 'center' }}>Date Enrolled</th>
                            <th style={{ textAlign: 'right' }}>Incentive</th>
                          </tr>
                        </thead>
                        <tbody>
                          {cyc.items.map((st, idx) => (
                            <tr key={st.id || idx}>
                              <td>{st.studentName || 'Student'}</td>
                              <td>{st.course} • {st.track}</td>
                              <td style={{ textAlign: 'center', color: '#4b5563' }}>{st.date || '—'}</td>
                              <td style={{ textAlign: 'right', fontWeight: 700, color: '#059669' }}>+₹{(st.amount || 0).toLocaleString('en-IN')}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
              <div className="hrms-inc-body" style={{ padding: '16px 24px', overflowY: 'auto', flex: 1, background: '#FFFFFF' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span style={{ fontSize: 12, color: '#6b7280', fontWeight: 600 }}>
                    Showing {activeList.length} enrolled student{activeList.length === 1 ? '' : 's'} (Sorted: Newest First)
                  </span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#1f2937' }}>
                    Selected Tab Subtotal: <span style={{ color: '#059669' }}>₹{activeTotal.toLocaleString('en-IN')}</span>
                  </span>
                </div>

                <table className="hrms-table hrms-inc-students" style={{ width: '100%', fontSize: 12 }}>
                  <thead>
                    <tr style={{ background: '#f9fafb' }}>
                      <th style={{ width: 40, textAlign: 'center' }}>#</th>
                      <th style={{ textAlign: 'left' }}>Student Name</th>
                      <th style={{ textAlign: 'left' }}>Course & Track</th>
                      <th style={{ textAlign: 'center' }}>Date Enrolled</th>
                      <th style={{ textAlign: 'right' }}>Incentive</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeList.length > 0 ? (
                      activeList.map((st, idx) => {
                        const initial = (st.studentName || 'S').trim().charAt(0).toUpperCase();
                        const isFast = st.track?.includes('Fast');
                        return (
                          <tr key={st.id || idx}>
                            <td style={{ textAlign: 'center', color: '#9ca3af', fontSize: 11 }}>{idx + 1}</td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <div style={{
                                  width: 28,
                                  height: 28,
                                  borderRadius: '50%',
                                  background: isFast ? '#FEF3C7' : '#eaf1fa',
                                  color: isFast ? '#B45309' : '#083a7d',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontWeight: 800,
                                  fontSize: 12,
                                  flexShrink: 0,
                                }}>
                                  {initial}
                                </div>
                                <div>
                                  <strong style={{ color: '#1f2937', display: 'block' }}>{st.studentName || 'Student'}</strong>
                                  {st.googleReviewDone && (
                                    <span style={{ fontSize: 9.5, color: '#D97706', fontWeight: 600 }}>⭐ Google Review</span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td>
                              <span style={{
                                padding: '3px 8px',
                                borderRadius: 4,
                                fontSize: 10.5,
                                fontWeight: 700,
                                background: isFast ? '#FEF3C7' : '#eaf1fa',
                                color: isFast ? '#B45309' : '#083a7d',
                                border: isFast ? '1px solid #FDE68A' : '1px solid #c5d8ee',
                              }}>
                                {st.course} • {st.track}
                              </span>
                            </td>
                            <td style={{ textAlign: 'center', color: '#4b5563', fontWeight: 600 }}>
                              {st.date || '—'}
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 800, color: '#059669', fontSize: 13 }}>
                              +₹{(st.amount || (isFast ? 500 : 200)).toLocaleString('en-IN')}
                              {st.reviewBonus > 0 && (
                                <small style={{ display: 'block', fontSize: 9.5, color: '#D97706', fontWeight: 600 }}>+₹25 Review</small>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', color: '#6b7280', padding: '36px 16px' }}>
                          <div style={{ fontSize: 24, marginBottom: 6 }}>🎓</div>
                          <div style={{ fontWeight: 700, fontSize: 13, color: '#374151' }}>
                            {incentiveTab === 'cycle'
                              ? `No student enrollments in this new salary cycle window yet (${selectedIncentiveStaff.cycleStartDate || 'Cycle Start'} to ${selectedIncentiveStaff.cycleEndDate || 'Cycle End'}).`
                              : 'No student enrollments found.'}
                          </div>
                          {incentiveTab === 'cycle' && allList.length > 0 && (
                            <div style={{ fontSize: 11.5, color: '#9ca3af', marginTop: 4 }}>
                              Previous cycle enrollments are safely recorded in <strong>All Enrollments</strong> (${allList.length} lifetime) and <strong>Cycle History</strong>.
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              )}

              {/* Modal Footer */}
              <div className="hrms-inc-foot" style={{ padding: '14px 24px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f9fafb' }}>
                <div style={{ fontSize: 12, color: '#6b7280' }}>
                  Payroll applying: <strong>₹{cycleTotal.toLocaleString('en-IN')}</strong> (Cycle window) • Lifetime total: <strong>₹{lifetimeTotal.toLocaleString('en-IN')}</strong>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="hrms-btn-sm"
                    style={{ background: '#0a4ca3', color: '#FFFFFF', fontWeight: 700, border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer' }}
                    onClick={() => {
                      handlePayrollChange(selectedIncentiveStaff.id, 'customIncentive', cycleTotal);
                      toast.success('Incentives Applied', `Applied ₹${cycleTotal.toLocaleString('en-IN')} cycle incentive to ${selectedIncentiveStaff.name}`);
                      setSelectedIncentiveStaff(null);
                    }}
                  >
                    Apply Cycle (₹{cycleTotal.toLocaleString('en-IN')}) to Payroll
                  </button>
                  <button
                    type="button"
                    className="hrms-btn-sm"
                    style={{ background: '#e5e7eb', color: '#374151', fontWeight: 700, border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer' }}
                    onClick={() => setSelectedIncentiveStaff(null)}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── PRINTABLE PAYSLIP MODAL (Form XIX Compliant) ── */}
      {selectedPayslip && (() => {
        // An unpaid row is a draft: rebuilt from the live row on every edit, with its amounts editable. A Paid one is frozen.
        const draft = selectedPayslip.status !== 'Paid' && payroll.find((r) => r.id === selectedPayslip.id && r.status !== 'Paid');
        return (
          <PayslipPrint
            payslipData={draft ? getPayslipPayload(draft) : selectedPayslip}
            onEdit={draft ? (field, value) => handlePayrollChange(draft.id, field, value) : undefined}
            onClose={() => setSelectedPayslip(null)}
          />
        );
      })()}

      {payDialog && (() => {
        const row = payroll.find((r) => r.id === payDialog.id);
        if (!row) return null;
        const emp = employees.find((e) => e.employeeId === row.employeeId);
        return <MarkPaidDialog row={row} netPay={calculateNetPay(row)} today={getTodayKey()} onCancel={() => setPayDialog(null)} onConfirm={(d) => confirmPayrollPaid(row.id, d)}
          mailTo={recipientEmail(emp)} maskedMailTo={maskEmail(recipientEmail(emp))} bankText={bankLine(emp || row)} />;
      })()}
      {mailResult && (
        <div className="hrms-modal-overlay" onClick={() => setMailResult(null)}>
          <div className="hrms-modal-content" data-testid="mail-result" role="alertdialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 400, padding: 20 }}>
            <h3 style={{ margin: '0 0 8px' }}>{mailResult.ok ? 'Payslip emailed' : 'Payslip not emailed'}</h3>
            <p style={{ margin: '0 0 12px', fontSize: 13 }}>{mailResult.ok ? `Payslip emailed to ${mailResult.name} (${mailResult.to}).` : `${mailResult.name}: ${mailResult.error}`}</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              {!mailResult.ok && <button type="button" className="hrms-btn-sm btn-pay" data-testid="mail-retry" onClick={() => { const r = mailResult.retry; setMailResult(null); r(); }}>Retry</button>}
              <button type="button" className="hrms-btn-sm btn-undo" data-testid="mail-close" onClick={() => setMailResult(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {undoDialog && (() => {
        const row = payroll.find((r) => r.id === undoDialog.id);
        if (!row) return null;
        return <PayrollPasswordDialog title={`Undo payment: ${row.name}`} body="The payslip and AIMS expense are removed and any leave used is given back." onCancel={() => setUndoDialog(null)} onConfirm={() => confirmUndoPayment(row.id)} />;
      })()}

      {loanRow && (
        <form className="hrms-modal-overlay" onClick={() => setLoanRow(null)}
          onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); saveLoan({ row: loanRow, principal: f.get('principal'), recovered: f.get('recovered') }); }}>
          <div className="hrms-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 360, padding: 20 }} data-testid="loan-dialog">
            <h3 style={{ margin: '0 0 4px' }}>Loan — {loanRow.name}</h3>
            <p className="hrms-cell-muted" style={{ margin: '0 0 12px' }}>Monthly EMI comes from the Loan EMI column and stops when the loan is repaid. 0 removes the loan.</p>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Total loan amount (₹)</label>
            <input name="principal" type="number" min="0" required className="hrms-cell-input" style={{ width: '100%', marginBottom: 10 }} defaultValue={loanRow.loan?.principal ?? ''} />
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Already repaid (₹)</label>
            <input name="recovered" type="number" min="0" className="hrms-cell-input" style={{ width: '100%', marginBottom: 12 }} defaultValue={loanRow.loan?.recovered ?? 0} />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="hrms-btn-sm btn-undo" onClick={() => setLoanRow(null)}>Cancel</button>
              <button type="submit" className="hrms-btn-sm btn-pay">Save loan</button>
            </div>
          </div>
        </form>
      )}

      {/* ── DYNAMIC APPRAISAL MODAL ── */}
      {selectedAppraisalRow && (
        <AppraisalModal
          row={selectedAppraisalRow}
          onClose={() => setSelectedAppraisalRow(null)}
          onApplyAppraisal={handleApplyAppraisal}
          onRemoveAppraisals={handleRemoveAppraisals}
        />
      )}

      {/* ── PER-DAY WAGE CALCULATOR ── */}
      {(() => {
        const wageRow = wageRowId ? payroll.find((r) => r.id === wageRowId) : null;
        if (!wageRow) return null;
        return (
          <WageCalculatorModal
            key={wageRow.id}
            row={wageRow}
            amounts={wageAmountsOf(wageRow)}
            fallbackDays={wageFallbackDays}
            onSave={(patch) => saveWageSetup(wageRow, patch)}
            onApplyLop={(amount) => handlePayrollChange(wageRow.id, 'lopDeduction', amount)}
            onClose={() => setWageRowId(null)}
          />
        );
      })()}

      {/* ── ASSET REGISTRATION MODAL ── */}
      {isAssetModalOpen && (
        <div className="hrms-modal-overlay" onClick={() => setIsAssetModalOpen(false)}>
          <div className="hrms-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '540px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>Register Institute Asset</h3>
              <button
                type="button"
                onClick={() => setIsAssetModalOpen(false)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '18px', color: '#6b7280' }}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateAsset}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                  Asset / Equipment Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dell Latitude 5430 or Audio Pod Microphone"
                  value={newAssetForm.name}
                  onChange={(e) => setNewAssetForm({ ...newAssetForm, name: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px', boxSizing: 'border-box' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                    Category
                  </label>
                  <select
                    value={newAssetForm.category}
                    onChange={(e) => setNewAssetForm({ ...newAssetForm, category: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px', boxSizing: 'border-box' }}
                  >
                    <option value="Hardware">Hardware / Laptops</option>
                    <option value="Peripherals">Peripherals / A/V</option>
                    <option value="Facilities">Facilities / Campus</option>
                    <option value="Pedagogy">Pedagogy / Books</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                    Value (₹ INR)
                  </label>
                  <input
                    type="number" step="any"
                    placeholder="e.g. 45000"
                    value={newAssetForm.cost}
                    onChange={(e) => setNewAssetForm({ ...newAssetForm, cost: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px', boxSizing: 'border-box' }}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                    Assigned Custodian
                  </label>
                  <select
                    value={newAssetForm.assignedTo}
                    onChange={(e) => setNewAssetForm({ ...newAssetForm, assignedTo: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px', boxSizing: 'border-box' }}
                  >
                    <option value="">Unassigned (Office Pool)</option>
                    {activeStaff.map(e => (
                      <option key={e.id || e.employeeId} value={e.name}>
                        {e.name} ({e.employeeId})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                    Initial Condition
                  </label>
                  <select
                    value={newAssetForm.condition}
                    onChange={(e) => setNewAssetForm({ ...newAssetForm, condition: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px', boxSizing: 'border-box' }}
                  >
                    <option value="Good (Working)">Good (Working)</option>
                    <option value="Brand New">Brand New</option>
                    <option value="Under Maintenance">Under Maintenance</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button
                  type="button"
                  className="hrms-btn-sm"
                  onClick={() => setIsAssetModalOpen(false)}
                  style={{ padding: '8px 16px' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="hrms-btn-sm btn-pay"
                  disabled={isSubmittingAsset}
                  style={{ padding: '8px 20px', fontWeight: 700, opacity: isSubmittingAsset ? 0.7 : 1, cursor: isSubmittingAsset ? 'not-allowed' : 'pointer' }}
                >
                  {isSubmittingAsset ? 'Saving...' : 'Save Asset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Direct Employee Profile Modal (from Dashboard / Manage) ── */}
      {selectedProfileEmp && (
        <EmployeeProfile
          employee={selectedProfileEmp}
          onClose={() => setSelectedProfileEmp(null)}
          onStageChange={(id, updates) => {
            handleLifecycleChange(id, updates);
            setSelectedProfileEmp(prev => prev ? { ...prev, ...updates } : null);
          }}
          onUpdateEmployee={(updated, patch) => {
            setEmployees(prev => {
              const next = prev.map(e => (e.id === updated.id || e.employeeId === updated.employeeId) ? updated : e);
              try {
                const raw = sessionStorage.getItem('ambrits_hrms_ui_employee_overrides');
                const existing = raw ? JSON.parse(raw) : {};
                existing[updated.id || updated.employeeId] = { ...(existing[updated.id || updated.employeeId] || {}), ...updated };
                sessionStorage.setItem('ambrits_hrms_ui_employee_overrides', JSON.stringify(existing));
              } catch (_) {}
              return next;
            });
            setSelectedProfileEmp(null);
            if (typeof db.updateEmployee === 'function') {
              // Patch only when given: writing the whole merged record re-saves stale leaveBalance / AIMS baseSalary.
              db.updateEmployee(updated.id || updated.employeeId, patch || updated)
                .then(() => toast.success('Profile Saved', `${updated.name} updated successfully`))
                .catch(err => toast.error('Save Failed', err?.message));
            }
          }}
        />
      )}

      {/* ── Emergency Biometric Fallback Confirmation Safeguard Modal ── */}
      {showEmergencyConfirmModal && (
        <div className="hrms-emergency-modal-overlay" onClick={() => setShowEmergencyConfirmModal(false)}>
          <div className="hrms-emergency-modal-card" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
              <div style={{ width: 44, height: 44, borderRadius: '50%', background: settings.allowManualWebPunch ? '#fee2e2' : '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>
                {settings.allowManualWebPunch ? '🛡️' : '⚠️'}
              </div>
              <div>
                <h3 className="hrms-emergency-modal-title" style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#1f2937' }}>
                  {settings.allowManualWebPunch ? 'Revert to Strict Hardware Attendance?' : 'Enable Emergency Web Clock-in Override?'}
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: 12, color: '#6b7280' }}>
                  Institute Biometric Access Control Safeguard
                </p>
              </div>
            </div>

            <p style={{ fontSize: 13, color: '#374151', lineHeight: 1.5, margin: '0 0 20px' }}>
              {settings.allowManualWebPunch
                ? 'Switching back to Normal Hardware Attendance will enforce strict biometric machine scanning on the Hikvision terminal. Manual web clock-in/out buttons will be disabled for all faculty & staff.'
                : 'Enabling Emergency Web Mode allows faculty and counselors to clock in/out using browser buttons. Use this only during biometric machine outages, power failures, or LAN interruptions.'}
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="hrms-btn-sm"
                onClick={() => setShowEmergencyConfirmModal(false)}
                style={{ padding: '8px 16px' }}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`hrms-btn-sm ${settings.allowManualWebPunch ? 'btn-primary' : 'btn-danger'}`}
                onClick={handleConfirmToggleEmergencyPunch}
                style={{ padding: '8px 18px', fontWeight: 700 }}
              >
                {settings.allowManualWebPunch ? 'Confirm Hardware Mode' : 'Activate Emergency Override'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
