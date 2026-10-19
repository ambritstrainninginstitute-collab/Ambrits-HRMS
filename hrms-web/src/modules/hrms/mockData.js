// web/src/modules/hrms/mockData.js
// Ambrits HRMS — Master Production & Fallback Data Store (INR / ₹ Standard)
// Real Active Faculty & Staff + Dynamic 30-Day Salary Cycles + Mock ATS Recruitment Pipeline

export const initialOfficeSettings = {
  allowManualWebPunch: false, // Emergency fallback toggle controlled by Admin
  instituteName: 'Ambrits Training Hub',
  currency: 'INR',
  currencySymbol: '₹',
  gracePeriodMinutes: 15,
  workingDaysPerMonth: 26,
  standardWorkingHours: 9,
};

export const PAYROLL_CYCLE = 'Current 30-Day Cycle';

// ═══════════════════════════════════════════════════════════
// REAL ACTIVE AMBRITS EMPLOYEES & FACULTY
// ═══════════════════════════════════════════════════════════
export const initialEmployees = [];

export const initialPayrollComponents = {};

export const initialPayrollRecords = [];

// ═══════════════════════════════════════════════════════════
// RECRUITMENT / ATS PIPELINE (DEMO APPLICANTS & OPENINGS)
// ═══════════════════════════════════════════════════════════
export const getRelativeDate = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
};

export const initialOpenPositions = [
  { id: 'JOB-01', title: 'IELTS Speaking Evaluator', department: 'Academic Faculty & Counseling', location: 'Main Campus — Hyderabad', type: 'Full-Time', openings: 1, priority: 'High Priority', postedDate: getRelativeDate(-8), status: 'Active', experience: '3-5 Years' },
  { id: 'JOB-02', title: 'PTE Speaking Trainer', department: 'Overseas & PTE Faculty', location: 'Main Campus — Hyderabad', type: 'Full-Time', openings: 2, priority: 'High Priority', postedDate: getRelativeDate(-8), status: 'Active', experience: '2-4 Years' },
  { id: 'JOB-03', title: 'Academic Counselor', department: 'Student Counseling & Admissions', location: 'Main Campus — Hyderabad', type: 'Full-Time', openings: 1, priority: 'Active', postedDate: getRelativeDate(-7), status: 'Active', experience: '2+ Years' },
  { id: 'JOB-04', title: 'Front Desk & Student Support', department: 'Campus Operations', location: 'Main Campus — Hyderabad', type: 'Full-Time', openings: 1, priority: 'Active', postedDate: getRelativeDate(-6), status: 'Active', experience: '1-3 Years' },
];

export const initialCandidates = [
  {
    id: 'CAND-01',
    name: 'Mirza Tanveer Baig',
    email: 'tanveer.baig@gmail.com',
    phone: '+91 98480 22341',
    position: 'IELTS Speaking Evaluator',
    department: 'Academic Faculty & Counseling',
    experienceYears: 4,
    expectedSalary: 50000,
    status: 'Applied',
    pipelineStage: 'Applied',
    appliedDate: getRelativeDate(-3),
    source: 'Google Form Applicant',
    rating: 4.5,
    resume: 'Resume_Tanveer_Baig_IELTS.pdf',
    qualification: 'MA English Literature, IELTS Band 8.0'
  },
  {
    id: 'CAND-02',
    name: 'Farhan Azhar',
    email: 'farhan.azhar@gmail.com',
    phone: '+91 99887 11223',
    position: 'PTE Speaking Trainer',
    department: 'Overseas & PTE Faculty',
    experienceYears: 3,
    expectedSalary: 45000,
    status: 'Shortlisted',
    pipelineStage: 'Shortlisted',
    appliedDate: getRelativeDate(-4),
    source: 'Google Form Applicant',
    rating: 4.8,
    resume: 'Resume_Farhan_Azhar_PTE.pdf',
    qualification: 'Pearson Certified Trainer, PTE 84'
  },
  {
    id: 'CAND-03',
    name: 'Sumera Anjum',
    email: 'sumera.anjum@gmail.com',
    phone: '+91 97000 44556',
    position: 'Academic Counselor',
    department: 'Student Counseling & Admissions',
    experienceYears: 5,
    expectedSalary: 42000,
    status: 'Interview Scheduled',
    pipelineStage: 'Interview',
    appliedDate: getRelativeDate(-5),
    source: 'Google Form Applicant',
    rating: 4.6,
    resume: 'Resume_Sumera_Counselor.pdf',
    qualification: 'MBA, 5 Yrs Study Abroad Counseling'
  },
  {
    id: 'CAND-04',
    name: 'Ahmad Khan',
    email: 'ahmad.khan@gmail.com',
    phone: '+91 91234 56789',
    position: 'PTE Speaking Trainer',
    department: 'Overseas & PTE Faculty',
    experienceYears: 4,
    expectedSalary: 48000,
    status: 'Offered',
    pipelineStage: 'Offer',
    appliedDate: getRelativeDate(-9),
    source: 'Google Form Applicant',
    rating: 4.9,
    resume: 'Resume_Ahmad_Khan.pdf',
    qualification: 'CELTA Certified, Pearson PTE Lead'
  },
  {
    id: 'CAND-05',
    name: 'Mohammed Adil',
    email: 'adil.faculty@ambrits.com',
    phone: '+91 98490 12345',
    position: 'IELTS Speaking Evaluator',
    department: 'Academic Faculty & Counseling',
    experienceYears: 6,
    expectedSalary: 52000,
    status: 'Hired',
    pipelineStage: 'Joined',
    appliedDate: getRelativeDate(-14),
    source: 'Direct Portal',
    rating: 5.0,
    resume: 'Resume_Adil_IELTS_Lead.pdf',
    qualification: 'Master of TESOL, IELTS Band 8.5'
  },
];

export const initialInterviews = [
  {
    id: 'INT-01',
    candidateId: 'CAND-03',
    candidateName: 'Sumera Anjum',
    position: 'Academic Counselor',
    round: 'Counseling Mock & Case Evaluation',
    date: getRelativeDate(1),
    time: '11:30',
    mode: 'On-site',
    interviewer: 'AL Hannan',
    status: 'Scheduled',
    feedback: null,
    score: null
  },
  {
    id: 'INT-02',
    candidateId: 'CAND-02',
    candidateName: 'Farhan Azhar',
    position: 'PTE Speaking Trainer',
    round: 'Teaching Demo & Accent Scoring',
    date: getRelativeDate(2),
    time: '14:00',
    mode: 'On-site',
    interviewer: 'SYID',
    status: 'Scheduled',
    feedback: null,
    score: null
  }
];

// Institute Assets — Empty in production until assets are registered and allocated
export const initialAssets = [];

// Active faculty members directory definition (5 scheduled staff)
export const ACTIVE_FACULTY_MEMBERS = [
  { employeeId: 'AMB-001', employeeName: 'Habiba', department: 'Academic Faculty & Counseling', shift: '09:00 - 18:00', hikvisionId: '2' },
  { employeeId: 'AMB-002', employeeName: 'AL Hannan', department: 'Student Counseling & Admissions', shift: '09:00 - 18:00', hikvisionId: '3' },
  { employeeId: 'AMB-005', employeeName: 'Sabita', department: 'Campus Operations', shift: '08:30 - 17:30', hikvisionId: '6' },
  { employeeId: 'AMB-003', employeeName: 'Safa Mahveen', department: 'Academic Faculty', shift: '09:00 - 18:00', hikvisionId: '4' },
  { employeeId: 'AMB-004', employeeName: 'SYID', department: 'Overseas & PTE Faculty', shift: '09:00 - 18:00', hikvisionId: '5' },
];

// Today's actual faculty attendance punches (AL Hannan did not come today -> not checked in)
export const FACULTY_ATTENDANCE_ROSTER = [
  {
    id: 'rec_today_habiba',
    employeeId: 'AMB-QRGM',
    userId: 'AMB-QRGM',
    employeeName: 'Habiba',
    department: 'Academic Faculty & Counseling',
    shift: '09:00 - 18:00',
    inTimeStr: '08:48 AM',
    checkInTime: `${getRelativeDate(0)}T08:48:00`,
    checkInTimeMs: new Date(`${getRelativeDate(0)}T08:48:00`).getTime(),
    checkOutTime: null,
    checkOutTimeMs: null,
    workStatus: 'working',
    status: 'present',
    source: 'Hikvision DS-K1T341AMF (Banjara Hills)',
    hikvisionId: '102',
    date: getRelativeDate(0),
    grossHours: 8.2,
    totalHours: 8.2,
  },
  {
    id: 'rec_today_sabita',
    employeeId: 'AMB-005',
    userId: 'AMB-005',
    employeeName: 'Sabita',
    department: 'Campus Operations',
    shift: '08:30 - 17:30',
    inTimeStr: '08:28 AM',
    checkInTime: `${getRelativeDate(0)}T08:28:00`,
    checkInTimeMs: new Date(`${getRelativeDate(0)}T08:28:00`).getTime(),
    checkOutTime: null,
    checkOutTimeMs: null,
    workStatus: 'working',
    status: 'present',
    source: 'Hikvision DS-K1T341AMF (Banjara Hills)',
    hikvisionId: '105',
    date: getRelativeDate(0),
    grossHours: 8.5,
    totalHours: 8.5,
  },
  {
    id: 'rec_today_safa',
    employeeId: 'AMB-M4QR',
    userId: 'AMB-M4QR',
    employeeName: 'Safa Mahveen',
    department: 'Academic Faculty',
    shift: '09:00 - 18:00',
    inTimeStr: '09:22 AM',
    checkInTime: `${getRelativeDate(0)}T09:22:00`,
    checkInTimeMs: new Date(`${getRelativeDate(0)}T09:22:00`).getTime(),
    checkOutTime: null,
    checkOutTimeMs: null,
    workStatus: 'working',
    status: 'late',
    source: 'Hikvision DS-K1T341AMF (Mehdipatnam)',
    hikvisionId: '103',
    date: getRelativeDate(0),
    grossHours: 7.6,
    totalHours: 7.6,
  },
  {
    id: 'rec_today_syid',
    employeeId: 'AMB-004',
    userId: 'AMB-004',
    employeeName: 'SYID',
    department: 'Overseas & PTE Faculty',
    shift: '09:00 - 18:00',
    inTimeStr: '09:02 AM',
    checkInTime: `${getRelativeDate(0)}T09:02:00`,
    checkInTimeMs: new Date(`${getRelativeDate(0)}T09:02:00`).getTime(),
    checkOutTime: null,
    checkOutTimeMs: null,
    workStatus: 'client_visit',
    status: 'present',
    source: 'Mobile GPS Check-in (Client Visit)',
    hikvisionId: '104',
    date: getRelativeDate(0),
    grossHours: 8.0,
    totalHours: 8.0,
  },
];

// Live Attendance — Default populated with the 5 active real faculty members
export const initialAttendanceToday = [...FACULTY_ATTENDANCE_ROSTER];

// Helper to generate a multi-day attendance history register for the 5 active faculty
const generateHistoryRegister = () => {
  const list = [...FACULTY_ATTENDANCE_ROSTER];
  // Generate past 14 days
  for (let d = 1; d <= 14; d++) {
    const dk = getRelativeDate(-d);
    const dayOfWeek = new Date(dk).getDay(); // 0 = Sunday
    if (dayOfWeek === 0) continue; // Skip Sunday

    ACTIVE_FACULTY_MEMBERS.forEach((emp, idx) => {
      // Habitual pattern: Sabita in 08:30, Habiba in 08:50, Hannan in 08:55, SYID in 09:00, Safa sometimes late
      const isLateDay = idx === 3 && d % 3 === 0;
      const inHour = idx === 2 ? '08:30' : (isLateDay ? '09:25' : '08:52');
      const outHour = idx === 2 ? '17:35' : '18:05';
      list.push({
        id: `rec_${dk}_${emp.employeeId}`,
        employeeId: emp.employeeId,
        userId: emp.employeeId,
        employeeName: emp.employeeName,
        department: emp.department,
        shift: emp.shift,
        inTimeStr: inHour,
        outTimeStr: outHour,
        checkInTime: `${dk}T${inHour}:00`,
        checkInTimeMs: new Date(`${dk}T${inHour}:00`).getTime(),
        checkOutTime: `${dk}T${outHour}:00`,
        checkOutTimeMs: new Date(`${dk}T${outHour}:00`).getTime(),
        workStatus: 'offline',
        status: isLateDay ? 'late' : 'present',
        source: 'Hikvision DS-K1T341AMF Terminal',
        hikvisionId: emp.hikvisionId,
        date: dk,
        grossHours: 8.5,
        totalHours: 8.5,
      });
    });
  }
  return list;
};

export const initialAttendanceRegister = generateHistoryRegister();

// Approvals Queue — Default active requests
export const initialApprovals = [
  {
    id: 'APP-01',
    type: 'Regularization',
    employeeId: 'AMB-M4QR',
    employeeName: 'Safa Mahveen',
    department: 'Academic Faculty',
    date: getRelativeDate(-1),
    requestedTime: '18:05',
    reason: 'Biometric device timeout during evening departure. Completed student feedback session.',
    status: 'Pending',
    submittedAt: `${getRelativeDate(-1)}T18:15:00`,
  },
  {
    id: 'APP-02',
    type: 'Leave',
    employeeId: 'AMB-002',
    employeeName: 'AL Hannan',
    department: 'Student Counseling & Admissions',
    leaveType: 'Casual Leave',
    fromDate: getRelativeDate(3),
    toDate: getRelativeDate(4),
    days: 2,
    reason: 'Family event out of station. Work handover aligned with student counseling team.',
    status: 'Pending',
    submittedAt: `${getRelativeDate(-1)}T11:00:00`,
  },
];

// ═══════════════════════════════════════════════════════════
// ORGANIZATION & CAMPUS STRUCTURE
// ═══════════════════════════════════════════════════════════
export const initialLocations = [
  { id: 'LOC-01', name: 'Main Campus — Hyderabad', type: 'Head Office', address: 'Plot 45, Road No. 2, Banjara Hills, Hyderabad, Telangana 500034', city: 'Hyderabad', manager: 'Rashad Ahmed', headcount: 5 },
  { id: 'LOC-02', name: 'Ambrits Tech Center — Mehdipatnam', type: 'Training Center', address: '3rd Floor, Ambrits Complex, Mehdipatnam, Hyderabad 500028', city: 'Hyderabad', manager: 'Habiba', headcount: 3 },
];

export const initialDepartments = [
  { id: 'DEP-01', name: 'Academic Faculty & Counseling', parent: null, head: 'AMB-001', costCenter: 'CC-ACAD', headcount: 2, budget: '₹18,00,000', established: '2022-01-01' },
  { id: 'DEP-02', name: 'Student Counseling & Admissions', parent: null, head: 'AMB-002', costCenter: 'CC-ADM', headcount: 1, budget: '₹10,00,000', established: '2022-01-01' },
  { id: 'DEP-03', name: 'Overseas & PTE Faculty', parent: null, head: 'AMB-004', costCenter: 'CC-PTE', headcount: 1, budget: '₹8,00,000', established: '2023-01-01' },
  { id: 'DEP-04', name: 'Campus Operations', parent: null, head: 'AMB-005', costCenter: 'CC-OPS', headcount: 1, budget: '₹4,50,000', established: '2022-01-01' },
];

export const initialDesignations = [
  { id: 'DES-01', title: 'Senior Counselor & Faculty Lead', department: 'Academic Faculty & Counseling', grade: 'L4 — Lead', level: 'L4', band: '₹65,000 – ₹85,000', minSalary: 65000, maxSalary: 85000, headcount: 1 },
  { id: 'DES-02', title: 'Counselor / Admissions', department: 'Student Counseling & Admissions', grade: 'L3 — Senior', level: 'L3', band: '₹40,000 – ₹55,000', minSalary: 40000, maxSalary: 55000, headcount: 1 },
  { id: 'DES-03', title: 'Faculty Trainer', department: 'Academic Faculty', grade: 'L2 — Faculty', level: 'L2', band: '₹38,000 – ₹50,000', minSalary: 38000, maxSalary: 50000, headcount: 1 },
  { id: 'DES-04', title: 'Overseas Specialist', department: 'Overseas & PTE Faculty', grade: 'L3 — Senior', level: 'L3', band: '₹45,000 – ₹60,000', minSalary: 45000, maxSalary: 60000, headcount: 1 },
  { id: 'DES-05', title: 'Campus Facilities & Support', department: 'Campus Operations', grade: 'L1 — Staff', level: 'L1', band: '₹20,000 – ₹28,000', minSalary: 20000, maxSalary: 28000, headcount: 1 },
];

export const initialOrgHierarchy = {
  id: 'ORG-ROOT',
  name: 'Rashad Ahmed',
  title: 'Owner & Director',
  department: 'Executive Board',
  tag: 'CEO / Governing Body',
  children: [
    {
      id: 'AMB-001',
      name: 'Habiba',
      title: 'Senior Counselor & Faculty Lead',
      department: 'Academic Faculty & Counseling',
      tag: 'Department Head',
      children: [
        {
          id: 'AMB-003',
          name: 'Safa Mahveen',
          title: 'Faculty Trainer',
          department: 'Academic Faculty',
          tag: 'Employee',
          children: [],
        },
      ],
    },
    {
      id: 'AMB-002',
      name: 'AL Hannan',
      title: 'Counselor / Admissions',
      department: 'Student Counseling & Admissions',
      tag: 'Department Head',
      children: [],
    },
    {
      id: 'AMB-004',
      name: 'SYID',
      title: 'Overseas Specialist',
      department: 'Overseas & PTE Faculty',
      tag: 'Department Head',
      children: [],
    },
    {
      id: 'AMB-005',
      name: 'Sabita',
      title: 'Campus Facilities & Support',
      department: 'Campus Operations',
      tag: 'Employee',
      children: [],
    },
  ],
};

// ═══════════════════════════════════════════════════════════
// SHIFTS & WORK SCHEDULES
// ═══════════════════════════════════════════════════════════
export const initialShifts = [
  { id: 'SHF-HANNAN', name: 'Counseling & Admissions (AL Hannan)', type: 'Custom', startTime: '10:00', endTime: '22:00', start: '10:00', end: '22:00', gracePeriodMinutes: 15, graceMinutes: 15, workingHours: 12, breakDurationMinutes: 60, weeklyOff: 'Sunday', isDefault: false, assignedStaff: 'AL Hannan' },
  { id: 'SHF-SYID', name: 'Overseas & PTE Faculty (SYID)', type: 'Custom', startTime: '07:00', endTime: '17:30', start: '07:00', end: '17:30', gracePeriodMinutes: 15, graceMinutes: 15, workingHours: 10.5, breakDurationMinutes: 60, weeklyOff: 'Saturday, Sunday', isDefault: false, assignedStaff: 'SYID' },
  { id: 'SHF-HABIBA', name: 'Senior Faculty & Ops (Habiba)', type: 'Custom', startTime: '08:00', endTime: '17:00', start: '08:00', end: '17:00', gracePeriodMinutes: 10, graceMinutes: 10, workingHours: 9, breakDurationMinutes: 60, weeklyOff: 'Sunday', isDefault: false, assignedStaff: 'Habiba', saturdayShift: '10:00 – 18:00' },
  { id: 'SHF-SAFA', name: 'Academic Faculty (Safa Mahveen)', type: 'Custom', startTime: '08:30', endTime: '18:30', start: '08:30', end: '18:30', gracePeriodMinutes: 15, graceMinutes: 15, workingHours: 10, breakDurationMinutes: 60, weeklyOff: 'Sunday', isDefault: false, assignedStaff: 'Safa Mahveen', saturdayShift: '10:00 – 16:00' },
  { id: 'SHF-SABITA', name: 'Campus Operations (Sabita)', type: 'Custom', startTime: '11:00', endTime: '18:00', start: '11:00', end: '18:00', gracePeriodMinutes: 15, graceMinutes: 15, workingHours: 7, breakDurationMinutes: 45, weeklyOff: 'Sunday', isDefault: false, assignedStaff: 'Sabita', coverLateTime: true },
  { id: 'SHF-GEN', name: 'General Faculty Shift', type: 'General', startTime: '09:00', endTime: '18:00', start: '09:00', end: '18:00', gracePeriodMinutes: 15, graceMinutes: 15, workingHours: 9, breakDurationMinutes: 45, weeklyOff: 'Sunday', isDefault: true },
];

export const initialShiftAssignments = [];

export const initialShiftSwaps = [];

// ═══════════════════════════════════════════════════════════
// LEAVE POLICIES & REQUESTS
// ═══════════════════════════════════════════════════════════
export const initialLeaveTypes = [
  { id: 'CL', code: 'CL', name: 'Casual Leave', totalPerYear: 12, quota: 12, paid: true, carryForward: false, color: '#3B82F6' },
  { id: 'SL', code: 'SL', name: 'Sick Leave', totalPerYear: 8, quota: 8, paid: true, carryForward: false, color: '#EF4444' },
  { id: 'EL', code: 'EL', name: 'Earned Leave', totalPerYear: 10, quota: 10, paid: true, carryForward: true, color: '#10B981' },
  { id: 'AL', code: 'AL', name: 'Annual Leave', totalPerYear: 15, quota: 15, paid: true, carryForward: true, color: '#0D9488' },
  { id: 'ML', code: 'ML', name: 'Maternity Leave', totalPerYear: 182, quota: 182, paid: true, carryForward: false, color: '#EC4899' },
  { id: 'PL', code: 'PL', name: 'Paternity Leave', totalPerYear: 15, quota: 15, paid: true, carryForward: false, color: '#7C3AED' },
  { id: 'LOP', code: 'LOP', name: 'Loss of Pay (Unpaid)', totalPerYear: 30, quota: 30, paid: false, carryForward: false, color: '#F59E0B' },
  { id: 'COMP', code: 'COMP', name: 'Compensatory Off', totalPerYear: 4, quota: 4, paid: true, carryForward: false, color: '#8B5CF6' },
];

export const initialLeaveRequests = [
  {
    id: 'LV-01',
    employeeId: 'AMB-002',
    employeeName: 'AL Hannan',
    leaveType: 'Casual Leave',
    fromDate: getRelativeDate(3),
    toDate: getRelativeDate(4),
    days: 2,
    reason: 'Family wedding out of town. Student counseling sessions rescheduled.',
    status: 'Pending',
    appliedOn: getRelativeDate(-1),
  },
  {
    id: 'LV-02',
    employeeId: 'AMB-005',
    employeeName: 'Sabita',
    leaveType: 'Sick Leave',
    fromDate: getRelativeDate(-7),
    toDate: getRelativeDate(-6),
    days: 2,
    reason: 'Medical rest per physician prescription.',
    status: 'Approved',
    appliedOn: getRelativeDate(-8),
    approvedBy: 'Habiba',
  },
];

// ═══════════════════════════════════════════════════════════
// ONBOARDING (NEW HIRES FROM ATS)
// ═══════════════════════════════════════════════════════════
export const ONBOARDING_STEPS = [
  { id: 'OB-1', label: 'Offer / Appointment Letter', category: 'Documents', key: 'offerLetter' },
  { id: 'OB-2', label: 'CV / Resume', category: 'Documents', key: 'cv' },
  { id: 'OB-3', label: 'Aadhaar / ID Verification', category: 'Documents', key: 'aadhaar' },
  { id: 'OB-4', label: 'Educational Certificates', category: 'Documents', key: 'degrees' },
  { id: 'OB-5', label: 'Passport Size Photos', category: 'Documents', key: 'photos' },
  { id: 'OB-6', label: 'Experience Letter', category: 'Documents', key: 'experienceLetter' },
  { id: 'OB-7', label: 'Bank Account Details', category: 'Financial', key: 'bankDetails' },
  { id: 'OB-8', label: 'PAN Card Information', category: 'Financial', key: 'taxInfo' },
  { id: 'OB-9', label: 'Institute Email Created', category: 'IT Setup', key: 'email' },
  { id: 'OB-10', label: 'Laptop / Equipment Allocated', category: 'IT Setup', key: 'laptop' },
  { id: 'OB-11', label: 'Manager Assigned', category: 'HR', key: 'manager' },
  { id: 'OB-12', label: 'Orientation Completed', category: 'HR', key: 'orientation' },
  { id: 'OB-13', label: 'Teaching Demo & Training Assigned', category: 'Training', key: 'training' },
  { id: 'OB-14', label: 'Code of Conduct Acknowledged', category: 'Documents', key: 'codeOfConduct' },
  { id: 'OB-15', label: 'Background Verification', category: 'HR', key: 'bgv' },
  { id: 'OB-16', label: 'Ready to Start Batches', category: 'Final', key: 'ready' },
];

export const initialNewHires = [
  {
    id: 'NH-01',
    name: 'Mohammed Adil',
    email: 'adil.faculty@ambrits.com',
    phone: '+91 98490 12345',
    designation: 'IELTS Speaking Evaluator',
    department: 'Academic Faculty & Counseling',
    location: 'Main Campus — Hyderabad',
    joiningDate: getRelativeDate(1), // Tomorrow!
    salary: '₹52,000 / month',
    manager: 'Habiba (Senior Counselor & Faculty Lead)',
    status: 'In Progress',
    notes: 'Offer accepted. Cambridge IELTS teacher kit and laptop ready at Banjara Hills campus.',
    documents: {
      offerLetter: { sent: true, signed: true, date: getRelativeDate(-7) },
      appointmentLetter: { sent: true, signed: true, date: getRelativeDate(-3) },
      cv: { uploaded: true, verified: true },
      aadhaar: { uploaded: true, verified: true },
      degrees: { uploaded: true, verified: true },
      photos: { uploaded: true, verified: true },
      experienceLetter: { uploaded: true, verified: true },
      bankDetails: { uploaded: true, verified: true },
      taxInfo: { uploaded: true, verified: false },
    },
    itSetup: {
      email: { created: true, account: 'adil.faculty@ambrits.com' },
      laptop: { allocated: true, assetId: 'AST-DEL-04', model: 'Dell Latitude 5420' },
      access: { aims: true, lms: true, portal: true, biometric: false },
    },
    orientation: { scheduled: true, completed: false, date: getRelativeDate(1), time: '10:00 AM' },
    training: [
      { id: 'TR-01', title: 'Ambrits IELTS Speaking Rubric Calibration', trainer: 'Habiba', status: 'Scheduled', date: getRelativeDate(1) },
      { id: 'TR-02', title: 'LMS Portal & Student Assessment Tool', trainer: 'Safa Mahveen', status: 'Scheduled', date: getRelativeDate(2) },
    ],
  },
  {
    id: 'NH-02',
    name: 'Zainab Mirza',
    email: 'zainab.counselor@ambrits.com',
    phone: '+91 97001 88921',
    designation: 'Academic Counselor',
    department: 'Student Counseling & Admissions',
    location: 'Main Campus — Hyderabad',
    joiningDate: getRelativeDate(1), // Tomorrow!
    salary: '₹40,000 / month',
    manager: 'AL Hannan (Counselor / Admissions Lead)',
    status: 'In Progress',
    notes: 'Documentation verified. Orientation batch scheduled with student admissions team.',
    documents: {
      offerLetter: { sent: true, signed: true, date: getRelativeDate(-6) },
      appointmentLetter: { sent: true, signed: true, date: getRelativeDate(-2) },
      cv: { uploaded: true, verified: true },
      aadhaar: { uploaded: true, verified: true },
      degrees: { uploaded: true, verified: true },
      photos: { uploaded: true, verified: false },
      experienceLetter: { uploaded: true, verified: false },
      bankDetails: { uploaded: true, verified: true },
      taxInfo: { uploaded: true, verified: true },
    },
    itSetup: {
      email: { created: true, account: 'zainab.counselor@ambrits.com' },
      laptop: { allocated: true, assetId: 'AST-MOB-02', model: 'Counselor Workstation & SIM' },
      access: { aims: true, lms: true, portal: true, biometric: true },
    },
    orientation: { scheduled: true, completed: false, date: getRelativeDate(1), time: '11:30 AM' },
    training: [
      { id: 'TR-03', title: 'Study Abroad Program & Visa Score Prereqs', trainer: 'AL Hannan', status: 'Scheduled', date: getRelativeDate(1) },
      { id: 'TR-04', title: 'Student Inquiry Follow-up Workflow', trainer: 'AL Hannan', status: 'Pending', date: getRelativeDate(3) },
    ],
  },
];

// ═══════════════════════════════════════════════════════════
// EMPLOYEE DOCUMENTS & VAULT
// ═══════════════════════════════════════════════════════════
export const DOCUMENT_CATEGORIES = ['Resume', 'Identity', 'Offer Letter', 'Appointment Letter', 'Experience Letter', 'Relieving Letter', 'Salary Documents', 'Certificates', 'Agreements'];

// ═══════════════════════════════════════════════════════════
// HR LETTERS
// ═══════════════════════════════════════════════════════════
export const LETTER_TEMPLATES = [
  { id: 'LT-OFF', name: 'Offer Letter', icon: 'fileText', description: 'Unified employment offer incorporating Section II (Roles & Responsibilities) and Section III (Code of Conduct).', fields: ['position', 'department', 'salary', 'joiningDate', 'location', 'validTill'] },
  { id: 'LT-APT', name: 'Appointment Letter', icon: 'idCard', fields: ['employeeId', 'position', 'department', 'salary', 'joiningDate', 'probationMonths', 'employmentType', 'manager', 'panNumber'] },
  { id: 'LT-INC', name: 'Increment Letter', icon: 'banknote', fields: ['employeeId', 'oldSalary', 'newSalary', 'effectiveDate'] },
  { id: 'LT-EXP', name: 'Experience Letter', icon: 'fileText', fields: ['employeeId', 'joiningDate', 'lastWorkingDate', 'position'] },
  { id: 'LT-REL', name: 'Relieving Letter', icon: 'logout', fields: ['employeeId', 'joiningDate', 'lastWorkingDate', 'position'] },
  { id: 'LT-SAL', name: 'Salary Certificate', icon: 'wallet', fields: ['employeeId', 'position', 'salary', 'panNumber', 'purpose'] },
  { id: 'LT-COC', name: 'Code of Conduct', icon: 'shield', description: 'Standard institutional code of conduct (also included in Offer Letter).', fields: ['employeeId', 'position', 'department', 'joiningDate'] },
  { id: 'LT-RNR', name: 'Roles & Responsibilities', icon: 'clipboardList', description: 'Detailed role responsibilities and duties (also included in Offer Letter).', fields: ['employeeId', 'position', 'department', 'joiningDate'] },
  // Empty letterhead with the signature and stamp: HR types or pastes the whole letter. No employee needed.
  { id: 'LT-BLANK', name: 'Blank Letter', icon: 'fileText', description: 'Letterhead with signature and stamp, empty. Type or paste any letter.', fields: [] },
];

// ═══════════════════════════════════════════════════════════
// HELPDESK TICKETS
// ═══════════════════════════════════════════════════════════
export const HELPDESK_CATEGORIES = ['Salary Certificate', 'Student Incentive Verification', 'Attendance Regularization', 'Profile Update', 'Resource Request'];

export const initialHelpdeskTickets = [];

// ═══════════════════════════════════════════════════════════
// OFFBOARDING
// ═══════════════════════════════════════════════════════════
export const OFFBOARDING_STAGES = ['Resignation', 'Notice Period', 'Handover', 'Clearance', 'Asset Return', 'F&F Settlement', 'Relieving Letter'];

export const initialExitCases = [];

export const initialHolidays = [
  { date: '2026-01-26', name: 'Republic Day', type: 'Gazetted' },
  { date: '2026-08-15', name: 'Independence Day', type: 'Gazetted' },
  { date: '2026-09-25', name: 'Ganesh Chaturthi', type: 'Festival' },
  { date: '2026-10-02', name: 'Gandhi Jayanti', type: 'Gazetted' },
  { date: '2026-11-08', name: 'Diwali', type: 'Festival' },
];

export const ESS_EMPLOYEE_ID = 'AMB-QRGM'; // Default logged-in persona: Habiba
export const MANAGER_ID = 'AMB-QRGM';      // Habiba leads Academic Faculty


// Biometric Terminals — client currently runs 1 branch (Banjara Hills).
// Add more entries here when a new branch/terminal actually goes live.
export const initialBiometricDevices = [
  {
    id: 'DEV-01',
    name: 'Main Entrance Terminal (Banjara Hills)',
    model: 'Hikvision DS-K1T341AMF Face & Fingerprint',
    status: 'Online',
    location: 'Banjara Hills Main Reception',
    lastSync: '2026-09-08T09:15:00',
    punchesToday: 6,
  },
];

// Attendance Regularization & Corrections
export const initialCorrections = [
  {
    id: 'CORR-01',
    employeeId: 'AMB-M4QR',
    employeeName: 'Safa Mahveen',
    department: 'Academic Faculty',
    date: getRelativeDate(-1),
    checkInTime: '09:00',
    checkOutTime: '18:05',
    type: 'Missed Punch (Out)',
    reason: 'Biometric device timeout during evening departure. Completed student feedback session.',
    status: 'Pending',
    createdAt: `${getRelativeDate(-1)}T18:15:00`,
  },
  {
    id: 'CORR-02',
    employeeId: 'AMB-004',
    employeeName: 'SYID',
    department: 'Overseas & PTE Faculty',
    date: getRelativeDate(-2),
    checkInTime: '09:00',
    checkOutTime: '18:00',
    type: 'On Duty / Client Visit',
    reason: 'On-duty visit to British Council Test Center for exam material delivery and candidate verification.',
    status: 'Approved',
    createdAt: `${getRelativeDate(-2)}T18:00:00`,
    decidedBy: 'Ambrits Academic Director',
  },
];

// Organization Squads & Teams
export const initialTeams = [
  { id: 'TM-01', name: 'Academic & Training Squad', department: 'Academic Faculty & Counseling', lead: 'AMB-001', members: ['AMB-001', 'AMB-003'] },
  { id: 'TM-02', name: 'Counseling & Overseas Squad', department: 'Student Counseling & Admissions', lead: 'AMB-002', members: ['AMB-002', 'AMB-004'] },
  { id: 'TM-03', name: 'Campus Facilities & Support', department: 'Campus Operations', lead: 'AMB-005', members: ['AMB-005'] },
];

// Team Performance Goals
export const initialTeamGoals = [];

// Team Performance Feedback
export const initialFeedback = [];

// Institute Announcements
export const initialAnnouncements = [];

// Recruitment Job Descriptions
export const initialJobDescriptions = {
  'IELTS Speaking Evaluator': {
    priority: 'High Priority',
    department: 'Academic Faculty & Counseling',
    location: 'Main Campus — Hyderabad',
    employmentType: 'Full-Time',
    salaryBand: '₹45,000 – ₹55,000 / month',
    postedDate: '2026-09-01',
    description: 'Lead individual speaking evaluations, provide Band 7–9 diagnostic feedback, and prepare candidates for IELTS Academic tests.',
    hiringManager: 'Habiba',
    openings: 1,
    responsibilities: [
      'Conduct daily one-on-one IELTS speaking mock tests with candidates',
      'Provide granular rubric assessment across Fluency, Lexical Resource, Grammar, and Pronunciation',
      'Maintain candidate progress records and host weekly doubt-clearing sessions',
    ],
    requirements: [
      'Master’s in English Literature, Linguistics, or TESOL certification',
      'Minimum IELTS Speaking Band 8.0 or Cambridge CELTA certified',
      'At least 2 years experience in IELTS test preparation coaching',
    ],
    benefits: [
      'Performance incentives per student qualifying with Band 7.5+',
      'Full access to Cambridge University Press certified training repository',
      'Annual salary increments and health insurance coverage',
    ],
  },
  'PTE Speaking Trainer': {
    priority: 'High Priority',
    department: 'Overseas & PTE Faculty',
    location: 'Main Campus — Hyderabad',
    employmentType: 'Full-Time',
    salaryBand: '₹40,000 – ₹50,000 / month',
    postedDate: '2026-09-01',
    description: 'Deliver structured PTE Academic coaching with emphasis on Read Aloud, Repeat Sentence, and Describe Image scoring algorithms.',
    hiringManager: 'SYID',
    openings: 2,
    responsibilities: [
      'Train student batches on Pearson PTE algorithm nuances and speech recognition criteria',
      'Monitor AI portal test scores and prescribe corrective speaking drills',
      'Deliver weekly weekend fast-track batches for study-abroad aspirants',
    ],
    requirements: [
      'PTE Academic overall score of 80+ or Pearson Certified Trainer badge',
      'Demonstrated teaching background in international standardized exams',
      'Excellent verbal clarity and accent neutralization guidance',
    ],
    benefits: [
      'Incentives for fast-track batch conversions and student score achievements',
      'Paid access to official Pearson mock test platform vouchers',
    ],
  },
  'Academic Counselor': {
    priority: 'Active',
    department: 'Student Counseling & Admissions',
    location: 'Main Campus — Hyderabad',
    employmentType: 'Full-Time',
    salaryBand: '₹35,000 – ₹45,000 / month',
    postedDate: '2026-09-02',
    description: 'Counsel prospective students and parents on IELTS/PTE course selections, exam timelines, and country visa score prerequisites.',
    hiringManager: 'Al Hannan',
    openings: 1,
    responsibilities: [
      'Engage with walk-ins and phone inquiries regarding course offerings',
      'Analyze student initial diagnostic test score to recommend IELTS vs PTE',
      'Facilitate course enrollments and batch timing allocations',
    ],
    requirements: [
      'Bachelor’s degree with strong interpersonal and consultative communication skills',
      'Understanding of university admissions requirements for UK, Australia, Canada, USA',
      'Proficiency in Telugu, Hindi, and English',
    ],
    benefits: [
      'Tiered enrollment incentives (₹200 Regular / ₹500 Fast Track per admission)',
      'Quarterly performance bonuses',
    ],
  },
  'Front Desk & Student Support': {
    priority: 'Active',
    department: 'Campus Operations',
    location: 'Main Campus — Hyderabad',
    employmentType: 'Full-Time',
    salaryBand: '₹20,000 – ₹28,000 / month',
    postedDate: '2026-09-03',
    description: 'Manage campus reception, biometric visitor tracking, classroom readiness, and administrative logistics.',
    hiringManager: 'Sabita',
    openings: 1,
    responsibilities: [
      'Greet students, manage reception desk, and record visitor entries',
      'Assist students with biometric punching and attendance portal logins',
      'Coordinate classroom materials, audio equipment, and facility support',
    ],
    requirements: [
      'Graduate with good organizational ability and polite demeanor',
      'Basic MS Office, Google Sheets, and computer literacy',
    ],
    benefits: [
      'Clean corporate environment in prime Banjara Hills location',
      'Paid overtime for scheduled weekend exam mock drives',
    ],
  },
};

// Headcount History & Workforce Movement (for HR Reports)
export const initialHeadcountHistory = [];

export const initialJoinersExitLog = [];

// Executive Dashboard Metrics — Real-time computed from live data
export const initialDashboardMetrics = {
  presentToday: 0,
  onLeave: 0,
  absent: 0,
  openPositions: 0,
  recentActivities: [],
  upcomingEvents: [],
};

export const initialExpenses = [
  {
    id: 'EXP-01',
    employeeId: 'AMB-002',
    employeeName: 'AL Hannan',
    department: 'Student Counseling & Admissions',
    title: 'Uber fare for Overseas Education Expo at HICC',
    category: 'Travel & Fuel',
    amount: 1450,
    incurredDate: '2026-09-04',
    merchant: 'Uber India',
    description: 'Travel to HICC Novotel for university partner summit',
    status: 'Pending_Manager',
    approvalHistory: [
      { action: 'submit', actorName: 'AL Hannan', actorRole: 'Employee', fromStatus: 'None', timestamp: '2026-09-04T10:30:00Z', comments: 'Travel to partner meet' }
    ]
  },
  {
    id: 'EXP-02',
    employeeId: 'AMB-QRGM',
    employeeName: 'Habiba',
    department: 'Senior Counseling & Faculty',
    title: 'Cambridge IELTS Practice Books Vol 19 (Set of 5)',
    category: 'Training Supplies',
    amount: 3200,
    incurredDate: '2026-09-02',
    merchant: 'Amazon India',
    description: 'Course materials for fast-track batch',
    status: 'Pending_Finance',
    managerApprover: 'Faculty Lead',
    managerApprovedAt: '2026-09-03T11:00:00Z',
    approvalHistory: [
      { action: 'submit', actorName: 'Habiba', actorRole: 'Employee', fromStatus: 'None', timestamp: '2026-09-02T14:20:00Z', comments: 'Course books' },
      { action: 'approve', actorName: 'Faculty Lead', actorRole: 'Manager', fromStatus: 'Pending_Manager', timestamp: '2026-09-03T11:00:00Z', comments: 'Approved for batch' }
    ]
  },
  {
    id: 'EXP-03',
    employeeId: 'AMB-005',
    employeeName: 'Sabita',
    department: 'Campus Operations',
    title: 'Sanitization & Drinking Water Dispenser Filters',
    category: 'Office & Stationery',
    amount: 2100,
    incurredDate: '2026-08-28',
    merchant: 'Sri Sai Hardware Banjara Hills',
    description: 'Monthly filter replacement',
    status: 'Reimbursed',
    managerApprover: 'Director Rashad',
    financeApprover: 'Finance Desk',
    reimbursedBy: 'Finance Desk',
    reimbursedAt: '2026-08-30T16:00:00Z',
    paymentReference: 'TXN-UPI-984218',
    approvalHistory: [
      { action: 'submit', actorName: 'Sabita', actorRole: 'Employee', fromStatus: 'None', timestamp: '2026-08-28T09:00:00Z', comments: 'Filters' },
      { action: 'approve', actorName: 'Director Rashad', actorRole: 'Director', fromStatus: 'Pending_Manager', timestamp: '2026-08-29T10:00:00Z', comments: 'Approved' },
      { action: 'reimburse', actorName: 'Finance Desk', actorRole: 'Finance', fromStatus: 'Approved', timestamp: '2026-08-30T16:00:00Z', comments: 'TXN-UPI-984218' }
    ]
  }
];


