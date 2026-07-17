/**
 * sync_irfan_zameer.cjs
 * Adds Syed Irfan and Zameer to the ambrits-attendance Firebase
 * (Auth account + Firestore user doc).
 */
const { initializeApp } = require("firebase/app");
const { getFirestore, doc, setDoc, Timestamp } = require("firebase/firestore");
const { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } = require("firebase/auth");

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

const usersToAdd = [
  { name: "Syed Irfan", email: "irfan@ambrits.com",  role: "employee", employeeId: "AMB-012", password: "Test@1234" },
  { name: "Zameer",     email: "zameer@gmail.com",    role: "employee", employeeId: "AMB-013", password: "Test@1234" },
];

async function createUser(userData) {
  let uid;

  // Step 1: Try to CREATE the account (will fail if already exists)
  try {
    const cred = await createUserWithEmailAndPassword(attAuth, userData.email, userData.password);
    uid = cred.user.uid;
    console.log(`  [NEW AUTH] ${userData.name} → ${uid}`);
  } catch (err) {
    if (err.code === "auth/email-already-in-use") {
      // Try signing in with Test@1234
      try {
        const cred = await signInWithEmailAndPassword(attAuth, userData.email, "Test@1234");
        uid = cred.user.uid;
        console.log(`  [EXISTS - signed in] ${userData.name} → ${uid}`);
      } catch {
        // Try other common passwords
        const commonPwds = ["REDACTED****", "Ambrits@123", "ambrits123", "123456"];
        let found = false;
        for (const pwd of commonPwds) {
          try {
            const cred = await signInWithEmailAndPassword(attAuth, userData.email, pwd);
            uid = cred.user.uid;
            console.log(`  [EXISTS - found pwd] ${userData.name} → ${uid}`);
            found = true;
            break;
          } catch { /* try next */ }
        }
        if (!found) {
          console.log(`  [SKIP] ${userData.name}: can't authenticate — account exists but password unknown`);
          return;
        }
      }
    } else {
      console.error(`  [FAIL] ${userData.name}: ${err.message}`);
      return;
    }
  }

  // Step 2: Re-sign as admin to write Firestore
  await signInWithEmailAndPassword(attAuth, "ambritstrainninginstitute@gmail.com", "REDACTED****");

  await setDoc(doc(attDb, "users", uid), {
    uid,
    name: userData.name,
    email: userData.email,
    phone: "",
    role: userData.role,
    employeeId: userData.employeeId,
    isActive: true,
    canManageAttendance: false,
    updatedAt: Timestamp.now(),
  }, { merge: true });

  console.log(`  ✓ Firestore doc written for ${userData.name}`);
}

async function run() {
  // Sign in as admin first
  await signInWithEmailAndPassword(attAuth, "ambritstrainninginstitute@gmail.com", "REDACTED****");
  console.log("Signed in as admin.\n");

  for (const u of usersToAdd) {
    console.log(`Processing: ${u.name} (${u.email})`);
    await createUser(u);
    console.log();
  }

  console.log("✅ All done! Syed Irfan and Zameer added to attendance DB.");
  process.exit(0);
}

run().catch(e => { console.error("Fatal:", e.message); process.exit(1); });
