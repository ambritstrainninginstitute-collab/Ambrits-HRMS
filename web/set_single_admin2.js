import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, getDocs, doc, updateDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey:            'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY',
  authDomain:        'ambrits-attendance.firebaseapp.com',
  projectId:         'ambrits-attendance',
  databaseURL:       'https://ambrits-attendance-default-rtdb.firebaseio.com',
};

// Log in as the SOLE admin to downgrade everyone else
const ADMIN_EMAIL = 'ambritstrainninginstitute@gmail.com';
const ADMIN_PASS  = process.argv[2]; // Pass password as CLI argument

if (!ADMIN_PASS) {
  console.error('Usage: node set_single_admin2.js <admin_password>');
  process.exit(1);
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function setSingleAdmin() {
  console.log(`Logging in as ${ADMIN_EMAIL}...`);
  await signInWithEmailAndPassword(auth, ADMIN_EMAIL, ADMIN_PASS);
  console.log('Logged in! Fetching all users...');

  const snap = await getDocs(collection(db, 'users'));
  let changed = 0;

  for (const d of snap.docs) {
    const user = d.data();
    if (user.email === ADMIN_EMAIL) {
      console.log(`✅ Keeping ${user.email} as admin`);
      continue;
    }
    if (user.role === 'admin') {
      console.log(`🔽 Downgrading ${user.email} → employee`);
      await updateDoc(doc(db, 'users', d.id), { role: 'employee' });
      changed++;
    }
  }

  console.log(`\nDone! ${changed} account(s) downgraded to employee.`);
  console.log(`Only ${ADMIN_EMAIL} remains as admin.`);
  process.exit(0);
}

setSingleAdmin().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
