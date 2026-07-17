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

async function listUsers() {
  console.log('Logging in as seed_admin@ambrits.test...');
  await signInWithEmailAndPassword(auth, 'seed_admin@ambrits.test', 'Test@1234');
  console.log('Logged in successfully!');
  
  const snap = await getDocs(collection(db, 'users'));
  console.log('\n--- Current Firestore Users ---');
  snap.docs.forEach(d => {
    const user = d.data();
    console.log(`Email: ${user.email} | Name: ${user.name} | Role: ${user.role} | ID: ${d.id} | empId: ${user.employeeId}`);
  });
  console.log('-------------------------------\n');
  process.exit(0);
}

listUsers().catch(console.error);
