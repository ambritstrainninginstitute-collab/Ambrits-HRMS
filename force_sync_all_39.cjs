/**
 * force_sync_all_39.cjs
 * Reads AmbritsMain staff and ensures they all exist in ambrits-attendance.
 * Uses the exported accounts.json to find existing Auth UIDs without needing passwords.
 */
const fs = require("fs");
const { initializeApp } = require("firebase/app");
const { getFirestore, collection, getDocs, doc, setDoc, Timestamp } = require("firebase/firestore");
const { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } = require("firebase/auth");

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

const mainAuth = getAuth(mainApp);

async function run() {
  console.log("Loading exported auth accounts...");
  const accountsData = JSON.parse(fs.readFileSync("accounts.json", "utf8"));
  const existingAuthMap = {};
  accountsData.users.forEach(u => {
    if (u.email) existingAuthMap[u.email.toLowerCase()] = u.localId;
  });

  console.log("Signing in as Admin on AmbritsMain DB...");
  await signInWithEmailAndPassword(mainAuth, "ambritstrainninginstitute@gmail.com", "REDACTED****");

  console.log("Fetching staff from AmbritsMain...");
  const mainSnap = await getDocs(collection(mainDb, "users"));
  const staffToSync = [];
  mainSnap.forEach(d => {
    const data = d.data();
    if (data.role !== "super_admin") {
      staffToSync.push({ 
        name: data.name, 
        email: data.email, 
        role: data.role, 
        phone: data.phone || "", 
        employeeId: data.employeeId || "",
        password: data.password || "Test@1234"
      });
    }
  });
  console.log(`Found ${staffToSync.length} staff to sync.\n`);

  console.log("Signing in as Admin on Attendance DB...");
  await signInWithEmailAndPassword(attAuth, "ambritstrainninginstitute@gmail.com", "REDACTED****");
  console.log("Admin sign-in successful.\n");

  let syncedCount = 0;

  for (const s of staffToSync) {
    const emailLower = (s.email || "").toLowerCase();
    if (!emailLower) continue;

    let uid = existingAuthMap[emailLower];
    let isNewAuth = false;

    if (!uid) {
      // Need to create Auth account
      try {
        const cred = await createUserWithEmailAndPassword(attAuth, s.email, "Test@1234");
        uid = cred.user.uid;
        isNewAuth = true;
        console.log(`[NEW AUTH] Created auth for ${s.name} -> ${uid}`);
        
        // Re-authenticate as admin after creating a new user (since createUser logs us in as the new user)
        await signInWithEmailAndPassword(attAuth, "ambritstrainninginstitute@gmail.com", "REDACTED****");
      } catch (err) {
        console.error(`[ERROR] Failed to create auth for ${s.name}: ${err.message}`);
        continue;
      }
    } else {
      console.log(`[EXISTING AUTH] Found UID for ${s.name} -> ${uid}`);
    }

    // Write to Firestore
    try {
      await setDoc(doc(attDb, "users", uid), {
        uid: uid,
        name: s.name,
        email: s.email,
        phone: s.phone,
        role: s.role,
        employeeId: s.employeeId,
        isActive: true,
        canManageAttendance: s.role === 'admin' || s.role === 'counselor',
        updatedAt: Timestamp.now(),
      }, { merge: true });
      console.log(`  ✓ Synced Firestore doc for ${s.name}`);
      syncedCount++;
    } catch (err) {
      console.error(`  [ERROR] Failed to write Firestore doc for ${s.name}: ${err.message}`);
    }
  }

  console.log(`\n✅ Successfully synced ${syncedCount}/${staffToSync.length} staff members to Mobile App DB!`);
  process.exit(0);
}

run().catch(e => { console.error("Fatal:", e.message); process.exit(1); });
