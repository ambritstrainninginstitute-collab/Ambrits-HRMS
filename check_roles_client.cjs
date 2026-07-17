const { initializeApp } = require("firebase/app");
const { getFirestore, collection, getDocs, query, where } = require("firebase/firestore");

const attConfig = {
  apiKey: "AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY",
  authDomain: "ambrits-attendance.firebaseapp.com",
  projectId: "ambrits-attendance",
  storageBucket: "ambrits-attendance.firebasestorage.app",
  messagingSenderId: "847313092876",
  appId: "1:847313092876:web:3108606c923cce6adf8929",
};
const { getAuth, signInWithEmailAndPassword } = require("firebase/auth");
const app = initializeApp(attConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function run() {
  await signInWithEmailAndPassword(auth, "ambritstrainninginstitute@gmail.com", "REDACTED****");
  const snap = await getDocs(collection(db, "users"));
  const roles = {};
  snap.forEach(d => {
    const r = d.data().role;
    roles[r] = (roles[r] || 0) + 1;
  });
  console.log("Roles breakdown in Attendance DB:");
  console.log(roles);
  
  const inQ = query(collection(db, "users"), where('role', 'in', ['employee', 'counselor', 'trainer', 'marketer']));
  const inSnap = await getDocs(inQ);
  console.log(`\n'in' query size: ${inSnap.size}`);
  
  process.exit(0);
}

run();
