const { initializeApp } = require('firebase/app');
const { getAuth, signInWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, collectionGroup, getDocs, query, where } = require('firebase/firestore');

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
const db = getFirestore(app);

async function run() {
  try {
    await signInWithEmailAndPassword(getAuth(app), 'seed_admin@ambrits.test', 'Test@1234');
    console.log('✅ Logged in.');

    // Query all records in the 'records' subcollection (since attendance documents have a 'records' subcollection)
    const recordsSnap = await getDocs(collectionGroup(db, 'records'));
    console.log(`Checking ${recordsSnap.size} total attendance records...`);
    
    let count = 0;
    recordsSnap.forEach(d => {
      const data = d.data();
      if (data.workStatus === 'on_leave') {
        console.log(`Found record with workStatus = 'on_leave':`);
        console.log(`  Doc ID: ${d.id}`);
        console.log(`  Path: ${d.ref.path}`);
        console.log(`  employeeName: ${data.employeeName}`);
        console.log(`  date: ${data.date}`);
        console.log(`  startDate: ${data.startDate}`);
        console.log(`  endDate: ${data.endDate}`);
        count++;
      }
    });
    console.log(`Found ${count} records.`);
  } catch (err) {
    console.error('Error:', err.message);
  }
  process.exit(0);
}

run();
