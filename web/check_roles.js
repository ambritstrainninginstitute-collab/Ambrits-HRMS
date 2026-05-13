import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';

const firebaseConfig = {
  apiKey:            'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY',
  authDomain:        'ambrits-attendance.firebaseapp.com',
  projectId:         'ambrits-attendance',
  databaseURL:       'https://ambrits-attendance-default-rtdb.firebaseio.com',
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function checkUsers() {
  const snap = await getDocs(collection(db, 'users'));
  snap.docs.forEach(d => {
    const data = d.data();
    console.log(`User: ${data.name} | Email: ${data.email} | Role: ${data.role}`);
  });
  process.exit(0);
}
checkUsers();
