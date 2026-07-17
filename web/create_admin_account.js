import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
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

async function createAdmin() {
  const email = 'ambritstrainninginstitute@gmail.com';
  const password = 'REDACTED*'; // Temporary password
  
  console.log(`Creating Auth account for: ${email}...`);
  try {
    const userCred = await createUserWithEmailAndPassword(auth, email, password);
    const uid = userCred.user.uid;
    console.log(`Successfully created Auth account. UID: ${uid}`);
    
    console.log(`Writing Firestore user document with admin role...`);
    await setDoc(doc(db, 'users', uid), {
      name: 'Ambrits Admin',
      email: email,
      role: 'admin',
      employeeId: 'AMB-ADMIN',
      phone: null,
      jobTitle: 'Administrator',
      department: 'Management',
      fcmToken: null,
      createdAt: new Date()
    });
    
    console.log('\n======================================================');
    console.log('SUCCESS: Admin account created successfully!');
    console.log(`Email: ${email}`);
    console.log(`Password: ${password}`);
    console.log('======================================================\n');
    process.exit(0);
  } catch (error) {
    console.error('Error creating admin account:', error);
    process.exit(1);
  }
}

createAdmin();
