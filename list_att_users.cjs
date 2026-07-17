/**
 * list_att_users.cjs
 * Lists ALL user docs in attendance Firestore so we can see what's there.
 */
const { initializeApp } = require("firebase/app");
const { getFirestore, collection, getDocs } = require("firebase/firestore");
const { getAuth, signInWithEmailAndPassword } = require("firebase/auth");

const attConfig = {
  apiKey: "AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY",
  authDomain: "ambrits-attendance.firebaseapp.com",
  projectId: "ambrits-attendance",
  storageBucket: "ambrits-attendance.firebasestorage.app",
  messagingSenderId: "847313092876",
  appId: "1:847313092876:web:3108606c923cce6adf8929",
};
const attApp = initializeApp(attConfig, "att");
const attAuth = getAuth(attApp);
const attDb = getFirestore(attApp);

async function run() {
  await signInWithEmailAndPassword(attAuth, "ambritstrainninginstitute@gmail.com", "REDACTED****");
  const snap = await getDocs(collection(attDb, "users"));
  const rows = [];
  snap.forEach(d => {
    const data = d.data();
    rows.push({ DocID: d.id, Name: data.name, Email: data.email, Role: data.role });
  });
  console.log(`Total docs: ${rows.length}`);
  console.table(rows);
  process.exit(0);
}
run().catch(e => { console.error(e.message); process.exit(1); });
