/**
 * Full seed script for ambrits-attendance
 * Adds 10 employees + 30-day attendance + leave requests + active check-ins
 * Run: node seed.js <admin-email> <admin-password>
 */

const { initializeApp }                                    = require('firebase/app');
const { getAuth, signInWithEmailAndPassword,
        createUserWithEmailAndPassword, signInAnonymously } = require('firebase/auth');
const { getFirestore, doc, setDoc,
        collection, Timestamp, writeBatch, getDoc }        = require('firebase/firestore');

const firebaseConfig = {
  apiKey:            'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY',
  authDomain:        'ambrits-attendance.firebaseapp.com',
  projectId:         'ambrits-attendance',
  storageBucket:     'ambrits-attendance.firebasestorage.app',
  messagingSenderId: '847313092876',
  appId:             '1:847313092876:web:3108606c923cce6adf8929',
  databaseURL:       'https://ambrits-attendance-default-rtdb.firebaseio.com',
};

const app  = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db   = getFirestore(app);

// ── 10 Test Employees ────────────────────────────────────────────────────────
const EMPLOYEES = [
  { name: 'Rahul Sharma',   email: 'rahul@ambrits.test',    employeeId: 'TZ-001', dept: 'Engineering',  jobTitle: 'Software Engineer',     phone: '+91 9800001001' },
  { name: 'Priya Nair',     email: 'priya@ambrits.test',    employeeId: 'TZ-002', dept: 'Design',        jobTitle: 'UI/UX Designer',        phone: '+91 9800001002' },
  { name: 'Arjun Mehta',    email: 'arjun@ambrits.test',    employeeId: 'TZ-003', dept: 'Sales',         jobTitle: 'Sales Executive',       phone: '+91 9800001003' },
  { name: 'Kavya Reddy',    email: 'kavya@ambrits.test',    employeeId: 'TZ-004', dept: 'HR',            jobTitle: 'HR Coordinator',        phone: '+91 9800001004' },
  { name: 'Mohammed Zain',  email: 'zain@ambrits.test',     employeeId: 'TZ-005', dept: 'Engineering',  jobTitle: 'Backend Developer',     phone: '+91 9800001005' },
  { name: 'Sneha Pillai',   email: 'sneha@ambrits.test',    employeeId: 'TZ-006', dept: 'Marketing',    jobTitle: 'Marketing Analyst',     phone: '+91 9800001006' },
  { name: 'Vikram Joshi',   email: 'vikram@ambrits.test',   employeeId: 'TZ-007', dept: 'Finance',       jobTitle: 'Finance Manager',       phone: '+91 9800001007' },
  { name: 'Anjali Singh',   email: 'anjali@ambrits.test',   employeeId: 'TZ-008', dept: 'Operations',    jobTitle: 'Operations Lead',       phone: '+91 9800001008' },
  { name: 'Rohan Das',      email: 'rohan@ambrits.test',    employeeId: 'TZ-009', dept: 'Engineering',  jobTitle: 'QA Engineer',           phone: '+91 9800001009' },
  { name: 'Divya Menon',    email: 'divya@ambrits.test',    employeeId: 'TZ-010', dept: 'Design',        jobTitle: 'Graphic Designer',      phone: '+91 9800001010' },
];

const TEST_PASSWORD = 'Test@1234';

// ── Helpers ──────────────────────────────────────────────────────────────────
function dateStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
}

function tsAt(hour, min = 0, offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(hour, min, 0, 0);
  return Timestamp.fromDate(d);
}

function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function pick(arr)       { return arr[rand(0, arr.length - 1)]; }

// ── Create Auth account ──────────────────────────────────────────────────────
async function createOrGetAuth(email, password) {
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    return cred.user.uid;
  } catch (err) {
    if (err.code === 'auth/email-already-in-use') {
      // Sign in to get UID
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        return cred.user.uid;
      } catch {
        console.log(`  ⚠️  Cannot get UID for ${email} — skipping`);
        return null;
      }
    }
    throw err;
  }
}

// ── Seed attendance for one employee (30 days) ────────────────────────────────
async function seedAttendance(uid, name, idx) {
  const batch = writeBatch(db);
  const today = dateStr(0);
  let batchCount = 0;

  for (let day = -29; day <= 0; day++) {
    const date = dateStr(day);
    const isWeekend = [0, 6].includes(new Date(date + 'T00:00:00').getDay());
    if (isWeekend) continue; // skip weekends

    const isToday = date === today;

    // Vary check-in time: mostly on-time, some late
    const lateChance   = idx % 3 === 0; // every 3rd employee is frequent late-comer
    const isLate       = lateChance ? Math.random() < 0.4 : Math.random() < 0.1;
    const checkInHour  = isLate ? 9 : 9;
    const checkInMin   = isLate ? rand(20, 59) : rand(0, 14);
    const checkOutHour = rand(17, 18);
    const checkOutMin  = rand(0, 59);

    // Some employees still checked in today (for force checkout testing)
    const stillCheckedIn = isToday && idx < 6; // first 6 employees still IN

    const totalHours = !stillCheckedIn
      ? parseFloat(((checkOutHour - checkInHour) + (checkOutMin - checkInMin) / 60).toFixed(2))
      : null;

    const record = {
      userId:        uid,
      userName:      name,
      date,
      checkInTime:   tsAt(checkInHour, checkInMin, day),
      checkOutTime:  stillCheckedIn ? null : tsAt(checkOutHour, checkOutMin, day),
      status:        isLate ? 'late' : 'on_time',
      workStatus:    stillCheckedIn ? 'working' : 'checked_out',
      totalHours,
      isAutoCheckin: true,
      missedCheckout: false,
      createdAt:     tsAt(checkInHour, checkInMin, day),
    };

    batch.set(doc(db, 'attendance', `${uid}_${date}`), record);
    batchCount++;

    // Firestore batch limit is 500
    if (batchCount >= 400) {
      await batch.commit();
      batchCount = 0;
    }
  }

  if (batchCount > 0) await batch.commit();
  console.log(`  ✓ ${stillCheckedInCount(idx)} attendance records added`);
}

function stillCheckedInCount(idx) {
  return idx < 6 ? 'Attendance (currently checked IN — for force checkout test)' : 'Attendance (checked out)';
}

// ── Seed leave requests ───────────────────────────────────────────────────────
async function seedLeaveRequests(uid, name) {
  const leaveTypes   = ['casual', 'sick', 'emergency', 'paid'];
  const leaveStatuses = ['pending', 'approved', 'rejected'];

  const batch = writeBatch(db);

  // 3 leave requests per employee
  for (let i = 0; i < 3; i++) {
    const startDay = -rand(5, 25);
    const startDate = dateStr(startDay);
    const endDate   = dateStr(startDay + rand(0, 2));
    const status    = pick(leaveStatuses);

    const ref = doc(collection(db, 'leaveRequests'));
    batch.set(ref, {
      employeeId:  uid,
      employeeName: name,
      type:        pick(leaveTypes),
      startDate,
      endDate,
      reason:      pick([
        'Family function',
        'Medical appointment',
        'Personal work',
        'Feeling unwell',
        'Out of station',
      ]),
      status,
      adminRemark: status === 'approved'
        ? 'Approved. Take care!'
        : status === 'rejected'
          ? 'Cannot be approved due to project deadline.'
          : null,
      createdAt: tsAt(9, 0, startDay - 1),
      updatedAt: tsAt(10, 0, startDay - 1),
    });
  }

  await batch.commit();
  console.log(`  ✓ 3 leave requests added`);
}

// ── Seed employee counter config ──────────────────────────────────────────────
async function seedConfig() {
  await setDoc(doc(db, 'config', 'employeeCounter'), { count: 10 });
  await setDoc(doc(db, 'config', 'adminCode'), { value: 'AMBRITS2024' });
  await setDoc(doc(db, 'config', 'settings'), {
    workStartHour:    9,
    workStartMinute:  0,
    workEndHour:      18,
    workEndMinute:    0,
    lateGraceMinutes: 15,
    autoCheckout:     true,
    autoCheckoutHour: 20,
  });
  console.log('✓ Config docs set (adminCode: AMBRITS2024)\n');
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log('\n🚀 Seeding ambrits-attendance Firebase...\n');

  // 1. Create a temporary admin account
  const seedAdminEmail = 'seed_admin@ambrits.test';
  const seedAdminPass  = 'Test@1234';
  let adminUid;

  console.log(`🔑 Creating temporary admin account: ${seedAdminEmail}`);
  try {
    const cred = await createUserWithEmailAndPassword(auth, seedAdminEmail, seedAdminPass);
    adminUid = cred.user.uid;
    console.log(`  ✓ Auth account created: ${adminUid}`);
  } catch (err) {
    if (err.code === 'auth/email-already-in-use') {
      console.log(`  ℹ️  Admin auth already exists — signing in`);
      const cred = await signInWithEmailAndPassword(auth, seedAdminEmail, seedAdminPass);
      adminUid = cred.user.uid;
    } else {
      throw err;
    }
  }

  // Make sure this account has admin role in Firestore
  await setDoc(doc(db, 'users', adminUid), {
    name: 'System Seeder',
    email: seedAdminEmail,
    role: 'admin',
    createdAt: tsAt(0, 0, 0)
  });
  console.log('  ✓ Admin role assigned to seeder account\n');

  // Seed config
  await seedConfig();

  // Seed each employee
  for (let i = 0; i < EMPLOYEES.length; i++) {
    const emp = EMPLOYEES[i];
    console.log(`👤 [${i + 1}/10] ${emp.name} — ${emp.email}`);

    const uid = await createOrGetAuth(emp.email, TEST_PASSWORD);
    if (!uid) continue;

    // User doc in Firestore
    await setDoc(doc(db, 'users', uid), {
      name:         emp.name,
      email:        emp.email,
      role:         'employee',
      employeeId:   emp.employeeId,
      department:   emp.dept,
      jobTitle:     emp.jobTitle,
      phone:        emp.phone,
      fcmToken:     null,
      workSchedule: { useCustomSchedule: false },
      createdAt:    tsAt(9, 0, -60),
    });
    console.log(`  ✓ Firestore user doc`);

    await seedAttendance(uid, emp.name, i);
    await seedLeaveRequests(uid, emp.name);
    console.log('');

    // Important: createOrGetAuth changed the current auth state to the new employee.
    // We must sign back in as the admin to have permission to create the next user.
    await signInWithEmailAndPassword(auth, seedAdminEmail, seedAdminPass);
  }

  console.log('══════════════════════════════════════════');
  console.log('✅ ALL DONE! Test data summary:');
  console.log('──────────────────────────────────────────');
  console.log('  Employees created   : 10 (TZ-001 to TZ-010)');
  console.log('  Attendance records  : ~20 days × 10 employees');
  console.log('  Leave requests      : 3 per employee (30 total)');
  console.log('  Checked in TODAY    : TZ-001 to TZ-006 (for force checkout test)');
  console.log('  Checked out TODAY   : TZ-007 to TZ-010');
  console.log('──────────────────────────────────────────');
  console.log('  Employee login      : Test@1234');
  console.log('  Admin code          : AMBRITS2024');
  console.log('══════════════════════════════════════════\n');
  process.exit(0);
}

main().catch(err => {
  console.error('\n❌ Seed failed:', err.message);
  console.error(err);
  process.exit(1);
});
