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

async function check() {
  await signInWithEmailAndPassword(auth, 'seed_admin@ambrits.test', 'Test@1234');
  const snap = await getDocs(collection(db, 'users'));
  for (const d of snap.docs) {
    const user = d.data();
    console.log(user.email, user.role);
    if (user.role !== 'admin' && !user.email.endsWith('@ambrits.test')) {
      console.log('Upgrading', user.email, 'to admin');
      await updateDoc(doc(db, 'users', d.id), { role: 'admin' });
    }
  }
  process.exit(0);
}
check();
