import React, { useState } from 'react';
import { initialOfficeSettings, initialEmployees, initialPayrollRecords, initialCandidates, initialAssets } from './mockData';
import './HrmsPortal.css';

export default function HrmsPortal() {
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Settings & Emergency Toggle State
  const [settings, setSettings] = useState(initialOfficeSettings);
  const [employees, setEmployees] = useState(initialEmployees);
  const [payroll, setPayroll] = useState(initialPayrollRecords);
  const [candidates, setCandidates] = useState(initialCandidates);
  const [assets, setAssets] = useState(initialAssets);
  
  // Modal for Payslip View
  const [selectedPayslip, setSelectedPayslip] = useState(null);

  // Toggle Emergency Attendance Web Clock-in
  const handleToggleEmergencyPunch = () => {
    setSettings(prev => ({
      ...prev,
      allowManualWebPunch: !prev.allowManualWebPunch
    }));
  };

  // Update an editable payroll field (Balanced approach: HR adjusts LOP, bonus, deduction)
  const handlePayrollChange = (id, field, value) => {
    setPayroll(prev => prev.map(row => {
      if (row.id === id) {
        const numVal = parseFloat(value) || 0;
        return { ...row, [field]: numVal };
      }
      return row;
    }));
  };

  // Calculate Net Pay dynamically in INR (₹)
  const calculateNetPay = (row) => {
    const earnings = (row.baseSalary || 0) + (row.customBonus || 0) + (row.customIncentive || 0);
    const deductions = (row.lopDeduction || 0) + (row.otherDeduction || 0);
    return Math.max(0, earnings - deductions);
  };

  // Mark Salary as Paid
  const handleMarkPaid = (id) => {
    setPayroll(prev => prev.map(row => {
      if (row.id === id) {
        return { 
          ...row, 
          status: row.status === 'Paid' ? 'Approved' : 'Paid',
          paidDate: row.status === 'Paid' ? null : new Date().toISOString().split('T')[0]
        };
      }
      return row;
    }));
  };

  // Move candidate through ATS stages
  const handleCandidateStageChange = (id, newStage) => {
    setCandidates(prev => prev.map(can => can.id === id ? { ...can, status: newStage } : can));
  };

  return (
    <div className="hrms-container">
      {/* ── Sidebar Navigation ── */}
      <aside className="hrms-sidebar">
        <div className="hrms-brand">
          <div className="hrms-logo-box">AM</div>
          <div>
            <h2 className="hrms-brand-title">Ambrits HRMS</h2>
            <span className="hrms-brand-badge">Enterprise v2.0</span>
          </div>
        </div>

        <nav className="hrms-nav">
          <button 
            className={`hrms-nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <span className="hrms-nav-icon">📊</span>
            <span>Dashboard & Fallback</span>
          </button>

          <button 
            className={`hrms-nav-item ${activeTab === 'payroll' ? 'active' : ''}`}
            onClick={() => setActiveTab('payroll')}
          >
            <span className="hrms-nav-icon">💰</span>
            <span>Balanced Payroll (₹)</span>
          </button>

          <button 
            className={`hrms-nav-item ${activeTab === 'recruitment' ? 'active' : ''}`}
            onClick={() => setActiveTab('recruitment')}
          >
            <span className="hrms-nav-icon">👥</span>
            <span>Candidate ATS (Forms)</span>
          </button>

          <button 
            className={`hrms-nav-item ${activeTab === 'lifecycle' ? 'active' : ''}`}
            onClick={() => setActiveTab('lifecycle')}
          >
            <span className="hrms-nav-icon">📋</span>
            <span>Onboarding & Exit</span>
          </button>

          <button 
            className={`hrms-nav-item ${activeTab === 'assets' ? 'active' : ''}`}
            onClick={() => setActiveTab('assets')}
          >
            <span className="hrms-nav-icon">📦</span>
            <span>Institute Assets</span>
          </button>
        </nav>

        <div className="hrms-sidebar-footer">
          <div className="hrms-status-dot"></div>
          <span>Client App: <strong>Active & Isolated</strong></span>
        </div>
      </aside>

      {/* ── Main Content Area ── */}
      <main className="hrms-main">
        {/* Top Header */}
        <header className="hrms-header">
          <div>
            <h1 className="hrms-page-title">
              {activeTab === 'dashboard' && 'Executive Overview & Attendance Controls'}
              {activeTab === 'payroll' && 'Balanced Payroll Engine (Indian Rupees ₹)'}
              {activeTab === 'recruitment' && 'Candidate Pipeline (Google Form Ingestion)'}
              {activeTab === 'lifecycle' && 'Employee Lifecycle: Onboarding & 60-Day Exit'}
              {activeTab === 'assets' && 'Institute Asset Inventory & Accountability'}
            </h1>
            <p className="hrms-page-subtitle">Ambrits Training Institute • Production Isolated Portal</p>
          </div>

          <div className="hrms-header-actions">
            <span className="hrms-currency-badge">Currency: INR (₹)</span>
            <a href="/admin" className="hrms-back-btn">← Back to Legacy Attendance</a>
          </div>
        </header>

        {/* ── TAB 1: DASHBOARD & EMERGENCY TOGGLE ── */}
        {activeTab === 'dashboard' && (
          <div className="hrms-tab-content">
            {/* Master Emergency Attendance Toggle Card */}
            <div className={`hrms-emergency-card ${settings.allowManualWebPunch ? 'warning-active' : ''}`}>
              <div className="hrms-emergency-info">
                <div className="hrms-emergency-icon">
                  {settings.allowManualWebPunch ? '🚨' : '🛡️'}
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
              >
                {settings.allowManualWebPunch ? 'Deactivate Emergency Web Mode' : 'Enable Emergency Web Clock-In'}
              </button>
            </div>

            {/* Metric KPI Cards */}
            <div className="hrms-grid-4">
              <div className="hrms-kpi-card">
                <span className="hrms-kpi-label">Total Active Staff</span>
                <span className="hrms-kpi-val">{employees.length}</span>
                <span className="hrms-kpi-sub">IELTS & PTE Faculty</span>
              </div>
              <div className="hrms-kpi-card">
                <span className="hrms-kpi-label">Monthly Payroll Budget</span>
                <span className="hrms-kpi-val">₹2,00,000</span>
                <span className="hrms-kpi-sub">August 2026 Cycle</span>
              </div>
              <div className="hrms-kpi-card">
                <span className="hrms-kpi-label">Google Form Applicants</span>
                <span className="hrms-kpi-val">{candidates.length}</span>
                <span className="hrms-kpi-sub">3 Active Candidates</span>
              </div>
              <div className="hrms-kpi-card">
                <span className="hrms-kpi-label">Staff on 60-Day Notice</span>
                <span className="hrms-kpi-val">1</span>
                <span className="hrms-kpi-sub">Zameer Ahmed (Oct 15)</span>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: BALANCED PAYROLL WITH EDITABLE OVERRIDES ── */}
        {activeTab === 'payroll' && (
          <div className="hrms-tab-content">
            <div className="hrms-banner-info">
              💡 <strong>Balanced Payroll Mode:</strong> Draft salaries are pre-calculated below. You can directly <strong>type into the boxes</strong> to adjust LOP, add custom bonuses, or insert deductions before locking.
            </div>

            <div className="hrms-table-container">
              <table className="hrms-table">
                <thead>
                  <tr>
                    <th>Emp ID</th>
                    <th>Employee Name</th>
                    <th>Dept</th>
                    <th>Base Salary</th>
                    <th>Present / Days</th>
                    <th>LOP Deduction (₹)</th>
                    <th>Custom Bonus (₹)</th>
                    <th>Other Deductions (₹)</th>
                    <th>Net Pay (₹)</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {payroll.map(row => {
                    const net = calculateNetPay(row);
                    return (
                      <tr key={row.id}>
                        <td><code>{row.employeeId}</code></td>
                        <td><strong>{row.name}</strong></td>
                        <td><span className="hrms-dept-pill">{row.department}</span></td>
                        <td>₹{row.baseSalary.toLocaleString('en-IN')}</td>
                        <td>{row.daysPresent} / {row.workingDays}</td>
                        
                        {/* Editable LOP */}
                        <td>
                          <input 
                            type="number" 
                            className="hrms-cell-input deduction-input"
                            value={row.lopDeduction}
                            onChange={(e) => handlePayrollChange(row.id, 'lopDeduction', e.target.value)}
                          />
                        </td>

                        {/* Editable Bonus */}
                        <td>
                          <input 
                            type="number" 
                            className="hrms-cell-input bonus-input"
                            value={row.customBonus}
                            onChange={(e) => handlePayrollChange(row.id, 'customBonus', e.target.value)}
                          />
                        </td>

                        {/* Editable Other Deduction */}
                        <td>
                          <input 
                            type="number" 
                            className="hrms-cell-input deduction-input"
                            value={row.otherDeduction}
                            onChange={(e) => handlePayrollChange(row.id, 'otherDeduction', e.target.value)}
                          />
                        </td>

                        {/* Net Pay Computed Live */}
                        <td><strong className="hrms-net-val">₹{net.toLocaleString('en-IN')}</strong></td>
                        
                        <td>
                          <span className={`hrms-badge ${row.status === 'Paid' ? 'badge-paid' : 'badge-draft'}`}>
                            {row.status}
                          </span>
                        </td>

                        <td>
                          <div className="hrms-btn-group">
                            <button 
                              className="hrms-btn-sm btn-print"
                              onClick={() => setSelectedPayslip({ ...row, netPay: net })}
                            >
                              📄 Payslip
                            </button>
                            <button 
                              className={`hrms-btn-sm ${row.status === 'Paid' ? 'btn-undo' : 'btn-pay'}`}
                              onClick={() => handleMarkPaid(row.id)}
                            >
                              {row.status === 'Paid' ? 'Undo' : 'Mark Paid'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── TAB 3: RECRUITMENT ATS (GOOGLE FORM INGESTION) ── */}
        {activeTab === 'recruitment' && (
          <div className="hrms-tab-content">
            <div className="hrms-banner-info">
              📋 <strong>Connected to Client Google Form:</strong> Candidates who apply via the Google Form automatically stream into this review pipeline.
            </div>

            <div className="hrms-table-container">
              <table className="hrms-table">
                <thead>
                  <tr>
                    <th>Candidate Name</th>
                    <th>Position Applied</th>
                    <th>Source</th>
                    <th>Experience</th>
                    <th>Expected Pay</th>
                    <th>Hiring Stage</th>
                    <th>Fast Contact</th>
                  </tr>
                </thead>
                <tbody>
                  {candidates.map(can => (
                    <tr key={can.id}>
                      <td>
                        <strong>{can.name}</strong><br/>
                        <small className="hrms-sub-email">{can.email}</small>
                      </td>
                      <td>{can.position}</td>
                      <td><span className="hrms-source-badge">{can.source}</span></td>
                      <td>{can.experienceYears} Years</td>
                      <td>₹{can.expectedSalary.toLocaleString('en-IN')}</td>
                      <td>
                        <select 
                          className="hrms-stage-select"
                          value={can.status}
                          onChange={(e) => handleCandidateStageChange(can.id, e.target.value)}
                        >
                          <option value="Applied">Applied</option>
                          <option value="Shortlisted">Shortlisted</option>
                          <option value="Interview Scheduled">Interview Scheduled</option>
                          <option value="Offered">Offered</option>
                          <option value="Hired">Hired (Convert)</option>
                          <option value="Rejected">Rejected</option>
                        </select>
                      </td>
                      <td>
                        <a 
                          href={`https://wa.me/${can.phone}?text=Hello%20${encodeURIComponent(can.name)},%20this%20is%20Ambrits%20Institute%20regarding%20your%20application.`}
                          target="_blank" 
                          rel="noreferrer"
                          className="hrms-whatsapp-btn"
                        >
                          💬 WhatsApp
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── TAB 4: ONBOARDING & 60-DAY EXIT WORKFLOW ── */}
        {activeTab === 'lifecycle' && (
          <div className="hrms-tab-content">
            <div className="hrms-lifecycle-grid">
              {/* Onboarding KYC Box */}
              <div className="hrms-card">
                <h3 className="hrms-card-title">📥 Onboarding KYC Verification Vault</h3>
                <p className="hrms-card-desc">Mandatory compliance documents for newly joined faculty.</p>
                <div className="hrms-checklist">
                  <label className="hrms-check-row"><input type="checkbox" defaultChecked /> National ID / CNIC Copy Verified</label>
                  <label className="hrms-check-row"><input type="checkbox" defaultChecked /> Academic Degree & Transcripts Verified</label>
                  <label className="hrms-check-row"><input type="checkbox" /> Employment Offer Letter Counter-Signed</label>
                  <label className="hrms-check-row"><input type="checkbox" /> Ambrits Code of Conduct & NDA Signed</label>
                  <label className="hrms-check-row"><input type="checkbox" /> Course Books & Laptop Assigned in Asset Register</label>
                </div>
              </div>

              {/* 60-Day Notice Tracker Box */}
              <div className="hrms-card">
                <h3 className="hrms-card-title">📤 60-Day Notice Period & Clearance Checklist</h3>
                <p className="hrms-card-desc">Mandatory 2-month handover enforcement before full & final settlement.</p>
                
                <div className="hrms-notice-tracker-box">
                  <div className="hrms-notice-header">
                    <strong>Zameer Ahmed</strong> (Resigned on Aug 15, 2026)
                  </div>
                  <div className="hrms-progress-bar">
                    <div className="hrms-progress-fill" style={{ width: '35%' }}></div>
                  </div>
                  <small>Day 21 of 60 • Mandatory Last Working Date: <strong>15 October 2026</strong></small>
                </div>

                <div className="hrms-clearance-list">
                  <h4>4-Department Clearance Handover:</h4>
                  <label className="hrms-check-row"><input type="checkbox" defaultChecked /> 1. Academic Library: Cambridge Books Returned</label>
                  <label className="hrms-check-row"><input type="checkbox" /> 2. IT Lab: Key Card & Headphones Returned</label>
                  <label className="hrms-check-row"><input type="checkbox" /> 3. Admin: Office Locker Keys Handed Over</label>
                  <label className="hrms-check-row"><input type="checkbox" /> 4. Accounts: FnF Salary Settlement in INR (₹)</label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 5: INSTITUTE ASSET REGISTER ── */}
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
                  {assets.map(ast => (
                    <tr key={ast.id}>
                      <td><code>{ast.id}</code></td>
                      <td><strong>{ast.name}</strong></td>
                      <td><span className="hrms-dept-pill">{ast.category}</span></td>
                      <td>{ast.assignedTo}</td>
                      <td>₹{ast.cost.toLocaleString('en-IN')}</td>
                      <td>
                        <span className={`hrms-badge ${ast.condition.includes('Lost') ? 'badge-danger' : 'badge-paid'}`}>
                          {ast.condition}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* ── PRINTABLE PAYSLIP MODAL ── */}
      {selectedPayslip && (
        <div className="hrms-modal-overlay" onClick={() => setSelectedPayslip(null)}>
          <div className="hrms-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="payslip-a4-sheet">
              <div className="payslip-header">
                <div className="payslip-brand-logo">AMBRITS</div>
                <div className="payslip-company-details">
                  <h2>Ambrits IELTS & PTE Training Institute</h2>
                  <p>Official Monthly Compensation Voucher • August 2026</p>
                </div>
              </div>

              <div className="payslip-meta-grid">
                <div><strong>Employee:</strong> {selectedPayslip.name}</div>
                <div><strong>Employee ID:</strong> {selectedPayslip.employeeId}</div>
                <div><strong>Department:</strong> {selectedPayslip.department}</div>
                <div><strong>Working Days:</strong> {selectedPayslip.workingDays} Days</div>
              </div>

              <table className="payslip-table">
                <thead>
                  <tr>
                    <th>Earnings</th>
                    <th>Amount (₹)</th>
                    <th>Deductions</th>
                    <th>Amount (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Base Monthly Salary</td>
                    <td>₹{selectedPayslip.baseSalary.toLocaleString('en-IN')}</td>
                    <td>Loss of Pay (LOP)</td>
                    <td>₹{selectedPayslip.lopDeduction.toLocaleString('en-IN')}</td>
                  </tr>
                  <tr>
                    <td>Attendance Bonus</td>
                    <td>₹{selectedPayslip.customBonus.toLocaleString('en-IN')}</td>
                    <td>Asset / Other Deductions</td>
                    <td>₹{selectedPayslip.otherDeduction.toLocaleString('en-IN')}</td>
                  </tr>
                  <tr>
                    <td>Performance Incentive</td>
                    <td>₹{selectedPayslip.customIncentive.toLocaleString('en-IN')}</td>
                    <td>Tax / PF</td>
                    <td>₹0</td>
                  </tr>
                  <tr className="payslip-total-row">
                    <td><strong>Gross Earnings</strong></td>
                    <td><strong>₹{(selectedPayslip.baseSalary + selectedPayslip.customBonus + selectedPayslip.customIncentive).toLocaleString('en-IN')}</strong></td>
                    <td><strong>Total Deductions</strong></td>
                    <td><strong>₹{(selectedPayslip.lopDeduction + selectedPayslip.otherDeduction).toLocaleString('en-IN')}</strong></td>
                  </tr>
                </tbody>
              </table>

              <div className="payslip-net-box">
                <span>NET SALARY PAYABLE:</span>
                <span className="payslip-net-amount">₹{selectedPayslip.netPay.toLocaleString('en-IN')}</span>
              </div>

              <div className="payslip-footer-signatures">
                <div className="sign-line">Employee Signature</div>
                <div className="sign-line">Authorized HR Signature</div>
              </div>

              <div className="payslip-actions no-print">
                <button className="btn-print-action" onClick={() => window.print()}>🖨️ Print Payslip (A4)</button>
                <button className="btn-close-action" onClick={() => setSelectedPayslip(null)}>Close Window</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
