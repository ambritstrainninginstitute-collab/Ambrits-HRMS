import { initializeApp } from 'firebase/app';
import { getAuth, sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';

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
    console.log('Sending password reset email for alhannan@ambrits.com...');
    await sendPasswordResetEmail(auth, 'alhannan@ambrits.com');
    console.log('Password reset email sent successfully!');
  } catch (e) {
    console.error('Reset email error:', e);
  }

  // Also try signup or updating password via REST API if possible
  const API_KEY = firebaseConfig.apiKey;
  try {
    const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:resetPassword?key=${API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'alhannan@ambrits.com', requestType: 'PASSWORD_RESET' })
    });
    const data = await res.json();
    console.log('REST reset result:', data);
  } catch (e) {
    console.error('REST error:', e);
  }

  process.exit(0);
}

run();
