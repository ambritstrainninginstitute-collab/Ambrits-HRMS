// scripts/seed_hrms_firestore.cjs
// Seeds Ambrits HRMS initial data into Firestore (hrms_settings, hrms_employees, hrms_payroll, hrms_candidates, hrms_assets)

// SAFETY: this script overwrites hrms_settings, employee and payroll records.
// Run against the emulator, or pass --production to acknowledge you are about
// to overwrite the client's live data.
if (!process.env.FIRESTORE_EMULATOR_HOST && !process.argv.includes('--production')) {
  console.error(
    '\nRefusing to run: this seeds real data and would overwrite the client\'s live records.\n' +
    '  Emulator (safe):  set FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 first\n' +
    '  Production:       re-run with --production if that is genuinely intended\n'
  );
  process.exit(1);
}

const { initializeApp } = require('firebase/app');
const { getFirestore, doc, setDoc, writeBatch, collection } = require('firebase/firestore');
const { getAuth, signInWithEmailAndPassword } = require('firebase/auth');

const firebaseConfig = {
  apiKey: "AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY",
  authDomain: "ambrits-attendance.firebaseapp.com",
  projectId: "ambrits-attendance",
  storageBucket: "ambrits-attendance.firebasestorage.app",
  messagingSenderId: "847313092876",
  appId: "1:847313092876:web:3108606c923cce6adf8929"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const SETTINGS_DATA = {
  calendarPolicy: {
    workingDaysPerMonth: 26,
    gracePeriodMinutes: 15,
    allowManualWebPunch: false,
  },
  leavePolicy: {
    lopDivisor: 26,
    zeroLeaveBonusActive: true,
  },
  exitPolicy: {
    noticePeriodDays: 60,
  },
  lifecycleRules: {
    probationDays: 14,
  },
  salaryPolicy: {
    assetPenaltyCapPercent: 50,
    minimumSalary: 32000,
  }
};

const EMPLOYEES_DATA = [
  {
    id: 'emp-habiba',
    employeeId: 'AMB-QRGM',
    name: 'Habiba',
    role: 'Senior Counselor & Faculty Lead',
    department: 'Academic Faculty & Counseling',
    email: 'Habiba22@ambrits.com',
    phone: '',
    joiningDate: '2023-04-10',
    baseSalary: 0,
    status: 'Active',
    avatar: null,
    assignedAssets: ['Dell Latitude 5420', 'Cambridge IELTS Teacher Kit'],
    leaveBalance: { casual: 6, sick: 6, unpaid: 0 },
    performanceScore: 92
  },
  {
    id: 'emp-hannan',
    // AMB-002, not AMB-01 — see hrmsAccountUtils.js for why.
    employeeId: 'AMB-002',
    name: 'AL Hannan',
    role: 'Counselor / Admissions',
    department: 'Student Counseling & Admissions',
    email: 'alhannan@ambrits.com',
    phone: '',
    joiningDate: '2023-04-10',
    baseSalary: 0,
    status: 'Active',
    avatar: null,
    assignedAssets: ['Admissions SIM Card', 'Institute Laptop'],
    leaveBalance: { casual: 6, sick: 6, unpaid: 0 },
    performanceScore: 92
  },
  {
    id: 'emp-safa',
    employeeId: 'AMB-M4QR',
    name: 'Safa Mahveen',
    role: 'Faculty Trainer',
    department: 'Academic Faculty',
    email: 'safa@ambrits.com',
    phone: '7995117134',
    joiningDate: '2023-04-10',
    baseSalary: 0,
    status: 'Active',
    avatar: null,
    assignedAssets: ['IELTS Speaking Practice Kit'],
    leaveBalance: { casual: 6, sick: 6, unpaid: 0 },
    performanceScore: 92
  },
  {
    id: 'emp-syid',
    employeeId: 'AMB-004',
    name: 'SYID',
    role: 'Overseas Specialist',
    department: 'Overseas & PTE Faculty',
    email: 'syid@ambrits.com',
    phone: '',
    joiningDate: '2023-04-10',
    baseSalary: 0,
    status: 'Active',
    avatar: null,
    assignedAssets: ['PTE Official Question Bank'],
    leaveBalance: { casual: 6, sick: 6, unpaid: 0 },
    performanceScore: 92
  },
  {
    id: 'emp-sabita',
    employeeId: 'AMB-005',
    name: 'Sabita',
    role: 'Campus Facilities & Support',
    department: 'Campus Operations',
    email: 'sabita@ambrits.com',
    phone: '',
    joiningDate: '2023-04-10',
    baseSalary: 0,
    status: 'Active',
    avatar: null,
    assignedAssets: ['Campus Master Keyring'],
    leaveBalance: { casual: 6, sick: 6, unpaid: 0 },
    performanceScore: 92
  }
];

const PAYROLL_DATA = [];

const ASSETS_DATA = [
  {
    id: 'ast-01',
    name: 'Dell Latitude 5420 Laptop',
    category: 'IT Hardware',
    serialNumber: 'DL-88912-LAT',
    assignedTo: 'Habiba (AMB-QRGM)',
    assignedDate: '2023-04-10',
    cost: 75000,
    condition: 'Excellent',
    status: 'Assigned'
  },
  {
    id: 'ast-02',
    name: 'Institute Counselor Mobile Device',
    category: 'Communication',
    serialNumber: 'MOB-ADM-01',
    assignedTo: 'AL Hannan (AMB-01)',
    assignedDate: '2023-04-10',
    cost: 18000,
    condition: 'Good',
    status: 'Assigned'
  }
];

const CANDIDATES_DATA = [
  {
    id: 'cand-01',
    name: 'Farhan Akhtar',
    position: 'IELTS Speaking Trainer',
    phone: '9848099881',
    email: 'farhan@gmail.com',
    status: 'Interview Scheduled',
    experienceYears: 4,
    expectedSalary: 55000,
    source: 'Google Form',
    appliedDate: '2026-08-28'
  },
  {
    id: 'cand-02',
    name: 'Ayesha Siddiqua',
    position: 'PTE Writing Expert',
    phone: '9848099882',
    email: 'ayesha@gmail.com',
    status: 'Offered',
    experienceYears: 3,
    expectedSalary: 50000,
    source: 'Referral',
    appliedDate: '2026-08-25'
  },
  {
    id: 'cand-03',
    name: 'Rahul Varma',
    position: 'Senior IELTS Faculty',
    phone: '9848099883',
    email: 'rahul@gmail.com',
    status: 'Shortlisted',
    experienceYears: 6,
    expectedSalary: 70000,
    source: 'LinkedIn',
    appliedDate: '2026-08-30'
  },
  {
    id: 'cand-04',
    name: 'Fatima Nooreen',
    position: 'Admissions Counselor',
    phone: '9848099884',
    email: 'fatima.n@gmail.com',
    status: 'Applied',
    experienceYears: 2,
    expectedSalary: 40000,
    source: 'Google Form',
    appliedDate: '2026-09-01'
  }
];

async function seed() {
  console.log('Starting Firestore seed for Ambrits HRMS...');
  try {
    await signInWithEmailAndPassword(auth, 'ambritstrainninginstitute@gmail.com', process.env.HRMS_ADMIN_PASSWORD);
    console.log('Authenticated as Admin.');

    // 1. Settings
    await setDoc(doc(db, 'hrms_settings', 'rules'), SETTINGS_DATA, { merge: true });
    await setDoc(doc(db, 'hrms_settings', 'config'), SETTINGS_DATA, { merge: true });
    console.log('✓ Seeded hrms_settings/rules & config');

    // 2. Employees
    const empBatch = writeBatch(db);
    EMPLOYEES_DATA.forEach(emp => {
      empBatch.set(doc(db, 'hrms_employees', emp.id), emp, { merge: true });
    });
    await empBatch.commit();
    console.log(`✓ Seeded ${EMPLOYEES_DATA.length} employees into hrms_employees`);

    // 3. Payroll
    const payBatch = writeBatch(db);
    PAYROLL_DATA.forEach(row => {
      payBatch.set(doc(db, 'hrms_payroll', row.id), row, { merge: true });
    });
    await payBatch.commit();
    console.log(`✓ Seeded ${PAYROLL_DATA.length} payroll records into hrms_payroll`);

    // 4. Assets
    const astBatch = writeBatch(db);
    ASSETS_DATA.forEach(ast => {
      astBatch.set(doc(db, 'hrms_assets', ast.id), ast, { merge: true });
    });
    await astBatch.commit();
    console.log(`✓ Seeded ${ASSETS_DATA.length} assets into hrms_assets`);

    // 5. Candidates
    const candBatch = writeBatch(db);
    CANDIDATES_DATA.forEach(cand => {
      candBatch.set(doc(db, 'hrms_candidates', cand.id), cand, { merge: true });
    });
    await candBatch.commit();
    console.log(`✓ Seeded ${CANDIDATES_DATA.length} candidates into hrms_candidates`);

    console.log('\n=== ALL HRMS COLLECTIONS SEEDED SUCCESSFULLY ===');
    process.exit(0);
  } catch (err) {
    console.error('Seed Error:', err);
    process.exit(1);
  }
}

if (require.main === module) {
  seed();
}

module.exports = { seed, SETTINGS_DATA, EMPLOYEES_DATA, PAYROLL_DATA, ASSETS_DATA, CANDIDATES_DATA };
