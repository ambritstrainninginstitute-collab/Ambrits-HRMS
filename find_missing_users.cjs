/**
 * find_missing_users.cjs
 * Compares AmbritsMain users (hub) vs ambrits-attendance users
 * and lists who is missing from the attendance DB.
 */
const { initializeApp } = require("firebase/app");
const { getFirestore, collection, getDocs } = require("firebase/firestore");
const { getAuth, signInWithEmailAndPassword } = require("firebase/auth");

// ── AmbritsMain (hub) ──────────────────────────────────────────────────────
const mainConfig = {
  apiKey: "AIzaSyCK4cDL_X6auBAPTYUK5PoKNPBU_62mRi8",
  authDomain: "ambrits-training-hub.firebaseapp.com",
  projectId: "ambrits-training-hub",
  storageBucket: "ambrits-training-hub.firebasestorage.app",
  messagingSenderId: "347128324982",
  appId: "1:347128324982:web:e67b128cbe65860edc5057",
};
const mainApp = initializeApp(mainConfig, "main");
const mainAuth = getAuth(mainApp);
const mainDb = getFirestore(mainApp);

// ── ambrits-attendance (mobile) ────────────────────────────────────────────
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
  // Sign into main hub
  await signInWithEmailAndPassword(mainAuth, "ambritstrainninginstitute@gmail.com", "REDACTED****");

  // Get all AmbritsMain users (exclude super_admin)
  const mainSnap = await getDocs(collection(mainDb, "users"));
  const mainUsers = [];
  mainSnap.forEach(d => {
    const data = d.data();
    if (data.role !== "super_admin") {
      mainUsers.push({ uid: d.id, name: data.name, email: data.email, role: data.role, phone: data.phone || "", employeeId: data.employeeId || "" });
    }
  });
  console.log(`\nAmbritsMain total staff (excl. super_admin): ${mainUsers.length}`);

  // Sign into attendance DB
  await signInWithEmailAndPassword(attAuth, "ambritstrainninginstitute@gmail.com", "REDACTED****");

  // Get all attendance DB users
  const attSnap = await getDocs(collection(attDb, "users"));
  const attEmails = new Set();
  attSnap.forEach(d => {
    const data = d.data();
    if (data.email) attEmails.add(data.email.toLowerCase());
  });
  console.log(`ambrits-attendance total users: ${attSnap.size}`);

  // Find missing
  const missing = mainUsers.filter(u => !attEmails.has((u.email || "").toLowerCase()));
  console.log(`\nMissing from attendance DB: ${missing.length}`);
  console.table(missing.map(u => ({ Name: u.name, Email: u.email, Role: u.role, EmpID: u.employeeId })));

  process.exit(0);
}
run().catch(e => { console.error("Fatal:", e.message); process.exit(1); });
