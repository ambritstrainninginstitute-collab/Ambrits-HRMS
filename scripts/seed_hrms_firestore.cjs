// scripts/seed_hrms_firestore.cjs
// Seeds Ambrits HRMS initial data into Firestore (hrms_settings, hrms_employees, hrms_payroll, hrms_candidates, hrms_assets)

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
    id: 'emp-101',
    employeeId: 'AMB-01',
    name: 'Habiba Sultana',
    role: 'Head IELTS Academic Lead',
    department: 'IELTS Academic Faculty',
    email: 'habiba@ambrits.com',
    phone: '9848012345',
    joiningDate: '2023-04-10',
    baseSalary: 72000,
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    assignedAssets: ['Dell Latitude 5420', 'Cambridge IELTS 18 Teacher Kit'],
    leaveBalance: { casual: 6, sick: 4, unpaid: 0 },
    performanceScore: 96
  },
  {
    id: 'emp-102',
    employeeId: 'AMB-02',
    name: 'Zainab Fatima',
    role: 'Senior PTE Master Trainer',
    department: 'PTE Training Faculty',
    email: 'zainab@ambrits.com',
    phone: '9848012346',
    joiningDate: '2023-08-15',
    baseSalary: 65000,
    status: 'Confirmed',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    assignedAssets: ['Pearson PTE Official Question Bank USB', 'Noise Cancelling Headset'],
    leaveBalance: { casual: 5, sick: 5, unpaid: 0 },
    performanceScore: 92
  },
  {
    id: 'emp-103',
    employeeId: 'AMB-03',
    name: 'Mohammed Irfan',
    role: 'IELTS General Trainer',
    department: 'IELTS General Faculty',
    email: 'irfan@ambrits.com',
    phone: '9848012347',
    joiningDate: '2024-02-01',
    baseSalary: 52000,
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    assignedAssets: ['Cambridge General IELTS Master Set'],
    leaveBalance: { casual: 4, sick: 3, unpaid: 0 },
    performanceScore: 89
  },
  {
    id: 'emp-104',
    employeeId: 'AMB-04',
    name: 'Syed Sameer',
    role: 'PTE Speaking Specialist',
    department: 'PTE Training Faculty',
    email: 'sameer@ambrits.com',
    phone: '9848012348',
    joiningDate: '2024-06-10',
    baseSalary: 48000,
    status: 'Probation',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    assignedAssets: ['PTE Academic Practice Pro USB'],
    leaveBalance: { casual: 2, sick: 2, unpaid: 0 },
    performanceScore: 85
  },
  {
    id: 'emp-105',
    employeeId: 'AMB-05',
    name: 'Asma Begum',
    role: 'Senior IELTS Counselor',
    department: 'Admissions & Counseling',
    email: 'asma@ambrits.com',
    phone: '9848012349',
    joiningDate: '2023-01-20',
    baseSalary: 58000,
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    assignedAssets: ['Lenovo ThinkPad E14', 'Institute SIM Card'],
    leaveBalance: { casual: 6, sick: 6, unpaid: 0 },
    performanceScore: 94
  },
  {
    id: 'emp-106',
    employeeId: 'AMB-06',
    name: 'Mirza Baig',
    role: 'PTE Academic Trainer',
    department: 'PTE Training Faculty',
    email: 'mirza@ambrits.com',
    phone: '9848012350',
    joiningDate: '2022-11-01',
    baseSalary: 60000,
    status: 'Notice Period',
    avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80',
    assignedAssets: ['MacBook Air M1', 'Library Master Key'],
    leaveBalance: { casual: 0, sick: 1, unpaid: 0 },
    performanceScore: 78
  }
];

const PAYROLL_DATA = [
  {
    id: 'pay-202608-01',
    employeeId: 'AMB-01',
    aimsUid: 'AMB-01',
    name: 'Habiba Sultana',
    department: 'IELTS Academic Faculty',
    cycle: 'August 2026',
    baseSalary: 72000,
    daysPresent: 26,
    absentDays: 0,
    leavesTaken: 0,
    lopDeduction: 0,
    customBonus: 0,
    customIncentive: 5000,
    otherDeduction: 0,
    status: 'Approved',
    bankAccount: 'HDFC •••• 4892',
    ifsc: 'HDFC0000128',
    paymentMode: 'Bank Transfer'
  },
  {
    id: 'pay-202608-02',
    employeeId: 'AMB-02',
    aimsUid: 'AMB-02',
    name: 'Zainab Fatima',
    department: 'PTE Training Faculty',
    cycle: 'August 2026',
    baseSalary: 65000,
    daysPresent: 24,
    absentDays: 2,
    leavesTaken: 2,
    lopDeduction: 5000,
    customBonus: 1500,
    customIncentive: 3500,
    otherDeduction: 0,
    status: 'Draft',
    bankAccount: 'ICICI •••• 1044',
    ifsc: 'ICIC0001044',
    paymentMode: 'Bank Transfer'
  },
  {
    id: 'pay-202608-03',
    employeeId: 'AMB-03',
    aimsUid: 'AMB-03',
    name: 'Mohammed Irfan',
    department: 'IELTS General Faculty',
    cycle: 'August 2026',
    baseSalary: 52000,
    daysPresent: 26,
    absentDays: 0,
    leavesTaken: 0,
    lopDeduction: 0,
    customBonus: 0,
    customIncentive: 2000,
    otherDeduction: 0,
    status: 'Approved',
    bankAccount: 'SBI •••• 8821',
    ifsc: 'SBIN0004521',
    paymentMode: 'Bank Transfer'
  },
  {
    id: 'pay-202608-04',
    employeeId: 'AMB-04',
    aimsUid: 'AMB-04',
    name: 'Syed Sameer',
    department: 'PTE Training Faculty',
    cycle: 'August 2026',
    baseSalary: 48000,
    daysPresent: 21,
    absentDays: 5,
    leavesTaken: 5,
    lopDeduction: 9231,
    customBonus: 0,
    customIncentive: 0,
    otherDeduction: 0,
    status: 'Draft',
    bankAccount: 'AXIS •••• 3391',
    ifsc: 'UTIB0000882',
    paymentMode: 'Bank Transfer'
  },
  {
    id: 'pay-202608-05',
    employeeId: 'AMB-05',
    aimsUid: 'AMB-05',
    name: 'Asma Begum',
    department: 'Admissions & Counseling',
    cycle: 'August 2026',
    baseSalary: 58000,
    daysPresent: 26,
    absentDays: 0,
    leavesTaken: 0,
    lopDeduction: 0,
    customBonus: 2000,
    customIncentive: 8000,
    otherDeduction: 0,
    status: 'Paid',
    paidDate: '2026-08-31',
    bankAccount: 'HDFC •••• 9912',
    ifsc: 'HDFC0000128',
    paymentMode: 'Bank Transfer'
  },
  {
    id: 'pay-202608-06',
    employeeId: 'AMB-06',
    aimsUid: 'AMB-06',
    name: 'Mirza Baig',
    department: 'PTE Training Faculty',
    cycle: 'August 2026',
    baseSalary: 60000,
    daysPresent: 26,
    absentDays: 0,
    leavesTaken: 0,
    lopDeduction: 0,
    customBonus: 0,
    customIncentive: 0,
    otherDeduction: 0,
    status: 'Draft',
    employeeStatus: 'Notice Period',
    bankAccount: 'KOTAK •••• 5512',
    ifsc: 'KKBK0000214',
    paymentMode: 'Bank Transfer'
  }
];

const ASSETS_DATA = [
  {
    id: 'ast-01',
    name: 'Dell Latitude 5420 Laptop',
    category: 'IT Hardware',
    serialNumber: 'DL-88912-LAT',
    assignedTo: 'Habiba Sultana (AMB-01)',
    assignedDate: '2023-04-10',
    cost: 75000,
    condition: 'Excellent',
    status: 'Assigned'
  },
  {
    id: 'ast-02',
    name: 'Pearson PTE Master Question Bank USB',
    category: 'Courseware',
    serialNumber: 'PTE-QB-2026-04',
    assignedTo: 'Zainab Fatima (AMB-02)',
    assignedDate: '2023-08-15',
    cost: 15000,
    condition: 'Good',
    status: 'Assigned'
  },
  {
    id: 'ast-03',
    name: 'Sony WH-1000XM4 Noise Cancelling Headset',
    category: 'Audio Equipment',
    serialNumber: 'SN-NC-4401',
    assignedTo: 'Zainab Fatima (AMB-02)',
    assignedDate: '2023-09-01',
    cost: 24000,
    condition: 'Good',
    status: 'Assigned'
  },
  {
    id: 'ast-04',
    name: 'Cambridge IELTS Academic 1-18 Set',
    category: 'Library',
    serialNumber: 'LIB-CAMB-18S',
    assignedTo: 'Habiba Sultana (AMB-01)',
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
    await signInWithEmailAndPassword(auth, 'ambritstrainninginstitute@gmail.com', 'REDACTED****');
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
