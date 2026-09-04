import React from 'react';

/**
 * KycChecklist — Onboarding document verification checklist for new employees.
 * 
 * Props:
 *   employeeName = string (name of new joiner)
 * 
 * Checklist items:
 *   1. Aadhaar Card / National ID Copy Verified
 *   2. PAN Card Verified
 *   3. Academic Degree & Transcripts Verified
 *   4. Employment Offer Letter Counter-Signed
 *   5. Bank Passbook / Cancelled Cheque Submitted
 *   6. Ambrits Code of Conduct & NDA Signed
 *   7. Course Books & Laptop Assigned in Asset Register
 * 
 * Styling: Checked = green text + strikethrough. Status badges per row.
 * 
 * TODO (Naymeen): Build checklist UI. See guide Section 4, File 8.
 */
export default function KycChecklist({ employeeName }) {
  return (
    <div className="hrms-card">
      <h3 className="hrms-card-title">📥 Onboarding KYC Verification Vault</h3>
      <p className="hrms-card-desc">
        Mandatory compliance documents for {employeeName || 'newly joined faculty'}.
      </p>
      {/* TODO: Checkbox list with status badges */}
      <p style={{ color: '#94a3b8', textAlign: 'center', padding: '20px' }}>
        🚧 KycChecklist — Build checklist (see guide Section 4, File 8)
      </p>
    </div>
  );
}
