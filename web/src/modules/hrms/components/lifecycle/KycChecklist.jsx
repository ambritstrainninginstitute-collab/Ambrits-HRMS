// web/src/modules/hrms/components/lifecycle/KycChecklist.jsx
// Onboarding document verification checklist & compliance vault for faculty.

import React, { useState } from 'react';

const INITIAL_KYC_ITEMS = [
  { id: 'aadhaar', label: 'Aadhaar Card / National ID Copy', authority: 'UIDAI Verified', checked: true },
  { id: 'pan', label: 'PAN Card Verification', authority: 'Income Tax Dept Format', checked: true },
  { id: 'degree', label: 'Master / Bachelor Degree Transcripts', authority: 'IELTS/PTE Certified Trainer', checked: true },
  { id: 'offer', label: 'Counter-Signed Appointment Letter', authority: 'HR & Management', checked: true },
  { id: 'bank', label: 'Bank Passbook / Cancelled Cheque', authority: 'NEFT Payout Verified', checked: false },
  { id: 'nda', label: 'Ambrits Institute Code of Conduct & NDA', authority: 'Legal Compliance', checked: true },
  { id: 'assets', label: 'Hardware & Cambridge Master Books Acceptance', authority: 'Asset Custody Signed', checked: false },
];

export default function KycChecklist({ employeeName = 'New Faculty Member' }) {
  const [items, setItems] = useState(INITIAL_KYC_ITEMS);

  const toggleItem = (id) => {
    setItems(prev => prev.map(item => item.id === id ? { ...item, checked: !item.checked } : item));
  };

  const verifiedCount = items.filter(i => i.checked).length;
  const isComplete = verifiedCount === items.length;

  return (
    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '18px' }}>
        <div>
          <span style={{ fontSize: '11px', background: '#e0f2fe', color: '#0369a1', padding: '3px 8px', borderRadius: '4px', fontWeight: 700, textTransform: 'uppercase' }}>
            Faculty Onboarding Vault
          </span>
          <h2 style={{ fontSize: '18px', fontWeight: 700, margin: '8px 0 2px 0', color: '#0f172a' }}>
            Document Verification Checklist — {employeeName}
          </h2>
          <span style={{ fontSize: '13px', color: '#64748b' }}>
            Mandatory statutory compliance before probation completion.
          </span>
        </div>

        <span style={{
          fontSize: '12px', fontWeight: 700, padding: '4px 12px', borderRadius: '20px',
          background: isComplete ? '#dcfce7' : '#fef3c7',
          color: isComplete ? '#15803d' : '#b45309',
          border: `1px solid ${isComplete ? '#86efac' : '#fde68a'}`
        }}>
          {isComplete ? '✓ All 7 Documents Verified' : `⏳ Pending Documents (${verifiedCount}/7)`}
        </span>
      </div>

      {/* Progress Bar */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: '#64748b', marginBottom: '6px' }}>
          <span>Compliance Progress</span>
          <span>{Math.round((verifiedCount / items.length) * 100)}% Complete</span>
        </div>
        <div style={{ width: '100%', height: '8px', background: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
          <div style={{ width: `${(verifiedCount / items.length) * 100}%`, height: '100%', background: isComplete ? '#16a34a' : '#2563eb', transition: 'width 0.3s' }} />
        </div>
      </div>

      {/* Checklist Items */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {items.map(item => (
          <div
            key={item.id}
            onClick={() => toggleItem(item.id)}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '12px 16px', borderRadius: '6px', cursor: 'pointer',
              border: `1px solid ${item.checked ? '#bbf7d0' : '#e2e8f0'}`,
              background: item.checked ? '#f0fdf4' : '#fff',
              transition: 'all 0.15s'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <input
                type="checkbox"
                checked={item.checked}
                onChange={() => {}} // handled by click
                style={{ width: '16px', height: '16px', cursor: 'pointer' }}
              />
              <div>
                <div style={{
                  fontSize: '13px', fontWeight: 600,
                  color: item.checked ? '#15803d' : '#0f172a',
                  textDecoration: item.checked ? 'line-through' : 'none'
                }}>
                  {item.label}
                </div>
                <small style={{ color: '#64748b' }}>{item.authority}</small>
              </div>
            </div>

            <span style={{
              fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '4px',
              background: item.checked ? '#dcfce7' : '#fef3c7',
              color: item.checked ? '#166534' : '#92400e'
            }}>
              {item.checked ? 'Verified ✓' : 'Upload Pending'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
