// Onboarding record for a candidate moved to Joined. Shape matches what
// OnboardingTracker reads; every step starts pending and nothing is invented —
// unknown fields stay empty for HR to fill.
export const newHireFromCandidate = (c, employeeId) => ({
  id: `cand-${c.id}`,
  candidateId: c.id,
  employeeId,
  name: c.name || '',
  email: c.email || '',
  phone: c.phone || '',
  designation: c.position || '',
  department: c.department || '',
  location: 'Main Campus — Hyderabad',
  employmentType: 'Full-Time',
  joiningDate: new Date().toISOString().slice(0, 10),
  salary: null,
  manager: '',
  status: 'In Progress',
  notes: '',
  documents: {
    offerLetter: { sent: false, signed: false },
    appointmentLetter: { sent: false, signed: false },
    // The careers-site CV is already on file; HR still verifies it.
    cv: { uploaded: !!(c.files && (c.files.cv || c.files.resume)), verified: false },
    aadhaar: { uploaded: false, verified: false },
    degrees: { uploaded: false, verified: false },
    photos: { uploaded: !!(c.files && c.files.photo), verified: false },
    experienceLetter: { uploaded: false, verified: false },
    bankDetails: { uploaded: false, verified: false },
    taxInfo: { uploaded: false, verified: false },
  },
  itSetup: {
    email: { created: false, account: null },
    laptop: { allocated: false },
    software: [],
    access: { aims: false, lms: false, portal: false, biometric: false },
  },
  orientation: { scheduled: false, completed: false },
  training: [],
});
