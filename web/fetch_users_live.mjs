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

async function run() {
  try {
    console.log('Logging in as ambritstrainninginstitute@gmail.com...');
    const cred = await signInWithEmailAndPassword(auth, 'ambritstrainninginstitute@gmail.com', 'REDACTED****');
    console.log('Logged in successfully! UID:', cred.user.uid);

    const snap = await getDocs(collection(db, 'users'));
    console.log('Total users found:', snap.size);
    const users = [];
    snap.forEach(d => {
      const u = d.data();
      users.push({
        id: d.id,
        name: u.name || 'N/A',
        email: u.email || 'N/A',
        role: u.role || 'employee',
        employeeId: u.employeeId || d.id,
        department: u.department || 'General',
        jobTitle: u.jobTitle || 'Staff',
        phone: u.phone || 'N/A',
      });
    });
    console.log(JSON.stringify(users, null, 2));
  } catch (e) {
    console.error('Error:', e);
  }
  process.exit(0);
}

run();
