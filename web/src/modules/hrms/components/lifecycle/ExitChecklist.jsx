import React, { useState } from 'react';
import { useHrmsConfig } from '../../config/HrmsConfig';
import FnFStatementModal from './FnFStatementModal';

const DEFAULT_DEPARTMENTS = [
  { id: 'library', name: 'Academic Library', item: 'Cambridge IELTS 14-19 Master Teacher Sets returned', checked: true, clearedBy: 'Habiba Sultana', liabilityCost: 4500 },
  { id: 'it', name: 'IT & Lab Equipment', item: 'Noise-Cancelling Headsets & Bio Keycard surrendered', checked: true, clearedBy: 'IT Lab Admin', liabilityCost: 3200 },
  { id: 'admin', name: 'Center Administration', item: 'Institute Locker Keys & Biometric access revoked', checked: false, clearedBy: 'Center Lead', liabilityCost: 500 },
  { id: 'accounts', name: 'Finance & Accounts', item: 'Full & Final (FnF) Salary & Gratuity ledger verified', checked: false, clearedBy: 'Accounts Mgr', liabilityCost: 0 },
];

export default function ExitChecklist({ employee = {} }) {
  const { config } = useHrmsConfig();
  const [departments, setDepartments] = useState(DEFAULT_DEPARTMENTS);
  const [showLetterPreview, setShowLetterPreview] = useState(false);
  const [showFnFModal, setShowFnFModal] = useState(false);

  const start = new Date(employee.noticeStartDate || '2026-08-15');
  const end = new Date(employee.expectedExitDate || '2026-10-15');
  const today = new Date();

  // Dynamic notice days from institute policy (Ambrits standard: 60)
  const totalDays = config.exitPolicy?.noticePeriodDays || config.noticePeriodDays || 60;
  const elapsedDays = Math.max(0, Math.min(totalDays, Math.floor((today - start) / (1000 * 60 * 60 * 24))));
  const remainingDays = totalDays - elapsedDays;
  const progressPercent = Math.round((elapsedDays / totalDays) * 100);

  const toggleDept = (id) => {
    setDepartments(prev => prev.map(d => d.id === id ? { ...d, checked: !d.checked } : d));
  };

  const allCleared = departments.every(d => d.checked);

  return (
    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
        <div>
          <span style={{ fontSize: '11px', background: '#fee2e2', color: '#b91c1c', padding: '3px 8px', borderRadius: '4px', fontWeight: 700, textTransform: 'uppercase' }}>
            Active {totalDays}-Day Notice Period
          </span>
          <h2 style={{ fontSize: '18px', fontWeight: 700, margin: '8px 0 2px 0', color: '#0f172a' }}>
            {employee.name || 'Amina Khatoon'} ({employee.employeeId || 'AMB-05'})
          </h2>
          <span style={{ fontSize: '13px', color: '#64748b' }}>
            {employee.role || 'Front Desk & Student Coordinator'} • {employee.department || 'Administration & Front Desk'}
          </span>
        </div>

        <div style={{ textAlign: 'right' }}>
          <span style={{
            fontSize: '12px', fontWeight: 700, padding: '4px 12px', borderRadius: '20px',
            background: allCleared ? '#dcfce7' : '#fef3c7',
            color: allCleared ? '#15803d' : '#b45309',
            border: `1px solid ${allCleared ? '#86efac' : '#fde68a'}`
          }}>
            {allCleared ? '✓ Ready for Full & Final Settlement' : `⏳ Clearance Incomplete (${departments.filter(d => d.checked).length}/4)`}
          </span>
        </div>
      </div>

      {/* 60-Day Notice Progress Bar */}
      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '16px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '8px' }}>
          <span>Notice Start: {employee.noticeStartDate || '15 Aug 2026'}</span>
          <span>Day {elapsedDays} of {totalDays} ({remainingDays} days remaining)</span>
          <span>Last Working Day: {employee.expectedExitDate || '15 Oct 2026'}</span>
        </div>
        <div style={{ width: '100%', height: '10px', background: '#e2e8f0', borderRadius: '5px', overflow: 'hidden' }}>
          <div style={{ width: `${progressPercent}%`, height: '100%', background: '#dc2626', transition: 'width 0.3s' }}></div>
        </div>
      </div>

      {/* 4-Department Clearance Checklist */}
      <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a', marginBottom: '14px' }}>
        Mandatory 4-Department Handover Protocol
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '24px' }}>
        {departments.map(dept => (
          <div
            key={dept.id}
            onClick={() => toggleDept(dept.id)}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '12px 16px', borderRadius: '6px', cursor: 'pointer',
              border: `1px solid ${dept.checked ? '#bbf7d0' : '#e2e8f0'}`,
              background: dept.checked ? '#f0fdf4' : '#fff',
              transition: 'background 0.15s'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <input
                type="checkbox"
                checked={dept.checked}
                onChange={() => {}} // handled by parent div
                style={{ width: '16px', height: '16px', cursor: 'pointer' }}
              />
              <div>
                <div style={{ fontSize: '13px', fontWeight: 700, color: dept.checked ? '#15803d' : '#0f172a', textDecoration: dept.checked ? 'line-through' : 'none' }}>
                  {dept.name}
                </div>
                <small style={{ color: '#64748b' }}>{dept.item}</small>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: '11px', color: dept.checked ? '#15803d' : '#94a3b8', fontWeight: 600 }}>
                {dept.checked ? `✓ Cleared by ${dept.clearedBy}` : 'Pending Handover'}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Actions: Generate Relieving / FnF letter */}
      <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
        <button
          onClick={() => setShowLetterPreview(prev => !prev)}
          style={{
            padding: '8px 16px', borderRadius: '6px', border: '1px solid #0284c7',
            background: '#f0f9ff', color: '#0284c7', fontSize: '13px', fontWeight: 700, cursor: 'pointer'
          }}
        >
          📄 {showLetterPreview ? 'Hide Relieving Letter' : 'Preview Relieving & Experience Letter'}
        </button>

        <button
          onClick={() => setShowFnFModal(true)}
          style={{
            padding: '8px 16px', borderRadius: '6px', border: 'none',
            background: '#0f172a', color: '#fff', fontSize: '13px', fontWeight: 700, cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: '6px'
          }}
        >
          💰 Generate & Print Full & Final (FnF) Statement
        </button>

        <span style={{ fontSize: '12px', color: '#64748b' }}>
          * Full & final settlement payment locked until all 4 departments confirm zero pending assets.
        </span>
      </div>

      {showFnFModal && (
        <FnFStatementModal
          employee={employee}
          config={config}
          clearanceDepartments={departments}
          allCleared={allCleared}
          onClose={() => setShowFnFModal(false)}
        />
      )}

      {/* Relieving Letter Modal Preview */}
      {showLetterPreview && (
        <div style={{ marginTop: '20px', padding: '24px', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#f8fafc', fontFamily: 'serif', lineHeight: '1.8' }}>
          <div style={{ textAlign: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 900 }}>AMBRITS IELTS & PTE TRAINING INSTITUTE</h3>
            <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>Hyderabad, Telangana • www.ambrits.com</p>
            <div style={{ borderBottom: '2px solid #0f172a', margin: '12px 0' }}></div>
            <strong style={{ fontSize: '14px', textTransform: 'uppercase', letterSpacing: '1px' }}>RELIEVING & SERVICE EXPERIENCE CERTIFICATE</strong>
          </div>
          <p>
            This is to certify that <strong>{employee.name || 'Amina Khatoon'}</strong> (Employee ID: {employee.employeeId || 'AMB-05'}) was employed with Ambrits Training Institute from <strong>{employee.joiningDate || '01 Nov 2022'}</strong> to <strong>{employee.expectedExitDate || '15 Oct 2026'}</strong> as <strong>{employee.role || 'Front Desk Coordinator'}</strong>.
          </p>
          <p>
            During her tenure, she demonstrated sincere dedication and exemplary conduct. All institute assets, equipment, and account dues have been satisfactorily handed over. We wish her continued success in her future endeavors.
          </p>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '40px' }}>
            <div>Date: {new Date().toLocaleDateString('en-IN')}</div>
            <div style={{ textAlign: 'right' }}>
              <strong>Authorized Signatory</strong><br/>
              Ambrits Training Institute
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
