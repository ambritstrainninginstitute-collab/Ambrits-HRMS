import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey:            'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY',
  authDomain:        'ambrits-attendance.firebaseapp.com',
  projectId:         'ambrits-attendance',
  databaseURL:       'https://ambrits-attendance-default-rtdb.firebaseio.com',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function downgradeAch() {
  console.log('Logging in as seed_admin@ambrits.test...');
  await signInWithEmailAndPassword(auth, 'seed_admin@ambrits.test', 'Test@1234');
  console.log('Logged in successfully!');
  
  const userId = '0sMWKoeyLyQhpqlCUKDXPaOpfyr2';
  console.log(`Downgrading user Ach (${userId}) to 'employee'...`);
  
  await updateDoc(doc(db, 'users', userId), { role: 'employee' });
  
  console.log('User role updated successfully in Firestore!');
  process.exit(0);
}

downgradeAch().catch(console.error);
