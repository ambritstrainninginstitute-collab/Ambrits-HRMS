/**
 * fix_habiba.cjs — Restores Habiba's Firestore doc.
 * Her Auth account UID is known from the sync: juuJlyDdd2RFh18q8mfNBnCk8H63
 * The doc was accidentally deleted, but Auth account is intact.
 */
const { initializeApp } = require("firebase/app");
const { getFirestore, doc, setDoc, Timestamp } = require("firebase/firestore");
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

// Known UID from the sync run: habiba@ambrits.com was [NEW] → juuJlyDdd2RFh18q8mfNBnCk8H63
const HABIBA_UID = "juuJlyDdd2RFh18q8mfNBnCk8H63";

async function run() {
  // Sign in as admin to write Firestore
  await signInWithEmailAndPassword(attAuth, "ambritstrainninginstitute@gmail.com", "REDACTED****");
  console.log("Signed in as admin.");

  await setDoc(doc(attDb, "users", HABIBA_UID), {
    uid: HABIBA_UID,
    name: "Habiba",
    email: "habiba@ambrits.com",
    phone: "",
    role: "counselor",
    employeeId: "AMB-02",
    isActive: true,
    canManageAttendance: false,
    updatedAt: Timestamp.now(),
  }, { merge: true });

  console.log(`✓ Habiba restored! UID: ${HABIBA_UID}`);
  process.exit(0);
}

run().catch(e => { console.error("Fatal:", e.message); process.exit(1); });
