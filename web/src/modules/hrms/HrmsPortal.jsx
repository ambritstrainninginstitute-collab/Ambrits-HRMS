import React, { useState, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { HrmsConfigProvider, useHrmsConfig } from './config/HrmsConfig';
import { formatINR } from './config/hrmsDefaults';

// Smart State Hooks
import { useDashboard } from './hooks/useDashboard';
import { useEmployees } from './hooks/useEmployees';
import { usePayroll } from './hooks/usePayroll';
import { useCandidates } from './hooks/useCandidates';
import { useAssets } from './hooks/useAssets';
import { useLifecycle } from './hooks/useLifecycle';
import { useOnboarding } from './hooks/useOnboarding';
import { useInternalForms } from './hooks/useInternalForms';

// Domain Services
import { createEmergencyPunch } from './services/HrmsEngine';

// Presentational & Lifecycle Components
import DirectoryPage from './components/directory/DirectoryPage';
import PayrollTable from './components/payroll/PayrollTable';
import PayslipPrint from './components/payroll/PayslipPrint';
import KanbanBoard from './components/recruitment/KanbanBoard';
import KycChecklist from './components/lifecycle/KycChecklist';
import ExitChecklist from './components/lifecycle/ExitChecklist';
import LeaveApplyModal from './components/leave/LeaveApplyModal';
import InternalFormsModal from './components/forms/InternalFormsModal';

import HrmsSettings from './components/settings/HrmsSettings';
import { ScenarioSwitcher } from './dev/ScenarioSwitcher';

import './HrmsPortal.css';

const TabIcon = ({ id }) => {
  const p = { width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" };
  switch (id) {
    case 'dashboard':
      return <svg {...p}><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>;
    case 'employees':
      return <svg {...p}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
    case 'payroll':
      return <svg {...p}><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>;
    case 'recruitment':
      return <svg {...p}><circle cx="12" cy="12" r="10"/><path d="m4.93 4.93 4.24 4.24"/><path d="m14.83 9.17 4.24-4.24"/><path d="m14.83 14.83 4.24 4.24"/><path d="m9.17 14.83-4.24 4.24"/></svg>;
    case 'onboarding':
      return <svg {...p}><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>;
    case 'lifecycle':
      return <svg {...p}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 14 14"/></svg>;
    case 'assets':
      return <svg {...p}><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>;
    case 'operations':
    case 'my-requests':
      return <svg {...p}><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>;
    case 'my-payslip':
      return <svg {...p}><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6"/><path d="M16 12h-6"/><path d="M16 16h-4"/></svg>;
    case 'settings':
    default:
      return <svg {...p}><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>;
  }
};

const ADMIN_TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'employees', label: 'Faculty & Staff' },
  { id: 'payroll', label: 'Payroll Management' },
  { id: 'recruitment', label: 'Recruitment & ATS' },
  { id: 'onboarding', label: 'Faculty Onboarding' },
  { id: 'lifecycle', label: 'Notice & Exit Clearance' },
  { id: 'assets', label: 'Institute Assets' },
  { id: 'operations', label: 'Internal Requests' },
  { id: 'settings', label: 'Rules & Policies' },
];

const FACULTY_TABS = [
  { id: 'dashboard', label: 'My Attendance & Leaves' },
  { id: 'employees', label: 'Faculty Directory' },
  { id: 'my-payslip', label: 'My Salary Slip' },
  { id: 'my-requests', label: 'My HR Requests' },
  { id: 'assets', label: 'My Assigned Assets' },
];

function HrmsContent() {
  const { user, profile, logout } = useAuth();

  const isActualAdmin = useMemo(() => {
    if (!user) return true; // dev fallback
    const email = (user.email || '').toLowerCase().trim();
    return profile?.role === 'admin' ||
           profile?.role === 'super_admin' ||
           email === 'ambritstraininghub@gmail.com' ||
           email === 'ambritstrainninginstitute@gmail.com';
  }, [user, profile]);

  const [persona, setPersona] = useState(() => isActualAdmin ? 'admin' : 'faculty');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPayslip, setSelectedPayslip] = useState(null);
  const [selectedNewHire, setSelectedNewHire] = useState(null);
  const [scenarioPatch, setScenarioPatch] = useState(null);

  // New Modals & Punch states
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [isFormsModalOpen, setIsFormsModalOpen] = useState(false);
  const [emergencyPunchNotice, setEmergencyPunchNotice] = useState(null);
  const [leaveToast, setLeaveToast] = useState(null);
  const [aimsSyncToast, setAimsSyncToast] = useState(null);

  const { config, save: saveConfig } = useHrmsConfig();
  const { kpis, departmentCounts, recentActivities, upcomingEvents } = useDashboard();
  const { employees, loading: empLoading, addEmployee, updateEmployee, blacklistEmployee, applyLeave } = useEmployees();
  const {
    records: payrollRecords,
    activeStep: payrollStep,
    setActiveStep: setPayrollStep,
    calculateNetPay,
    departmentSummary,
    totals: payrollTotals,
    aimsIncentives,
    updateField,
    markPaid,
    approveAll,
    exportNeftBatch,
    addPayrollRecord,
    recordLeaveDeduction,
    recordAssetPenalty,
    syncToAims,
    syncAllToAims,
    aimsExpenses,
    isSyncingAims,
  } = usePayroll();
  const { candidates, updateStage, hireCandidate, funnel } = useCandidates();
  const { assets } = useAssets();
  const { kycItems, exitItems, toggleKyc, toggleExit } = useLifecycle();
  const { newHires } = useOnboarding();
  const { requests: internalTickets, submitRequest: submitInternalTicket, updateRequestStatus } = useInternalForms();

  const activeNoticeEmp = employees.find(e => e.status === 'Notice Period') || employees[0];
  const displayPayrollRecords = scenarioPatch ? scenarioPatch(payrollRecords) : payrollRecords;

  const navTabs = persona === 'admin' ? ADMIN_TABS : FACULTY_TABS;
  const q = searchQuery.toLowerCase().trim();

  // Current faculty member for ESS view — matches logged-in user or defaults to first staff
  const currentFaculty = useMemo(() => {
    if (user?.email) {
      const emailLower = user.email.toLowerCase().trim();
      const match = employees.find(e => (e.email || '').toLowerCase().trim() === emailLower);
      if (match) return match;
    }
    return employees.find(e => e.employeeId === 'AMB-01') || employees[0] || {};
  }, [employees, user]);

  // Universal Filtered Lists across modules
  const filteredEmployees = useMemo(() => {
    if (!q) return employees;
    return employees.filter(e =>
      e.name?.toLowerCase().includes(q) ||
      e.department?.toLowerCase().includes(q) ||
      e.role?.toLowerCase().includes(q) ||
      e.employeeId?.toLowerCase().includes(q) ||
      (q.includes('leave') && `${(e.leaveBalance?.casual || 0) + (e.leaveBalance?.sick || 0)}`.includes(q.replace(/\D/g, '')))
    );
  }, [employees, q]);

  const filteredPayroll = useMemo(() => {
    if (!q) return displayPayrollRecords;
    return displayPayrollRecords.filter(r =>
      r.name?.toLowerCase().includes(q) ||
      r.employeeId?.toLowerCase().includes(q) ||
      r.department?.toLowerCase().includes(q) ||
      r.status?.toLowerCase().includes(q)
    );
  }, [displayPayrollRecords, q]);

  const filteredAssets = useMemo(() => {
    const baseList = persona === 'faculty'
      ? assets.filter(a => a.assignedTo?.toLowerCase().includes(currentFaculty.name?.toLowerCase()) || a.assignedTo?.includes(currentFaculty.employeeId || 'AMB-01'))
      : assets;
    if (!q) return baseList;
    return baseList.filter(a =>
      a.name?.toLowerCase().includes(q) ||
      a.assignedTo?.toLowerCase().includes(q) ||
      a.serialNumber?.toLowerCase().includes(q)
    );
  }, [assets, q, persona, currentFaculty]);

  const filteredCandidates = useMemo(() => {
    if (!q) return candidates;
    return candidates.filter(c =>
      c.name?.toLowerCase().includes(q) ||
      c.position?.toLowerCase().includes(q) ||
      c.status?.toLowerCase().includes(q)
    );
  }, [candidates, q]);

  const facultyPayrollRow = useMemo(() => {
    if (currentFaculty?.employeeId) {
      const match = displayPayrollRecords.find(r => r.employeeId === currentFaculty.employeeId);
      if (match) return match;
    }
    return displayPayrollRecords.find(r => r.employeeId === 'AMB-01') || displayPayrollRecords[0];
  }, [displayPayrollRecords, currentFaculty]);

  // Handlers for dynamic domain actions
  const handleEmergencyPunch = (type) => {
    try {
      const punch = createEmergencyPunch({
        employeeId: currentFaculty.employeeId,
        type,
        allowManualPunch: config.calendarPolicy?.allowManualWebPunch,
      });
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setEmergencyPunchNotice({
        type: 'success',
        msg: `${type === 'clock_in' ? 'Clock In' : 'Clock Out'} confirmed at ${timeStr} (Tagged: manual_admin_override).`,
      });
      setTimeout(() => setEmergencyPunchNotice(null), 6000);
    } catch (err) {
      setEmergencyPunchNotice({ type: 'error', msg: err.message });
      setTimeout(() => setEmergencyPunchNotice(null), 6000);
    }
  };

  const handleLeaveApplied = (leaveData) => {
    const unpaid = applyLeave(currentFaculty.id, {
      leaveType: leaveData.leaveType,
      days: leaveData.totalDeductionDays,
      isSandwich: leaveData.isSandwich,
    });

    // Cross-Module State Sync: propagate unpaid deduction days into active cycle payroll
    if (unpaid > 0) {
recordLeaveDeduction(currentFaculty.employeeId, unpaid);
    }

    setLeaveToast(
      `Leave application submitted for ${leaveData.requestedDays} day(s). ` +
      (leaveData.isSandwich ? `Weekend Sandwich Rule applied: ${leaveData.totalDeductionDays} days total deduction.` : 'Status: Approved.') +
      (unpaid > 0 ? ` (${unpaid} days reflected as LOP in payroll)` : '')
    );
    setTimeout(() => setLeaveToast(null), 7000);
  };

  const handleCandidateStageChange = (candId, newStage) => {
    if (newStage === 'HIRE_ACTION') {
      const cand = candidates.find(c => c.id === candId);
      const res = hireCandidate(candId, employees, (newEmp) => {
        addEmployee(newEmp);

        // Cross-Module State Sync: automatically provision active cycle payroll entry
        addPayrollRecord({
          id: `pay-${Date.now()}`,
          employeeId: newEmp.employeeId,
          name: newEmp.name,
          role: newEmp.role,
          department: newEmp.department,
          cycle: config.currentCycle || 'August 2026',
          baseSalary: newEmp.baseSalary,
          daysPresent: 0,
          absentDays: 0,
          leavesTaken: 0,
          lopDeduction: 0,
          otherDeduction: 0,
          customBonus: 0,
          customIncentive: 0,
          status: 'Draft',
          employeeStatus: 'Probation',
          isMidMonthJoiner: true,
          payableDays: 0,
        });
      });

      if (!res.success) {
        alert(res.error);
      }
    } else {
      updateStage(candId, newStage);
    }
  };

  const handleAddEmployee = (empData) => {
    const newEmp = addEmployee(empData);
    addPayrollRecord({
      id: `pay-${Date.now()}`,
      employeeId: newEmp.employeeId,
      name: newEmp.name,
      role: newEmp.role,
      department: newEmp.department,
      cycle: config.currentCycle || 'August 2026',
      baseSalary: newEmp.baseSalary,
      daysPresent: 26,
      absentDays: 0,
      leavesTaken: 0,
      lopDeduction: 0,
      otherDeduction: 0,
      customBonus: 0,
      customIncentive: 0,
      status: 'Draft',
      employeeStatus: newEmp.status || 'Active',
      isMidMonthJoiner: false,
      payableDays: 26,
    });
  };

  const handleChargeAssetLoss = (asset) => {
    const custodian = asset.assignedTo || 'Habiba Sultana';
    const cost = Number(asset.cost) || 5000;
    const ok = window.confirm(
      `Statutory Asset Penalty Action:\n\n` +
      `Asset: ${asset.name} (Value: ${formatINR(cost)})\n` +
      `Assigned Custodian: ${custodian}\n\n` +
      `This will inject ${formatINR(cost)} into ${custodian}'s monthly deductions.\n` +
      `Payment of Wages Act Sec 7(3) statutory 50% cap will automatically protect net salary floor.\n\n` +
      `Confirm deduction injection?`
    );
    if (!ok) return;

    recordAssetPenalty(custodian, cost);
    alert(
      `Asset penalty of ${formatINR(cost)} injected into ${custodian}'s payroll ledger.\n` +
      `The net pay will automatically clamp at the statutory 50% threshold.`
    );
  };

  const handleSyncAllAims = async () => {
    const ok = window.confirm(
      "Confirm AIMS Expenses Push:\n\n" +
      "Push reconciled payroll totals into AIMS (ambrits-training-hub) 'expenses' collection?\n\n" +
      "Click OK to proceed or Cancel to abort."
    );
    if (!ok) return;

    try {
      const res = await syncAllToAims();
      const failed = res?.filter(r => !r.success) || [];
      if (failed.length > 0) {
        setAimsSyncToast(`AIMS push blocked: ${failed[0]?.error || 'Insufficient permissions on AIMS database'}. No production records modified.`);
      } else {
        setAimsSyncToast(`Successfully synchronized ${res?.length || 0} salary records.`);
      }
      setTimeout(() => setAimsSyncToast(null), 6000);
    } catch (err) {
      setAimsSyncToast(`AIMS Sync failed: ${err.message || err}`);
      setTimeout(() => setAimsSyncToast(null), 6000);
    }
  };

  return (
    <div className="hrms-container">
      {/* ── Left SaaS Sidebar ── */}
      <aside className="hrms-sidebar">
        <div className="hrms-brand">
          <div className="hrms-logo-box">AH</div>
          <div>
            <h2 className="hrms-brand-title">AMBRITS HRMS</h2>
            <span className="hrms-brand-badge">{persona === 'admin' ? 'Enterprise v2.0' : 'Faculty Portal'}</span>
          </div>
        </div>

        <nav className="hrms-nav">
          {navTabs.map(tab => (
            <button
              key={tab.id}
              className={`hrms-nav-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => {
                setActiveTab(tab.id);
                if (tab.id === 'my-payslip' && facultyPayrollRow) {
                  setSelectedPayslip(facultyPayrollRow);
                }
              }}
            >
              <span className="hrms-nav-icon" style={{ display: 'inline-flex', alignItems: 'center' }}>
                <TabIcon id={tab.id} />
              </span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>

        {/* Live Cloud Sync & Institute Status */}
        <div className="hrms-sidebar-footer" style={{ borderTop: '1px solid #1e293b', paddingTop: '12px', marginTop: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#22c55e' }}></div>
            <span style={{ fontSize: '11px', fontWeight: 600, color: '#e2e8f0' }}>AIMS Pipeline: Connected</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#38bdf8' }}></div>
            <span style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8' }}>Biometric Sync: Live</span>
          </div>
          <small style={{ color: '#64748b', fontSize: '10px' }}>Ambrits Institute • {config.currency} ({config.currencySymbol})</small>
        </div>
      </aside>

      {/* ── Main Content Canvas ── */}
      <main className="hrms-main">
        {/* Top Header Bar */}
        <header className="hrms-header">
          <div className="hrms-search-bar" style={{ display: 'flex', alignItems: 'center', background: '#f1f5f9', borderRadius: '6px', padding: '6px 12px', width: '340px' }}>
            <span style={{ marginRight: '8px', color: '#64748b', display: 'inline-flex', alignItems: 'center' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/></svg>
            </span>
            <input
              type="text"
              placeholder="Search faculty, leaves, payroll, assets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '13px' }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                style={{ border: 'none', background: 'transparent', color: '#94a3b8', cursor: 'pointer', fontSize: '12px' }}
              >
                ✕
              </button>
            )}
          </div>

          <div className="hrms-header-actions" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            {/* Persona Switcher Toggle (Admin vs Faculty) */}
            {isActualAdmin && (
              <div style={{ display: 'flex', background: '#f1f5f9', borderRadius: '6px', padding: '2px', border: '1px solid #e2e8f0' }}>
                <button
                  onClick={() => { setPersona('admin'); setActiveTab('dashboard'); }}
                  style={{
                    padding: '5px 12px', borderRadius: '4px', border: 'none',
                    background: persona === 'admin' ? '#0f172a' : 'transparent',
                    color: persona === 'admin' ? '#fff' : '#64748b',
                    fontSize: '11.5px', fontWeight: 700, cursor: 'pointer', transition: 'all 0.15s'
                  }}
                >
                  Admin Console
                </button>
                <button
                  onClick={() => { setPersona('faculty'); setActiveTab('dashboard'); }}
                  style={{
                    padding: '5px 12px', borderRadius: '4px', border: 'none',
                    background: persona === 'faculty' ? '#2563eb' : 'transparent',
                    color: persona === 'faculty' ? '#fff' : '#64748b',
                    fontSize: '11.5px', fontWeight: 700, cursor: 'pointer', transition: 'all 0.15s'
                  }}
                >
                  Faculty Portal
                </button>
              </div>
            )}

            {/* Authenticated User Profile & Sign Out */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a' }}>
                  {user?.displayName || (persona === 'admin' ? 'Hakim Sir' : currentFaculty.name)}
                </div>
                <div style={{ fontSize: '10.5px', color: '#64748b' }}>
                  {user?.email || (persona === 'admin' ? 'Managing Director' : currentFaculty.role)}
                </div>
              </div>
              <div style={{
                width: '32px', height: '32px', borderRadius: '50%',
                background: persona === 'admin' ? '#0f172a' : '#2563eb',
                color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '12px'
              }}>
                {(user?.email?.[0] || 'A').toUpperCase()}
              </div>
              <button
                onClick={() => logout && logout()}
                title="Sign out of Ambrits HRMS"
                style={{
                  background: '#fff', border: '1px solid #cbd5e1', borderRadius: '6px',
                  padding: '5px 10px', fontSize: '11px', fontWeight: 600, color: '#475569', cursor: 'pointer'
                }}
              >
                Sign Out
              </button>
            </div>
          </div>
        </header>

        {/* Tab Views */}
        <div className="hrms-content" style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>

          {/* 1. DASHBOARD */}
          {activeTab === 'dashboard' && (
            persona === 'faculty' ? (
              <div>
                <div style={{ marginBottom: '20px' }}>
                  <h1 style={{ fontSize: '22px', fontWeight: 700, margin: '0 0 4px 0' }}>
                    Welcome back, {currentFaculty.name}!
                  </h1>
                  <p style={{ color: '#64748b', margin: 0 }}>
                    {currentFaculty.role} • {currentFaculty.department} ({currentFaculty.employeeId})
                  </p>
                </div>

                {/* Emergency Attendance Biometric Fallback Banner (AT-01 / AT-02 / AT-03) */}
                {config.calendarPolicy?.allowManualWebPunch ? (
                  <div style={{
                    background: '#fffbeb', border: '1.5px solid #f59e0b', borderRadius: '8px',
                    padding: '16px 20px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                  }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span style={{ color: '#d97706', display: 'inline-flex', alignItems: 'center' }}>
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                        </span>
                        <strong style={{ color: '#92400e', fontSize: '14px' }}>
                          Emergency Web Punch Authorized (Biometric Fallback Mode)
                        </strong>
                      </div>
                      <p style={{ margin: 0, fontSize: '12px', color: '#78350f' }}>
                        Biometric terminal offline / admin override active. Web punch allowed for faculty. All entries tagged <code>manual_admin_override</code>.
                      </p>
                      {emergencyPunchNotice && (
                        <div style={{
                          marginTop: '8px', fontSize: '12px', fontWeight: 600,
                          color: emergencyPunchNotice.type === 'success' ? '#15803d' : '#b91c1c'
                        }}>
                          {emergencyPunchNotice.type === 'success' ? '✓ ' : '✕ '}{emergencyPunchNotice.msg}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button
                        onClick={() => handleEmergencyPunch('clock_in')}
                        style={{
                          background: '#16a34a', color: '#fff', border: 'none',
                          padding: '9px 16px', borderRadius: '6px', fontWeight: 700, fontSize: '12.5px', cursor: 'pointer',
                          boxShadow: '0 2px 4px rgba(22,163,74,0.2)'
                        }}
                      >
                        Emergency Clock In
                      </button>
                      <button
                        onClick={() => handleEmergencyPunch('clock_out')}
                        style={{
                          background: '#dc2626', color: '#fff', border: 'none',
                          padding: '9px 16px', borderRadius: '6px', fontWeight: 700, fontSize: '12.5px', cursor: 'pointer',
                          boxShadow: '0 2px 4px rgba(220,38,38,0.2)'
                        }}
                      >
                        Emergency Clock Out
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{
                    background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px',
                    padding: '12px 18px', marginBottom: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ color: '#475569', display: 'inline-flex', alignItems: 'center' }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                      </span>
                      <span style={{ fontSize: '12.5px', color: '#475569' }}>
                        <strong>Biometric Terminal Online:</strong> Facial & fingerprint scanner active at IELTS & PTE Centre. Manual web punch disabled per policy AT-01.
                      </span>
                    </div>
                    <span style={{ fontSize: '11px', background: '#dcfce7', color: '#15803d', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>
                      Device Synced
                    </span>
                  </div>
                )}

                {leaveToast && (
                  <div style={{
                    background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '6px',
                    padding: '10px 16px', marginBottom: '16px', color: '#166534', fontSize: '12.5px', fontWeight: 600
                  }}>
                    ✓ {leaveToast}
                  </div>
                )}

                {/* Faculty Personal Metric Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
                  <div style={{ padding: '16px', background: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <small style={{ color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>August Attendance</small>
                    <div style={{ fontSize: '24px', fontWeight: 700, margin: '6px 0', color: '#16a34a' }}>26 / 26 Days</div>
                    <span style={{ fontSize: '12px', color: '#16a34a' }}>● 100% On-Time Record</span>
                  </div>

                  <div style={{ padding: '16px', background: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <small style={{ color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>0-Leave Bonus Status</small>
                    <div style={{ fontSize: '24px', fontWeight: 700, margin: '6px 0', color: '#2563eb' }}>Eligible ✓</div>
                    <span style={{ fontSize: '12px', color: '#2563eb' }}>+1 Day Extra Salary Credit</span>
                  </div>

                  <div style={{ padding: '16px', background: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <small style={{ color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Remaining Leaves</small>
                      <button
                        onClick={() => setIsLeaveModalOpen(true)}
                        style={{
                          background: '#2563eb', color: '#fff', border: 'none',
                          padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700, cursor: 'pointer'
                        }}
                      >
                        + Apply
                      </button>
                    </div>
                    <div style={{ fontSize: '22px', fontWeight: 700, margin: '6px 0', color: '#0f172a' }}>
                      {currentFaculty.leaveBalance?.casual || 0} Casual | {currentFaculty.leaveBalance?.sick || 0} Sick
                    </div>
                    <span style={{ fontSize: '12px', color: '#64748b' }}>Cycle B Accrued</span>
                  </div>

                  <div style={{ padding: '16px', background: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <small style={{ color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>My Net Payout</small>
                    <div style={{ fontSize: '24px', fontWeight: 700, margin: '6px 0', color: '#0f172a' }}>
                      {formatINR(facultyPayrollRow ? calculateNetPay(facultyPayrollRow) : currentFaculty.baseSalary)}
                    </div>
                    <button
                      onClick={() => facultyPayrollRow && setSelectedPayslip(facultyPayrollRow)}
                      style={{ border: 'none', background: 'transparent', color: '#0284c7', fontSize: '12px', fontWeight: 700, padding: 0, cursor: 'pointer', marginTop: '4px' }}
                    >
                      Open My Payslip →
                    </button>
                  </div>
                </div>

                {/* Assigned Assets & Notices */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  <div style={{ padding: '18px', background: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <h3 style={{ margin: '0 0 14px 0', fontSize: '15px' }}>Institute Assets Assigned to Me</h3>
                    {currentFaculty.assignedAssets?.map((asset, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 0', borderBottom: '1px solid #f1f5f9' }}>
                        <span style={{ color: '#64748b', display: 'inline-flex', alignItems: 'center' }}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></svg>
                        </span>
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a' }}>{asset}</div>
                          <small style={{ color: '#64748b' }}>Verified & Insured • Good Condition</small>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ padding: '18px', background: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <h3 style={{ margin: '0 0 14px 0', fontSize: '15px' }}>Faculty Notice Board</h3>
                    <div style={{ padding: '10px 0', borderBottom: '1px solid #f1f5f9', fontSize: '12.5px' }}>
                      <strong style={{ color: '#0f172a' }}>Cambridge IELTS 19 Mock Test Series:</strong> Scheduled for upcoming Saturday 10:00 AM.
                    </div>
                    <div style={{ padding: '10px 0', borderBottom: '1px solid #f1f5f9', fontSize: '12.5px' }}>
                      <strong style={{ color: '#0f172a' }}>Biometric Punch Reminder:</strong> Grace period is 15 minutes past 09:00 AM.
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <div style={{ marginBottom: '20px' }}>
                  <h1 style={{ fontSize: '22px', fontWeight: 700, margin: '0 0 4px 0' }}>Executive Dashboard</h1>
                  <p style={{ color: '#64748b', margin: 0 }}>Institute performance, faculty attendance, and payroll overview.</p>
                </div>

                {/* KPI Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
                  <div className="hrms-card" style={{ padding: '16px', background: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <small style={{ color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Total Faculty</small>
                    <div style={{ fontSize: '24px', fontWeight: 700, margin: '6px 0', color: '#0f172a' }}>{kpis.totalEmployees}</div>
                    <span style={{ fontSize: '12px', color: '#16a34a' }}>● IELTS & PTE Core Staff</span>
                  </div>
                  <div className="hrms-card" style={{ padding: '16px', background: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <small style={{ color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Present Today</small>
                    <div style={{ fontSize: '24px', fontWeight: 700, margin: '6px 0', color: '#2563eb' }}>{kpis.presentToday} / {kpis.totalEmployees}</div>
                    <span style={{ fontSize: '12px', color: '#2563eb' }}>87% On-Time Biometric Punch</span>
                  </div>
                  <div className="hrms-card" style={{ padding: '16px', background: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <small style={{ color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Monthly Payroll Net</small>
                    <div style={{ fontSize: '24px', fontWeight: 700, margin: '6px 0', color: '#0f172a' }}>{formatINR(payrollTotals.totalNet)}</div>
                    <span style={{ fontSize: '12px', color: '#d97706' }}>{payrollTotals.paidCount} Paid • {payrollTotals.pendingCount} Pending</span>
                  </div>
                  <div className="hrms-card" style={{ padding: '16px', background: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <small style={{ color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Recruitment Pipeline</small>
                    <div style={{ fontSize: '24px', fontWeight: 700, margin: '6px 0', color: '#16a34a' }}>{candidates.length} Applicants</div>
                    <span style={{ fontSize: '12px', color: '#16a34a' }}>{funnel.conversionRate}% Conversion Rate</span>
                  </div>
                </div>

                {/* Grid: Department Distribution + Activity Stream */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  <div className="hrms-card" style={{ padding: '18px', background: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <h3 style={{ margin: '0 0 14px 0', fontSize: '15px' }}>Faculty Department Allocation</h3>
                    {departmentCounts.map(d => (
                      <div key={d.department} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: '13px' }}>
                        <span>{d.department}</span>
                        <strong style={{ color: '#2563eb' }}>{d.count}</strong>
                      </div>
                    ))}
                  </div>

                  <div className="hrms-card" style={{ padding: '18px', background: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <h3 style={{ margin: '0 0 14px 0', fontSize: '15px' }}>Institute Event & Activity Feed</h3>
                    {recentActivities.map((act, idx) => (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: '12.5px' }}>
                        <span style={{ color: '#334155' }}>{act.text}</span>
                        <span style={{ color: '#94a3b8', fontSize: '11px' }}>{act.time}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )
          )}

          {/* 2. FACULTY & STAFF DIRECTORY */}
          {activeTab === 'employees' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div>
                  <h1 style={{ fontSize: '22px', fontWeight: 700, margin: '0 0 4px 0' }}>Faculty & Staff Directory</h1>
                  <p style={{ color: '#64748b', margin: 0 }}>All certified IELTS & PTE instructors, counselors, and administrative staff.</p>
                </div>
              </div>

              {/* Slot: Intern's DirectoryPage */}
              <DirectoryPage
                employees={filteredEmployees}
                onAddEmployee={handleAddEmployee}
                onUpdateEmployee={updateEmployee}
                isAdmin={persona === 'admin'}
              />
            </div>
          )}

          {/* 3. PAYROLL MANAGEMENT (7-Step Workflow) */}
          {activeTab === 'payroll' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div>
                  <h1 style={{ fontSize: '22px', fontWeight: 700, margin: '0 0 4px 0' }}>Payroll Processing Engine</h1>
                  <p style={{ color: '#64748b', margin: 0 }}>
                    26-Day calendar calculation, automatic zero-leave bonuses, and LOP deductions in Indian Rupees.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    onClick={() => exportNeftBatch(config.currentCycle || 'August_2026')}
                    title="Export standard Indian bank NEFT / RTGS payment batch CSV"
                    style={{ background: '#0284c7', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Export Bank NEFT CSV
                  </button>
                  <button
                    onClick={approveAll}
                    style={{ background: '#16a34a', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Approve All Cycles
                  </button>
                </div>
              </div>

              {/* AIMS Expenses Accounting Pipeline Reconciler Banner */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                padding: '16px 20px',
                marginBottom: '20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '16px'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                      background: '#e0f2fe',
                      color: '#0369a1',
                      padding: '2px 8px',
                      borderRadius: '4px'
                    }}>
                      AIMS Accounting Pipeline (Bi-Directional)
                    </span>
                    <span style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      color: aimsExpenses.length > 0 ? '#15803d' : '#94a3b8',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}>
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: aimsExpenses.length > 0 ? '#22c55e' : '#94a3b8' }} />
                      {aimsExpenses.length} AIMS Salary Entries Linked
                    </span>
                  </div>
                  <div style={{ fontSize: '13px', color: '#334155' }}>
                    Budgeted: <strong>{formatINR(aimsExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0))}</strong>
                    {' • '}
                    HRMS Reconciled Net: <strong>{formatINR(payrollTotals.totalNet)}</strong>
                    {' • '}
                    Net Variance: <strong style={{ color: (payrollTotals.totalNet - aimsExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0)) === 0 ? '#15803d' : '#b45309' }}>
                      {formatINR(payrollTotals.totalNet - aimsExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0))}
                    </strong>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <button
                    onClick={handleSyncAllAims}
                    disabled={isSyncingAims}
                    title="Synchronize all approved HRMS net payouts back into AIMS expenses collection"
                    style={{
                      background: isSyncingAims ? '#94a3b8' : '#0f172a',
                      color: '#fff',
                      border: 'none',
                      padding: '8px 16px',
                      borderRadius: '6px',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: isSyncingAims ? 'not-allowed' : 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2"/></svg>
                    {isSyncingAims ? 'Syncing to AIMS...' : 'Sync Payouts to AIMS Expenses'}
                  </button>
                </div>
              </div>

              {aimsSyncToast && (
                <div style={{
                  background: '#f0fdf4',
                  border: '1px solid #86efac',
                  borderRadius: '6px',
                  padding: '10px 16px',
                  marginBottom: '16px',
                  color: '#166534',
                  fontSize: '12.5px',
                  fontWeight: 600
                }}>
                  {aimsSyncToast}
                </div>
              )}

              {/* 7-Step Pipeline Sub-Navigation Bar */}
              <div style={{ display: 'flex', gap: '8px', background: '#f1f5f9', padding: '6px', borderRadius: '8px', marginBottom: '20px' }}>
                {config.payrollPipelineSteps?.map(step => (
                  <button
                    key={step.id}
                    onClick={() => setPayrollStep(step.id)}
                    style={{
                      flex: 1,
                      padding: '8px 12px',
                      border: 'none',
                      borderRadius: '6px',
                      background: payrollStep === step.id ? '#fff' : 'transparent',
                      color: payrollStep === step.id ? '#2563eb' : '#64748b',
                      fontWeight: payrollStep === step.id ? 700 : 500,
                      cursor: 'pointer',
                      boxShadow: payrollStep === step.id ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                    }}
                  >
                    {step.label}
                  </button>
                ))}
              </div>

              {/* Sub-view: Department Summary (Dashboard step) */}
              {payrollStep === 'dashboard' && (
                <div style={{ marginBottom: '24px' }}>
                  <h3 style={{ fontSize: '15px', marginBottom: '12px' }}>Department-Wise Payroll Summary (August 2026)</h3>
                  <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '6px' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', fontSize: '12px', color: '#475569' }}>
                        <th style={{ padding: '10px 14px' }}>DEPARTMENT</th>
                        <th style={{ padding: '10px 14px' }}>STAFF COUNT</th>
                        <th style={{ padding: '10px 14px' }}>GROSS EARNINGS</th>
                        <th style={{ padding: '10px 14px' }}>DEDUCTIONS (LOP)</th>
                        <th style={{ padding: '10px 14px' }}>NET TOTAL (INR)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {departmentSummary.map(d => (
                        <tr key={d.department} style={{ borderBottom: '1px solid #f1f5f9', fontSize: '13px' }}>
                          <td style={{ padding: '10px 14px', fontWeight: 600 }}>{d.department}</td>
                          <td style={{ padding: '10px 14px' }}>{d.count}</td>
                          <td style={{ padding: '10px 14px', color: '#2563eb' }}>{formatINR(d.gross)}</td>
                          <td style={{ padding: '10px 14px', color: '#dc2626' }}>{formatINR(d.deductions)}</td>
                          <td style={{ padding: '10px 14px', fontWeight: 700, color: '#16a34a' }}>{formatINR(d.net)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Slot: PayrollTable */}
              <PayrollTable
                payrollData={filteredPayroll}
                calculateNetPay={calculateNetPay}
                onFieldChange={updateField}
                onMarkPaid={markPaid}
                onViewPayslip={setSelectedPayslip}
                onSyncRowToAims={syncToAims}
              />

              {/* Slot: PayslipPrint Modal — full A4 template */}
              {selectedPayslip && (
                <PayslipPrint
                  payslipData={selectedPayslip}
                  netPay={calculateNetPay(selectedPayslip)}
                  aimsIncentives={aimsIncentives[selectedPayslip.aimsUid || selectedPayslip.employeeId]}
                  onClose={() => setSelectedPayslip(null)}
                />
              )}
            </div>
          )}

          {/* 4. RECRUITMENT & ATS */}
          {activeTab === 'recruitment' && (
            <div>
              <div style={{ marginBottom: '20px' }}>
                <h1 style={{ fontSize: '22px', fontWeight: 700, margin: '0 0 4px 0' }}>Recruitment & ATS Pipeline</h1>
                <p style={{ color: '#64748b', margin: 0 }}>Track applicant submissions, mock interviews, and job offer releases.</p>
              </div>

              {/* Funnel Metrics Bar */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '12px', marginBottom: '20px' }}>
                {Object.entries(funnel.counts).filter(([k]) => k !== 'Rejected').map(([stage, count]) => (
                  <div key={stage} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '12px' }}>
                    <small style={{ color: '#64748b', fontSize: '11px', textTransform: 'uppercase' }}>{stage}</small>
                    <div style={{ fontSize: '20px', fontWeight: 700, marginTop: '4px' }}>{count}</div>
                  </div>
                ))}
              </div>

              {/* Slot: KanbanBoard */}
              <KanbanBoard
                candidates={filteredCandidates}
                onStageChange={handleCandidateStageChange}
              />
            </div>
          )}

          {/* 5. FACULTY ONBOARDING */}
          {activeTab === 'onboarding' && (
            <div>
              <div style={{ marginBottom: '20px' }}>
                <h1 style={{ fontSize: '22px', fontWeight: 700, margin: '0 0 4px 0' }}>Faculty Onboarding & Document Vault</h1>
                <p style={{ color: '#64748b', margin: 0 }}>Progress milestones, ID verification, and IT equipment allocation for new trainers.</p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', marginBottom: '24px' }}>
                {newHires.map(nh => {
                  const isSelected = (selectedNewHire || newHires[0]?.name) === nh.name;
                  return (
                    <div
                      key={nh.id}
                      onClick={() => setSelectedNewHire(nh.name)}
                      style={{
                        background: '#fff',
                        border: `1.5px solid ${isSelected ? '#2563eb' : '#e2e8f0'}`,
                        borderRadius: '8px',
                        padding: '16px',
                        cursor: 'pointer',
                        boxShadow: isSelected ? '0 0 0 3px rgba(37,99,235,0.1)' : 'none',
                        transition: 'all 0.15s'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <strong style={{ fontSize: '15px' }}>{nh.name}</strong>
                        <span style={{ fontSize: '11px', background: '#eff6ff', color: '#2563eb', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }}>{nh.role}</span>
                      </div>
                      <small style={{ color: '#64748b', display: 'block', marginBottom: '12px' }}>Joining Date: {nh.joiningDate}</small>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '6px' }}>
                        <span>Onboarding Checklist Progress</span>
                        <strong>{Math.round((nh.stepsCompleted / nh.stepsTotal) * 100)}% ({nh.stepsCompleted}/{nh.stepsTotal} steps)</strong>
                      </div>
                      <div style={{ width: '100%', height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{ width: `${(nh.stepsCompleted / nh.stepsTotal) * 100}%`, height: '100%', background: '#2563eb' }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Slot: KycChecklist */}
              <KycChecklist employeeName={selectedNewHire || newHires[0]?.name || 'New Joiner'} />
            </div>
          )}

          {/* 6. LIFECYCLE & 60-DAY NOTICE */}
          {activeTab === 'lifecycle' && (
            <div>
              <div style={{ marginBottom: '20px' }}>
                <h1 style={{ fontSize: '22px', fontWeight: 700, margin: '0 0 4px 0' }}>
                  {config.exitPolicy?.noticePeriodDays || config.noticePeriodDays || 60}-Day Notice Period & Exit Clearance
                </h1>
                <p style={{ color: '#64748b', margin: 0 }}>Mandatory handover enforcement and multi-department clearance prior to F&F settlement.</p>
              </div>

              {/* Slot: Intern's ExitChecklist */}
              <ExitChecklist employee={activeNoticeEmp} />
            </div>
          )}

          {/* 7. INSTITUTE ASSETS & PENALTY ENGINE */}
          {activeTab === 'assets' && (
            <div>
              <div style={{ marginBottom: '20px' }}>
                <h1 style={{ fontSize: '22px', fontWeight: 700, margin: '0 0 4px 0' }}>Institute Asset Register & Penalty Engine</h1>
                <p style={{ color: '#64748b', margin: 0 }}>Hardware, audio headsets, and Cambridge book master sets. 50% salary deduction cap enforcement.</p>
              </div>

              <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '6px' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', fontSize: '12px', color: '#475569' }}>
                    <th style={{ padding: '10px 14px' }}>ASSET NAME</th>
                    <th style={{ padding: '10px 14px' }}>CATEGORY</th>
                    <th style={{ padding: '10px 14px' }}>ASSIGNED CUSTODIAN</th>
                    <th style={{ padding: '10px 14px' }}>REPLACEMENT VALUE</th>
                    <th style={{ padding: '10px 14px' }}>CONDITION</th>
                    <th style={{ padding: '10px 14px' }}>PENALTY CAP (50%)</th>
                    {persona === 'admin' && <th style={{ padding: '10px 14px', textAlign: 'right' }}>PAYROLL RECOVERY</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredAssets.map(a => (
                    <tr key={a.id} style={{ borderBottom: '1px solid #f1f5f9', fontSize: '13px' }}>
                      <td style={{ padding: '10px 14px', fontWeight: 600 }}>{a.name}</td>
                      <td style={{ padding: '10px 14px' }}>{a.category}</td>
                      <td style={{ padding: '10px 14px' }}>{a.assignedTo}</td>
                      <td style={{ padding: '10px 14px', color: '#2563eb', fontWeight: 600 }}>{formatINR(a.cost)}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <span style={{ fontSize: '11px', background: '#f0fdf4', color: '#16a34a', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }}>
                          {a.condition}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px', color: '#dc2626' }}>
                        Max {formatINR(a.cost * (config.assetPenaltyCap || 0.5))}
                      </td>
                      {persona === 'admin' && (
                        <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                          <button
                            onClick={() => handleChargeAssetLoss(a)}
                            title="Charge replacement penalty to custodian payroll (50% statutory deduction cap enforced)"
                            style={{
                              background: '#fff1f2', border: '1px solid #fecaca', color: '#be123c',
                              padding: '4px 10px', borderRadius: '4px', fontSize: '11.5px', fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            Charge to Payroll
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 8. INTERNAL REQUESTS & DIGITAL FORMS (FM-03) */}
          {(activeTab === 'operations' || activeTab === 'my-requests') && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div>
                  <h1 style={{ fontSize: '22px', fontWeight: 700, margin: '0 0 4px 0' }}>
                    {persona === 'admin' ? 'Internal Operational Requests & Grievance Inbox' : 'My Internal HR Requests'}
                  </h1>
                  <p style={{ color: '#64748b', margin: 0 }}>
                    Native digital forms for Leave Disputes, Asset Handover Requests, and Institute Grievances.
                  </p>
                </div>
                <button
                  onClick={() => setIsFormsModalOpen(true)}
                  style={{
                    background: '#2563eb', color: '#fff', border: 'none',
                    padding: '9px 18px', borderRadius: '6px', fontWeight: 700, fontSize: '13px', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '8px'
                  }}
                >
                  + Submit New Request
                </button>
              </div>

              <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', fontSize: '12px', color: '#475569' }}>
                    <th style={{ padding: '12px 14px' }}>TICKET ID</th>
                    <th style={{ padding: '12px 14px' }}>STAFF MEMBER</th>
                    <th style={{ padding: '12px 14px' }}>TYPE</th>
                    <th style={{ padding: '12px 14px' }}>SUBJECT & DETAILS</th>
                    <th style={{ padding: '12px 14px' }}>PRIORITY</th>
                    <th style={{ padding: '12px 14px' }}>STATUS</th>
                    {persona === 'admin' && <th style={{ padding: '12px 14px', textAlign: 'right' }}>ACTION</th>}
                  </tr>
                </thead>
                <tbody>
                  {(persona === 'faculty'
                    ? internalTickets.filter(t => t.employeeId === currentFaculty.employeeId || t.employeeName?.includes('Habiba'))
                    : internalTickets
                  ).map(t => (
                    <tr key={t.id} style={{ borderBottom: '1px solid #f1f5f9', fontSize: '13px' }}>
                      <td style={{ padding: '12px 14px', fontWeight: 700, color: '#64748b' }}>{t.id}</td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 600, color: '#0f172a' }}>{t.employeeName}</div>
                        <small style={{ color: '#64748b' }}>{t.employeeId}</small>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{
                          fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '4px',
                          background: t.type === 'Leave Dispute' ? '#eff6ff' : t.type === 'Asset Request' ? '#f0fdf4' : '#fff1f2',
                          color: t.type === 'Leave Dispute' ? '#1d4ed8' : t.type === 'Asset Request' ? '#15803d' : '#be123c'
                        }}>
                          {t.type}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 600, color: '#0f172a', marginBottom: '2px' }}>{t.title}</div>
                        <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>{t.description}</p>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{
                          fontSize: '11px', fontWeight: 700,
                          color: t.priority === 'Urgent' ? '#dc2626' : t.priority === 'High' ? '#d97706' : '#64748b'
                        }}>
                          ● {t.priority}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{
                          fontSize: '11.5px', fontWeight: 700, padding: '3px 8px', borderRadius: '12px',
                          background: t.status === 'Approved' || t.status === 'Resolved' ? '#dcfce7' : t.status === 'Rejected' ? '#fee2e2' : '#fef3c7',
                          color: t.status === 'Approved' || t.status === 'Resolved' ? '#15803d' : t.status === 'Rejected' ? '#b91c1c' : '#b45309'
                        }}>
                          {t.status}
                        </span>
                      </td>
                      {persona === 'admin' && (
                        <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                          {t.status === 'Pending' ? (
                            <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                              <button
                                onClick={() => updateRequestStatus(t.id, 'Approved')}
                                style={{ background: '#16a34a', color: '#fff', border: 'none', padding: '4px 10px', borderRadius: '4px', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer' }}
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => updateRequestStatus(t.id, 'Rejected')}
                                style={{ background: '#f1f5f9', color: '#dc2626', border: '1px solid #fca5a5', padding: '4px 10px', borderRadius: '4px', fontSize: '11.5px', fontWeight: 600, cursor: 'pointer' }}
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span style={{ fontSize: '11px', color: '#94a3b8' }}>Processed</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 9. SETTINGS — Dynamic Rules & Policy */}
          {activeTab === 'settings' && <HrmsSettings />}

        </div>
      </main>

      {/* Leave Application Modal with Sandwich Rule Engine */}
      <LeaveApplyModal
        isOpen={isLeaveModalOpen}
        onClose={() => setIsLeaveModalOpen(false)}
        onApply={handleLeaveApplied}
        employee={currentFaculty}
      />

      {/* Internal Forms Modal (FM-03) */}
      <InternalFormsModal
        isOpen={isFormsModalOpen}
        onClose={() => setIsFormsModalOpen(false)}
        onSubmit={submitInternalTicket}
        employee={currentFaculty}
      />

      {/* Dev-only Scenario Switcher — hidden in production */}
      <ScenarioSwitcher onApply={setScenarioPatch} />
    </div>
  );
}

export default function HrmsPortal() {
  return (
    <HrmsConfigProvider>
      <HrmsContent />
    </HrmsConfigProvider>
  );
}
