/**
 * Mock Data Generator for ambrits-attendance
 * Generates 30 days of realistic attendance and leave for a specific user.
 * 
 * Run: node generate_mock_data.js <user-uid> <user-name>
 */

const { initializeApp } = require('firebase/app');
const { getAuth, signInWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, doc, setDoc, collection, Timestamp, writeBatch } = require('firebase/firestore');

const firebaseConfig = {
  apiKey:            'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY',
  authDomain:        'ambrits-attendance.firebaseapp.com',
  projectId:         'ambrits-attendance',
  storageBucket:     'ambrits-attendance.firebasestorage.app',
  messagingSenderId: '847313092876',
  appId:             '1:847313092876:web:3108606c923cce6adf8929',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

function dateStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
}

function tsAt(hour, min, offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(hour, min, 0, 0);
  return Timestamp.fromDate(d);
}

function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

async function generate() {
  const uid = process.argv[2];
  const name = process.argv[3] || 'Test Employee';

  if (!uid) {
    console.error('❌ Please provide a user UID.');
    process.exit(1);
  }

  console.log(`🚀 Generating 30-day mock data for: ${name} (${uid})`);

  try {
    await signInWithEmailAndPassword(auth, 'seed_admin@ambrits.test', 'Test@1234');
    console.log('✅ Admin authenticated');

    const batch = writeBatch(db);
    let count = 0;

    for (let i = -30; i < 0; i++) {
      const date = dateStr(i);
      const dayOfWeek = new Date(date + 'T00:00:00').getDay();
      if (dayOfWeek === 0 || dayOfWeek === 6) continue; // Skip weekends

      // 10% chance of leave
      if (Math.random() < 0.1) {
        const leaveRef = doc(collection(db, 'leaveRequests'));
        batch.set(leaveRef, {
          employeeId: uid,
          employeeName: name,
          type: 'sick',
          startDate: date,
          endDate: date,
          reason: 'Generated mock leave',
          status: 'approved',
          adminRemark: 'Auto-approved mock data',
          createdAt: tsAt(8, 0, i),
          updatedAt: tsAt(9, 0, i),
        });
        console.log(`   🗓️ Added leave for ${date}`);
        continue;
      }

      // Attendance
      const isLate = Math.random() < 0.2;
      const inH = 9;
      const inM = isLate ? rand(16, 45) : rand(0, 14);
      const outH = rand(17, 19);
      const outM = rand(0, 59);

      const inTs = tsAt(inH, inM, i);
      const outTs = tsAt(outH, outM, i);
      const totalHrs = parseFloat(((outH - inH) + (outM - inM) / 60).toFixed(2));

      const attRef = doc(db, 'attendance', date, 'records', `${uid}_${date}`);
      batch.set(attRef, {
        userId: uid,
        employeeId: uid,
        employeeName: name,
        userName: name,
        date,
        checkInTime: inTs,
        checkInTimeMs: inTs.toMillis(),
        checkOutTime: outTs,
        checkOutTimeMs: outTs.toMillis(),
        status: isLate ? 'late' : 'present',
        workStatus: 'offline',
        totalHours: totalHrs,
        platform: 'generator',
        createdAt: inTs,
      });
      console.log(`   ✅ Added attendance for ${date} (${isLate ? 'LATE' : 'OK'})`);
      count++;
    }

    await batch.commit();
    console.log(`\n🎉 Done! Added ${count} attendance records and several leave requests.`);

  } catch (err) {
    console.error('❌ Error:', err.message);
  }
  process.exit(0);
}

generate();
