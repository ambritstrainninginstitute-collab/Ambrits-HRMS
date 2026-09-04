import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';

const firebaseConfig = {
  apiKey:            'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY',
  authDomain:        'ambrits-attendance.firebaseapp.com',
  projectId:         'ambrits-attendance',
  databaseURL:       'https://ambrits-attendance-default-rtdb.firebaseio.com',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

async function run() {
  try {
    const res = await signInWithEmailAndPassword(auth, 'alhannan@ambrits.com', 'REDACTED****');
    console.log('SUCCESS:', res.user.uid, res.user.email);
  } catch (e) {
    console.log('FAIL:', e.code, e.message);
  }
  process.exit(0);
}
run();
