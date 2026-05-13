import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, getDocs, doc, updateDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey:            'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY',
  authDomain:        'ambrits-attendance.firebaseapp.com',
  projectId:         'ambrits-attendance',
  databaseURL:       'https://ambrits-attendance-default-rtdb.firebaseio.com',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function fixRoles() {
  await signInWithEmailAndPassword(auth, 'seed_admin@ambrits.test', 'Test@1234');
  const snap = await getDocs(collection(db, 'users'));
  let fixedCount = 0;
  for (const d of snap.docs) {
    const user = d.data();
    // Downgrade any account ending in @ambrits.local or @ambrits.test EXCEPT seed_admin
    if ((user.email.endsWith('@ambrits.local') || user.email.endsWith('@ambrits.test')) && user.email !== 'seed_admin@ambrits.test') {
      if (user.role === 'admin') {
        console.log(`Downgrading ${user.email} back to employee...`);
        await updateDoc(doc(db, 'users', d.id), { role: 'employee' });
        fixedCount++;
      }
    }
  }
  console.log(`Successfully downgraded ${fixedCount} test accounts back to employee.`);
  process.exit(0);
}
fixRoles().catch(console.error);
