// web/src/modules/hrms/HrmsPortal.jsx
// Main Ambrits HRMS Enterprise Orchestrator
// Decoupled architecture: reads hooks, renders SaaS layout, delegates UI to presentational slots.

import React, { useState } from 'react';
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

// Intern's Presentational Components
import DirectoryPage from './components/directory/DirectoryPage';
import PayrollTable from './components/payroll/PayrollTable';
import PayslipPrint from './components/payroll/PayslipPrint';
import KanbanBoard from './components/recruitment/KanbanBoard';
import KycChecklist from './components/lifecycle/KycChecklist';
import ExitChecklist from './components/lifecycle/ExitChecklist';

import HrmsSettings from './components/settings/HrmsSettings';
import { ScenarioSwitcher } from './dev/ScenarioSwitcher';

import './HrmsPortal.css';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { id: 'employees', label: 'Faculty & Staff', icon: '👥' },
  { id: 'payroll', label: 'Payroll Management', icon: '💰' },
  { id: 'recruitment', label: 'Recruitment & ATS', icon: '🎯' },
  { id: 'onboarding', label: 'Faculty Onboarding', icon: '🚀' },
  { id: 'lifecycle', label: '60-Day Notice & Exit', icon: '🔄' },
  { id: 'assets', label: 'Institute Assets', icon: '📦' },
  { id: 'settings', label: 'Rules & Policies', icon: '⚙️' },
];

function HrmsContent() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPayslip, setSelectedPayslip] = useState(null);
  const [scenarioPatch, setScenarioPatch] = useState(null);

  const { config, save: saveConfig } = useHrmsConfig();
  const { kpis, departmentCounts, recentActivities, upcomingEvents } = useDashboard();
  const { employees, loading: empLoading } = useEmployees();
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
  } = usePayroll();
  const { candidates, updateStage, funnel } = useCandidates();
  const { assets } = useAssets();
  const { kycItems, exitItems, toggleKyc, toggleExit } = useLifecycle();
  const { newHires } = useOnboarding();

  const activeNoticeEmp = employees.find(e => e.status === 'Notice Period') || employees[0];
  const displayPayrollRecords = scenarioPatch ? scenarioPatch(payrollRecords) : payrollRecords;

  return (
    <div className="hrms-container">
      {/* ── Left SaaS Sidebar ── */}
      <aside className="hrms-sidebar">
        <div className="hrms-brand">
          <div className="hrms-logo-box">AH</div>
          <div>
            <h2 className="hrms-brand-title">AMBRITS HRMS</h2>
            <span className="hrms-brand-badge">Enterprise v2.0</span>
          </div>
        </div>

        <nav className="hrms-nav">
          {TABS.map(tab => (
            <button
              key={tab.id}
              className={`hrms-nav-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="hrms-nav-icon">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>

        <div className="hrms-sidebar-footer">
          <div className="hrms-status-dot"></div>
          <div>
            <div>Ambrits Training Institute</div>
            <small style={{ color: '#94a3b8' }}>Live Engine • {config.currency} ({config.currencySymbol})</small>
          </div>
        </div>
      </aside>

      {/* ── Main Content Canvas ── */}
      <main className="hrms-main">
        {/* Top Header Bar */}
        <header className="hrms-header">
          <div className="hrms-search-bar" style={{ display: 'flex', alignItems: 'center', background: '#f1f5f9', borderRadius: '6px', padding: '6px 12px', width: '320px' }}>
            <span style={{ marginRight: '8px', color: '#64748b' }}>🔍</span>
            <input
              type="text"
              placeholder="Search faculty, payroll, candidate..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '13px' }}
            />
          </div>

          <div className="hrms-header-actions" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '13px', fontWeight: 600 }}>Hakim Sir</div>
              <small style={{ color: '#64748b' }}>Management Administrator</small>
            </div>
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#2563eb', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
              HS
            </div>
          </div>
        </header>

        {/* Tab Views */}
        <div className="hrms-content" style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>

          {/* 1. DASHBOARD */}
          {activeTab === 'dashboard' && (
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
                    <div key={d.name} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                      <span style={{ fontSize: '13px', color: '#334155' }}>{d.name}</span>
                      <strong style={{ fontSize: '13px', color: '#0f172a' }}>{d.count} trainers</strong>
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
              <DirectoryPage employees={employees} />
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
                    📥 Export Bank NEFT CSV
                  </button>
                  <button
                    onClick={approveAll}
                    style={{ background: '#16a34a', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    ✓ Approve All Cycles
                  </button>
                </div>
              </div>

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
                    <span style={{ marginRight: '6px' }}>{step.icon}</span>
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
                payrollData={displayPayrollRecords}
                calculateNetPay={calculateNetPay}
                onFieldChange={updateField}
                onMarkPaid={markPaid}
                onViewPayslip={setSelectedPayslip}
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

              {/* Slot: Intern's KanbanBoard */}
              <KanbanBoard
                candidates={candidates}
                onStageChange={updateStage}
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
                {newHires.map(nh => (
                  <div key={nh.id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '16px' }}>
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
                ))}
              </div>

              {/* Slot: Intern's KycChecklist */}
              <KycChecklist employeeName={newHires[0]?.name || 'New Joiner'} />
            </div>
          )}

          {/* 6. LIFECYCLE & 60-DAY NOTICE */}
          {activeTab === 'lifecycle' && (
            <div>
              <div style={{ marginBottom: '20px' }}>
                <h1 style={{ fontSize: '22px', fontWeight: 700, margin: '0 0 4px 0' }}>60-Day Notice Period & Exit Clearance</h1>
                <p style={{ color: '#64748b', margin: 0 }}>Mandatory 2-month handover enforcement and multi-department clearance prior to F&F settlement.</p>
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
                  </tr>
                </thead>
                <tbody>
                  {assets.map(a => (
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 8. SETTINGS — Dynamic Rules & Policy */}
          {activeTab === 'settings' && <HrmsSettings />}

        </div>
      </main>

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
