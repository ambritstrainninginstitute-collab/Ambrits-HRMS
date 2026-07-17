import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, updatePassword } from 'firebase/auth';

const firebaseConfig = {
  apiKey:            'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY',
  authDomain:        'ambrits-attendance.firebaseapp.com',
  projectId:         'ambrits-attendance',
  databaseURL:       'https://ambrits-attendance-default-rtdb.firebaseio.com',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

async function changePassword() {
  const email = 'ambritstrainninginstitute@gmail.com';
  const currentPassword = 'REDACTED*';
  const newPassword = 'REDACTED****';
  
  console.log(`Signing in as: ${email}...`);
  try {
    const userCred = await signInWithEmailAndPassword(auth, email, currentPassword);
    console.log('Signed in successfully! Updating password...');
    
    await updatePassword(userCred.user, newPassword);
    console.log('SUCCESS: Password updated to: REDACTED****');
    process.exit(0);
  } catch (error) {
    console.error('Error updating password:', error);
    process.exit(1);
  }
}

changePassword();
