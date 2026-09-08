// web/src/modules/hrms/hooks/useOnboarding.js
// Tracks new faculty onboarding milestones, document KYC, and IT equipment issuance.

import { useState } from 'react';

const INITIAL_NEW_HIRES = [
  {
    id: 'onb-01',
    name: 'Nida Parveen',
    role: 'Admissions & Student Counselor',
    joiningDate: '2026-09-05',
    stepsTotal: 7,
    stepsCompleted: 3,
    documentsStatus: '2/4 Verified',
    itStatus: 'Tablet Assigned'
  },
  {
    id: 'onb-02',
    name: 'Arjun Reddy',
    role: 'Junior English Grammar Tutor',
    joiningDate: '2026-09-10',
    stepsTotal: 7,
    stepsCompleted: 1,
    documentsStatus: '1/4 Verified',
    itStatus: 'Pending Issue'
  }
];

export function useOnboarding() {
  const [newHires, setNewHires] = useState(INITIAL_NEW_HIRES);

  return {
    newHires,
    totalInProgress: newHires.length,
    documentsReadyCount: 3
  };
}
