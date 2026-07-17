/**
 * Seed Demo Data for today
 * Runs on NodeJS to populate today's attendance and leaves.
 * 
 * Run: node seed_demo.js
 */

const { initializeApp } = require('firebase/app');
const { getAuth, signInWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, doc, setDoc, deleteDoc, collection, getDocs, query, where, Timestamp } = require('firebase/firestore');

const firebaseConfig = {
  apiKey:            'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY',
  authDomain:        'ambrits-attendance.firebaseapp.com',
  projectId:         'ambrits-attendance',
  storageBucket:     'ambrits-attendance.firebasestorage.app',
  messagingSenderId: '847313092876',
  appId:             '1:847313092876:web:3108606c923cce6adf8929',
  databaseURL:       'https://ambrits-attendance-default-rtdb.firebaseio.com',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

function getTodayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const r = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${r}`;
}

function getOffsetDateKey(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const r = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${r}`;
}

function tsAt(hour, min = 0, offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(hour, min, 0, 0);
  return Timestamp.fromDate(d);
}

// Fisher-Yates Shuffle
function shuffle(array) {
  let currentIndex = array.length, randomIndex;
  while (currentIndex !== 0) {
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    [array[currentIndex], array[randomIndex]] = [
      array[randomIndex], array[currentIndex]];
  }
  return array;
}

const LEAVE_REASONS = [
  'Dental checkup and extraction',
  'Family function / cousin marriage',
  'Urgent bank and government office work',
  'Not feeling well (migraine/fever)',
  'Car repair and servicing appointment',
  'Moving house / relocation work',
  'Out of station with family',
];

async function run() {
  try {
    console.log('🔑 Authenticating as admin...');
    await signInWithEmailAndPassword(auth, 'seed_admin@ambrits.test', 'Test@1234');
    console.log('✅ Admin authenticated.');

    const todayKey = getTodayKey();
    console.log(`📅 Target Date Key: ${todayKey}`);

    // 1. Fetch all employees to map names/IDs to UIDs
    const usersSnap = await getDocs(query(collection(db, 'users'), where('role', '==', 'employee')));
    const employeeList = [];
    usersSnap.forEach(d => {
      employeeList.push({ uid: d.id, ...d.data() });
    });

    console.log(`👥 Loaded ${employeeList.length} employees from database.`);

    if (employeeList.length === 0) {
      console.error('❌ No employees found in database. Run seed.js first.');
      process.exit(1);
    }

    // 2. Clean up existing records for today
    console.log('🗑️ Cleaning up today\'s existing attendance records...');
    const todayRecordsRef = collection(db, 'attendance', todayKey, 'records');
    const todayRecordsSnap = await getDocs(todayRecordsRef);
    for (const d of todayRecordsSnap.docs) {
      await deleteDoc(d.ref);
    }
    console.log('✅ Today\'s attendance records cleaned up.');

    console.log('ℹ️ Skipping leave requests deletion (not permitted by Firestore security rules). We will check for existing approved leaves instead.');

    // 3. Shuffle employees to distribute states randomly
    shuffle(employeeList);

    // We will distribute the states among the first 14 employees:
    // - 4: Working (Present)
    // - 1: Working (Late)
    // - 2: On Break
    // - 2: Client Visit
    // - 2: Checked Out (Offline)
    // - 1: On Leave (Single-day approved leave)
    // - 2: On Leave (Multi-day approved leave)
    // - Remaining (usually 1 or 2): Absent (no records, no leaves)

    console.log('📝 Seeding today\'s states for 14 employees...');

    for (let i = 0; i < Math.min(employeeList.length, 14); i++) {
      const emp = employeeList[i];
      const uid = emp.uid;
      const name = emp.name;

      if (i < 4) {
        // --- 4 employees: Working (Present) ---
        const checkIn = tsAt(8, 45 + (i * 5)); // 8:45, 8:50, 8:55, 9:00
        const recordRef = doc(db, 'attendance', todayKey, 'records', uid);
        await setDoc(recordRef, {
          employeeId: uid,
          employeeName: name,
          checkInTime: checkIn,
          checkOutTime: null,
          status: 'present',
          workStatus: 'working',
          date: todayKey,
          sessions: [{ checkInTime: checkIn.toDate().toISOString(), checkOutTime: null }],
          statusHistory: [{ status: 'working', timestamp: checkIn.toDate().toISOString() }],
          deviceInfo: { brand: 'Samsung', modelName: 'Galaxy S21', osName: 'Android', deviceId: `mock_dev_${uid}` },
          securityFlags: { isFlagged: false, adminApproval: 'approved' }
        });
        console.log(`   [${i+1}/14] ✅ ${name} -> WORKING (Present)`);

      } else if (i === 4) {
        // --- 1 employee: Working (Late) ---
        const checkIn = tsAt(9, 35); // Late (grace is 15 mins)
        const recordRef = doc(db, 'attendance', todayKey, 'records', uid);
        await setDoc(recordRef, {
          employeeId: uid,
          employeeName: name,
          checkInTime: checkIn,
          checkOutTime: null,
          status: 'late',
          workStatus: 'working',
          date: todayKey,
          sessions: [{ checkInTime: checkIn.toDate().toISOString(), checkOutTime: null }],
          statusHistory: [{ status: 'working', timestamp: checkIn.toDate().toISOString() }],
          deviceInfo: { brand: 'OnePlus', modelName: 'OnePlus 9', osName: 'Android', deviceId: `mock_dev_${uid}` },
          securityFlags: { isFlagged: false, adminApproval: 'approved' }
        });
        console.log(`   [${i+1}/14] ⚠️ ${name} -> WORKING (Late)`);

      } else if (i < 7) {
        // --- 2 employees: On Break ---
        const checkIn = tsAt(9, 2);
        const recordRef = doc(db, 'attendance', todayKey, 'records', uid);
        await setDoc(recordRef, {
          employeeId: uid,
          employeeName: name,
          checkInTime: checkIn,
          checkOutTime: null,
          status: 'present',
          workStatus: 'on_break',
          date: todayKey,
          sessions: [{ checkInTime: checkIn.toDate().toISOString(), checkOutTime: null }],
          statusHistory: [
            { status: 'working', timestamp: checkIn.toDate().toISOString() },
            { status: 'on_break', timestamp: tsAt(11, 30).toDate().toISOString() }
          ],
          deviceInfo: { brand: 'Google', modelName: 'Pixel 6', osName: 'Android', deviceId: `mock_dev_${uid}` },
          securityFlags: { isFlagged: false, adminApproval: 'approved' }
        });
        console.log(`   [${i+1}/14] 🟡 ${name} -> ON BREAK`);

      } else if (i < 9) {
        // --- 2 employees: Client Visit ---
        const checkIn = tsAt(9, 5);
        const recordRef = doc(db, 'attendance', todayKey, 'records', uid);
        await setDoc(recordRef, {
          employeeId: uid,
          employeeName: name,
          checkInTime: checkIn,
          checkOutTime: null,
          status: 'present',
          workStatus: 'client_visit',
          date: todayKey,
          sessions: [{ checkInTime: checkIn.toDate().toISOString(), checkOutTime: null }],
          statusHistory: [
            { status: 'working', timestamp: checkIn.toDate().toISOString() },
            { status: 'client_visit', timestamp: tsAt(10, 15).toDate().toISOString() }
          ],
          deviceInfo: { brand: 'Apple', modelName: 'iPhone 13', osName: 'iOS', deviceId: `mock_dev_${uid}` },
          securityFlags: { isFlagged: false, adminApproval: 'approved' }
        });
        console.log(`   [${i+1}/14] 🔴 ${name} -> CLIENT VISIT`);

      } else if (i < 11) {
        // --- 2 employees: Checked Out / Offline ---
        const checkIn = tsAt(9, 0);
        const checkOut = tsAt(18, 0);
        const recordRef = doc(db, 'attendance', todayKey, 'records', uid);
        await setDoc(recordRef, {
          employeeId: uid,
          employeeName: name,
          checkInTime: checkIn,
          checkOutTime: checkOut,
          status: 'present',
          workStatus: 'offline',
          date: todayKey,
          sessions: [{ checkInTime: checkIn.toDate().toISOString(), checkOutTime: checkOut.toDate().toISOString() }],
          statusHistory: [
            { status: 'working', timestamp: checkIn.toDate().toISOString() },
            { status: 'offline', timestamp: checkOut.toDate().toISOString() }
          ],
          deviceInfo: { brand: 'Xiaomi', modelName: 'Redmi Note 10', osName: 'Android', deviceId: `mock_dev_${uid}` },
          securityFlags: { isFlagged: false, adminApproval: 'approved' }
        });
        console.log(`   [${i+1}/14] ⚫ ${name} -> CHECKED OUT (Offline)`);

      } else if (i === 11) {
        // --- 1 employee: On Leave (Single-day) ---
        // Check if there is already an approved leave request for this employee covering today
        const existingQuery = query(collection(db, 'leaveRequests'), where('employeeId', '==', uid), where('status', '==', 'approved'));
        const existingSnap = await getDocs(existingQuery);
        let hasLeave = false;
        existingSnap.forEach(dSnap => {
          const lData = dSnap.data();
          if (lData.startDate <= todayKey && lData.endDate >= todayKey) {
            hasLeave = true;
          }
        });

        if (hasLeave) {
          console.log(`   [${i+1}/14] 🔵 ${name} -> Already has approved leave today`);
        } else {
          const leaveRef = doc(collection(db, 'leaveRequests'));
          await setDoc(leaveRef, {
            id: leaveRef.id,
            employeeId: uid,
            employeeName: name,
            type: 'Casual',
            date: todayKey,
            startDate: todayKey,
            endDate: todayKey,
            reason: `Demo Mock Leave - ${LEAVE_REASONS[0]}`,
            status: 'approved',
            adminRemark: 'Approved, thanks for informing.',
            requestedAt: tsAt(10, 0, -2),
            resolvedAt: tsAt(11, 0, -2),
          });
          console.log(`   [${i+1}/14] 🔵 ${name} -> Created ON LEAVE (Single-day: ${todayKey})`);
        }

      } else {
        // --- 2 employees: On Leave (Multi-day) ---
        const offset = i === 12 ? 1 : 2; // leaves ending in 1 or 2 days
        const startDate = getOffsetDateKey(-1); // started yesterday
        const endDate = getOffsetDateKey(offset);

        // Check if there is already an approved leave request for this employee covering today
        const existingQuery = query(collection(db, 'leaveRequests'), where('employeeId', '==', uid), where('status', '==', 'approved'));
        const existingSnap = await getDocs(existingQuery);
        let hasLeave = false;
        existingSnap.forEach(dSnap => {
          const lData = dSnap.data();
          if (lData.startDate <= todayKey && lData.endDate >= todayKey) {
            hasLeave = true;
          }
        });

        if (hasLeave) {
          console.log(`   [${i+1}/14] 🔵 ${name} -> Already has approved leave today`);
        } else {
          const leaveRef = doc(collection(db, 'leaveRequests'));
          await setDoc(leaveRef, {
            id: leaveRef.id,
            employeeId: uid,
            employeeName: name,
            type: i === 12 ? 'Sick' : 'Casual',
            date: startDate,
            startDate,
            endDate,
            reason: `Demo Mock Leave - ${LEAVE_REASONS[i - 11]}`,
            status: 'approved',
            adminRemark: 'Approved by admin.',
            requestedAt: tsAt(9, 30, -3),
            resolvedAt: tsAt(10, 15, -3),
          });
          console.log(`   [${i+1}/14] 🔵 ${name} -> Created ON LEAVE (Multi-day: ${startDate} to ${endDate})`);
        }
      }
    }

    // Output any remaining employees as Absent
    if (employeeList.length > 14) {
      console.log('\n❌ Remaining employees will have no records and show as ABSENT:');
      for (let i = 14; i < employeeList.length; i++) {
        console.log(`   - ${employeeList[i].name} (ABSENT)`);
      }
    }

    console.log('\n🎉 ALL DONE! Today\'s demo data seeded with 14 active states.');

  } catch (err) {
    console.error('❌ Error seeding demo database:', err.message);
  }
  process.exit(0);
}

run();
