import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, getDocs } from 'firebase/firestore';

const firebaseConfig = {
  apiKey:            'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY',
  authDomain:        'ambrits-attendance.firebaseapp.com',
  projectId:         'ambrits-attendance',
  databaseURL:       'https://ambrits-attendance-default-rtdb.firebaseio.com',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function check() {
  await signInWithEmailAndPassword(auth, 'seed_admin@ambrits.test', 'Test@1234');
  const dateStr = '2026-06-13';
  console.log('Today is:', dateStr);
  
  const snap = await getDocs(collection(db, 'attendance', dateStr, 'records'));
  console.log(`\n--- Attendance Records for ${dateStr} ---`);
  snap.docs.forEach(d => {
    console.log(JSON.stringify({ id: d.id, ...d.data() }, null, 2));
  });
  console.log('------------------------------------\n');
  process.exit(0);
}

check().catch(console.error);
