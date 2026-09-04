// web/src/modules/hrms/hooks/useLifecycle.js
// KYC onboarding checklist + 60-day exit clearance state.
// Local state only — no DB until P4.

import { useState, useCallback } from 'react';

const DEFAULT_KYC_ITEMS = [
  { label: 'Aadhaar Card / National ID Copy Verified',   checked: false },
  { label: 'PAN Card Verified',                          checked: false },
  { label: 'Academic Degree & Transcripts Verified',     checked: false },
  { label: 'Employment Offer Letter Counter-Signed',     checked: false },
  { label: 'Bank Passbook / Cancelled Cheque Submitted', checked: false },
  { label: 'Ambrits Code of Conduct & NDA Signed',       checked: false },
  { label: 'Course Books & Laptop in Asset Register',    checked: false },
];

const DEFAULT_EXIT_ITEMS = [
  { label: 'Academic Library: Cambridge Books Returned',         checked: false },
  { label: 'IT Lab: Key Card & Headphones Returned',             checked: false },
  { label: 'Admin: Office Locker Keys Handed Over',              checked: false },
  { label: 'Accounts: Full & Final Salary Settlement (₹)',       checked: false },
];

export function useLifecycle() {
  const [kycItems, setKycItems]   = useState(DEFAULT_KYC_ITEMS);
  const [exitItems, setExitItems] = useState(DEFAULT_EXIT_ITEMS);

  const toggleKyc = useCallback((index) => {
    setKycItems(prev => prev.map((item, i) =>
      i === index ? { ...item, checked: !item.checked } : item
    ));
  }, []);

  const toggleExit = useCallback((index) => {
    setExitItems(prev => prev.map((item, i) =>
      i === index ? { ...item, checked: !item.checked } : item
    ));
  }, []);

  const kycComplete  = kycItems.every(i => i.checked);
  const exitComplete = exitItems.every(i => i.checked);

  return { kycItems, exitItems, toggleKyc, toggleExit, kycComplete, exitComplete };
}
