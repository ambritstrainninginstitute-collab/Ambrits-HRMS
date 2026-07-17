/**
 * Seed Demo Data for today with exact mix and proper cleanup
 * Populates today's attendance and leaves.
 * 
 * Run: node scratch/seed_demo_clean.js
 */

const { initializeApp } = require('firebase/app');
const { getAuth, signInWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, doc, setDoc, deleteDoc, updateDoc, collection, getDocs, query, where, Timestamp } = require('firebase/firestore');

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
  'Severe migraine and needing rest',
  'Family marriage ceremony',
  'Urgent bank and relocation paperwork',
  'Routine health checkup',
  'Car repair and breakdown service',
  'Out of station family visit',
];

async function run() {
  try {
    console.log('🔑 Authenticating as admin...');
    await signInWithEmailAndPassword(auth, 'seed_admin@ambrits.test', 'Test@1234');
    console.log('✅ Admin authenticated.');

    const todayKey = getTodayKey();
    console.log(`📅 Today's Date Key: ${todayKey}`);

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

    // 2. Clean up today's attendance records
    console.log('🗑️ Cleaning up today\'s existing attendance records...');
    const todayRecordsRef = collection(db, 'attendance', todayKey, 'records');
    const todayRecordsSnap = await getDocs(todayRecordsRef);
    for (const d of todayRecordsSnap.docs) {
      await deleteDoc(d.ref);
    }
    console.log('✅ Today\'s attendance records cleaned up.');

    // 3. Deactivate old approved leave requests that overlap with today
    // Since we cannot delete them directly (security rules don't permit delete), we update status to 'rejected'
    console.log('🔄 Deactivating old approved leaves overlapping with today...');
    const leavesSnap = await getDocs(collection(db, 'leaveRequests'));
    let deactivatedCount = 0;
    for (const d of leavesSnap.docs) {
      const data = d.data();
      const s = data.startDate || data.date;
      const e = data.endDate || s;
      if (data.status === 'approved' && s && e && s <= todayKey && e >= todayKey) {
        console.log(`   Deactivating approved leave for ${data.employeeName} (${s} to ${e})`);
        await updateDoc(d.ref, { status: 'rejected', adminRemark: 'Superseded by new demo seed' });
        deactivatedCount++;
      }
    }
    console.log(`✅ Deactivated ${deactivatedCount} old approved leaves.`);

    // 4. Shuffle employees to distribute states randomly
    shuffle(employeeList);

    // Distribution of 14 employees:
    // - 0 to 3 (4): Working (Present)
    // - 4 (1): Working (Late)
    // - 5 to 6 (2): On Break
    // - 7 to 8 (2): Client Visit
    // - 9 to 10 (2): Checked Out (Offline)
    // - 11 (1): On Leave (Single-day approved leave today, NO attendance record)
    // - 12 to 13 (2): On Leave (Multi-day approved leave overlapping today, NO attendance record)
    // - Remaining (usually 2): Absent (no records today). We will create pending leave requests for them starting next week.

    console.log('📝 Seeding today\'s states for employees...');

    for (let i = 0; i < employeeList.length; i++) {
      const emp = employeeList[i];
      const uid = emp.uid;
      const name = emp.name;

      if (i < 4) {
        // --- 4 employees: Working (Present) ---
        const checkIn = tsAt(8, 45 + (i * 5));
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
        console.log(`   [${i+1}/${employeeList.length}] ✅ ${name} -> WORKING (Present)`);

      } else if (i === 4) {
        // --- 1 employee: Working (Late) ---
        const checkIn = tsAt(9, 35);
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
        console.log(`   [${i+1}/${employeeList.length}] ⚠️ ${name} -> WORKING (Late)`);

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
        console.log(`   [${i+1}/${employeeList.length}] 🟡 ${name} -> ON BREAK`);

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
        console.log(`   [${i+1}/${employeeList.length}] 🔴 ${name} -> CLIENT VISIT`);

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
        console.log(`   [${i+1}/${employeeList.length}] ⚫ ${name} -> CHECKED OUT (Offline)`);

      } else if (i === 11) {
        // --- 1 employee: On Leave (Single-day approved leave today, NO attendance record) ---
        const leaveRef = doc(collection(db, 'leaveRequests'));
        const reason = `Demo Leave - ${LEAVE_REASONS[0]}`;
        await setDoc(leaveRef, {
          id: leaveRef.id,
          employeeId: uid,
          employeeName: name,
          type: 'Casual',
          date: todayKey,
          startDate: todayKey,
          endDate: todayKey,
          reason,
          status: 'approved',
          adminRemark: 'Approved by system for demo.',
          requestedAt: tsAt(10, 0, -2),
          resolvedAt: tsAt(11, 0, -2),
        });
        console.log(`   [${i+1}/${employeeList.length}] 🔵 ${name} -> Created APPROVED LEAVE (Single-day: ${todayKey})`);

      } else if (i < 14) {
        // --- 2 employees: On Leave (Multi-day approved leaves overlapping today, NO attendance records) ---
        const offset = i === 12 ? 1 : 2; // leaves ending in 1 or 2 days
        const startDate = getOffsetDateKey(-1); // started yesterday
        const endDate = getOffsetDateKey(offset);
        const reason = `Demo Leave - ${LEAVE_REASONS[i - 11]}`;
        const leaveRef = doc(collection(db, 'leaveRequests'));
        await setDoc(leaveRef, {
          id: leaveRef.id,
          employeeId: uid,
          employeeName: name,
          type: i === 12 ? 'Sick' : 'Casual',
          date: startDate,
          startDate,
          endDate,
          reason,
          status: 'approved',
          adminRemark: 'Approved by system for demo.',
          requestedAt: tsAt(9, 30, -3),
          resolvedAt: tsAt(10, 15, -3),
        });
        console.log(`   [${i+1}/${employeeList.length}] 🔵 ${name} -> Created APPROVED LEAVE (Multi-day: ${startDate} to ${endDate})`);

      } else {
        // --- Remaining 2 employees: Absent today, with PENDING leave requests starting next Monday ---
        const nextMonday = getOffsetDateKey(7);
        const nextWednesday = getOffsetDateKey(9);
        const reason = `Demo Pending Leave - ${LEAVE_REASONS[i - 11] || 'Medical consultation'}`;
        const leaveRef = doc(collection(db, 'leaveRequests'));
        await setDoc(leaveRef, {
          id: leaveRef.id,
          employeeId: uid,
          employeeName: name,
          type: i === 14 ? 'Casual' : 'Sick',
          date: nextMonday,
          startDate: nextMonday,
          endDate: nextWednesday,
          reason,
          status: 'pending',
          adminRemark: null,
          requestedAt: tsAt(8, 0, 0),
          resolvedAt: null,
        });
        console.log(`   [${i+1}/${employeeList.length}] ❌ ${name} -> ABSENT today (Created PENDING LEAVE request starting next Monday: ${nextMonday})`);
      }
    }

    console.log('\n🎉 ALL DONE! Today\'s demo data seeded with clean, exact 14 active states (and 2 absent with pending leaves).');

  } catch (err) {
    console.error('❌ Error seeding demo database:', err.message);
  }
  process.exit(0);
}

run();
