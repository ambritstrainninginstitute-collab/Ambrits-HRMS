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

async function makeRealUsersAdmin() {
  console.log('Logging in as seeder admin...');
  await signInWithEmailAndPassword(auth, 'seed_admin@ambrits.test', 'Test@1234');
  
  console.log('Fetching users...');
  const snap = await getDocs(collection(db, 'users'));
  
  let count = 0;
  for (const d of snap.docs) {
    const user = d.data();
    // If it's not a test account and not the seeder, make it an admin!
    if (!user.email.endsWith('@ambrits.test')) {
      console.log(`Found real user: ${user.name} (${user.email}). Upgrading to ADMIN...`);
      await updateDoc(doc(db, 'users', d.id), { role: 'admin' });
      count++;
    }
  }
  
  console.log(`Successfully upgraded ${count} users to admin.`);
  process.exit(0);
}

makeRealUsersAdmin().catch(console.error);
