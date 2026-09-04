import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey:            'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY',
  authDomain:        'ambrits-attendance.firebaseapp.com',
  projectId:         'ambrits-attendance',
  databaseURL:       'https://ambrits-attendance-default-rtdb.firebaseio.com',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function setup() {
  const email = 'alhannan_test@ambrits.com';
  const password = 'REDACTED****';
  let uid;
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    uid = cred.user.uid;
    console.log('Logged in existing employee:', uid);
  } catch (e) {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      uid = cred.user.uid;
      console.log('Created new employee:', uid);
    } catch (err) {
      console.error('Error creating user:', err);
    }
  }

  if (uid) {
    await setDoc(doc(db, 'users', uid), {
      name: 'Alhannan Test',
      email: email,
      role: 'employee',
      employeeId: 'AMB-TEST-01',
      allowWFH: true,
      createdAt: new Date(),
    }, { merge: true });
    console.log('Firestore doc updated for', email);
  }
  process.exit(0);
}
setup();
