const { initializeApp } = require("firebase/app");
const { getFirestore, collection, getDocs } = require("firebase/firestore");
const { getAuth, signInWithEmailAndPassword } = require("firebase/auth");

const attConfig = {
  apiKey: "AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY",
  authDomain: "ambrits-attendance.firebaseapp.com",
  projectId: "ambrits-attendance",
  storageBucket: "ambrits-attendance.firebasestorage.app",
};
const app = initializeApp(attConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function run() {
  await signInWithEmailAndPassword(auth, "ambritstrainninginstitute@gmail.com", "REDACTED****");
  const snap = await getDocs(collection(db, "users"));
  console.log("Total users in ambrits-attendance DB:", snap.size);
  let noRole = 0;
  const roles = {};
  snap.forEach(d => {
    const r = d.data().role;
    if (r) roles[r] = (roles[r] || 0) + 1;
    else noRole++;
  });
  console.log("Roles breakdown:", roles);
  console.log("Users with NO role:", noRole);
  process.exit(0);
}

run();
