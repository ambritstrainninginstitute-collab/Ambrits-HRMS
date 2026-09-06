import React, { useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';

const DEFAULT_ITEMS = [
  { label: 'Aadhaar Card / National ID Copy Verified', status: 'Verified' },
  { label: 'PAN Card Verified', status: 'Verified' },
  { label: 'Academic Degree & Transcripts Verified', status: 'Pending' },
  { label: 'Employment Offer Letter Counter-Signed', status: 'Pending' },
  { label: 'Bank Passbook / Cancelled Cheque Submitted', status: 'Missing' },
  { label: 'Ambrits Code of Conduct & NDA Signed', status: 'Pending' },
  {
    label: 'Course Books & Laptop Assigned in Asset Register',
    status: 'Missing',
  },
];

const STATUS_CYCLE = ['Verified', 'Pending', 'Missing'];

/**
 * File 8: KycChecklist
 * Onboarding document verification checklist for new employees.
 *
 * Props:
 *   employeeName = string (e.g. 'Dr. Farooq Ahmed')
 *
 * Rows toggle between Verified/Pending via the checkbox; clicking the status
 * badge cycles Verified → Pending → Missing. Checked rows render green with a
 * strikethrough, matching the guide's styling rule.
 */
export default function KycChecklist({ employeeName }) {
  const [items, setItems] = useState(DEFAULT_ITEMS);

  const toggleVerified = (index) => {
    setItems((prev) =>
      prev.map((item, i) =>
        i === index
          ? {
              ...item,
              status: item.status === 'Verified' ? 'Pending' : 'Verified',
            }
          : item
      ),
    );
  };

  const cycleStatus = (index) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) {
          return item;
        }
        const next =
          STATUS_CYCLE[
            (STATUS_CYCLE.indexOf(item.status) + 1) % STATUS_CYCLE.length
          ];
        return { ...item, status: next };
      })
    );
  };

  const verifiedCount = items.filter(
    (item) => item.status === 'Verified'
  ).length;
  const progressPercent = Math.round((verifiedCount / items.length) * 100);

  return (
    <div className="hrms-card hrms-kyc-card">
      <h3 className="hrms-card-title"><HrmsIcon name="downloadIn" size={16} /> Onboarding KYC Verification Vault</h3>
      <p className="hrms-card-desc">
        {employeeName
          ? `Mandatory compliance documents for ${employeeName}.`
          : 'Mandatory compliance documents for newly joined faculty.'}
      </p>

      <div className="hrms-kyc-progress">
        <div className="hrms-kyc-progress-label">
          <span>
            {verifiedCount} of {items.length} documents verified
          </span>
          <span>{progressPercent}%</span>
        </div>
        <div className="hrms-progress-bar">
          <div
            className="hrms-progress-fill hrms-progress-green"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="hrms-kyc-list">
        {items.map((item, index) => {
          const isVerified = item.status === 'Verified';
          return (
            <div
              key={item.label}
              className={`hrms-kyc-row ${isVerified ? 'verified' : ''}`}
            >
              <label className="hrms-check-row">
                <input
                  type="checkbox"
                  checked={isVerified}
                  onChange={() => toggleVerified(index)}
                />
                <span className="hrms-kyc-label">{item.label}</span>
              </label>
              <button
                type="button"
                className={`hrms-badge hrms-status-badge badge-${item.status.toLowerCase()}`}
                onClick={() => cycleStatus(index)}
                title="Click to change status"
              >
                {item.status}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
