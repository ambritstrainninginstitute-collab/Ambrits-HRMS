const { initializeApp } = require('firebase/app');
const { getAuth, signInWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, collection, getDocs, doc, getDoc, collectionGroup, query, limit, orderBy } = require('firebase/firestore');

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

async function diagnose() {
  console.log('--- DIAGNOSIS START ---');
  try {
    await signInWithEmailAndPassword(auth, 'seed_admin@ambrits.test', 'Test@1234');
    console.log('Signed in as admin');

    console.log('\n--- USERS COLLECTION ---');
    const uSnap = await getDocs(collection(db, 'users'));
    uSnap.forEach(d => {
      const u = d.data();
      console.log(`ID: ${d.id} | Name: ${u.name} | ID_Field: ${u.employeeId} | Role: ${u.role}`);
    });

    console.log('\n--- LATEST ATTENDANCE RECORDS (collectionGroup) ---');
    const aSnap = await getDocs(query(collectionGroup(db, 'records'), orderBy('createdAt', 'desc'), limit(5)));
    aSnap.forEach(d => {
      const a = d.data();
      console.log(`ID: ${d.id} | userId: ${a.userId} | employeeId: ${a.employeeId} | userName: ${a.userName} | empName: ${a.employeeName} | Date: ${a.date}`);
    });

  } catch (err) {
    console.error('Error:', err.message);
  }
  process.exit(0);
}

diagnose();
