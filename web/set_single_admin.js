import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, getDocs, doc, updateDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey:            'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY',
  authDomain:        'ambrits-attendance.firebaseapp.com',
  projectId:         'ambrits-attendance',
  databaseURL:       'https://ambrits-attendance-default-rtdb.firebaseio.com',
};

const SOLE_ADMIN = 'ambritstrainninginstitute@gmail.com';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function setSingleAdmin() {
  await signInWithEmailAndPassword(auth, 'seed_admin@ambrits.test', 'Test@1234');
  const snap = await getDocs(collection(db, 'users'));

  for (const d of snap.docs) {
    const user = d.data();
    if (user.email === SOLE_ADMIN) {
      if (user.role !== 'admin') {
        await updateDoc(doc(db, 'users', d.id), { role: 'admin' });
        console.log(`✅ Set ${user.email} → admin`);
      } else {
        console.log(`✅ ${user.email} is already admin — no change needed`);
      }
    } else if (user.role === 'admin') {
      await updateDoc(doc(db, 'users', d.id), { role: 'employee' });
      console.log(`🔽 Downgraded ${user.email} → employee`);
    }
  }

  console.log('\nDone. Only ambritstrainninginstitute@gmail.com is admin.');
  process.exit(0);
}

setSingleAdmin().catch(console.error);
