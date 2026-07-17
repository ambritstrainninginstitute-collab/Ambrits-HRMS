/**
 * delete_orphan_users.cjs
 *
 * Deletes orphan user docs from the attendance Firestore.
 * Orphans = docs whose UID doesn't match any real staff from AmbritsMain.
 * Admin docs (role === 'admin') are always kept.
 *
 * Run AFTER sync_staff_to_attendance.cjs
 *   node delete_orphan_users.cjs
 */

const { initializeApp } = require("firebase/app");
const {
  getFirestore,
  doc,
  deleteDoc,
  collection,
  getDocs,
  Timestamp,
} = require("firebase/firestore");
const {
  getAuth,
  signInWithEmailAndPassword,
} = require("firebase/auth");

const hubConfig = {
  apiKey: "AIzaSyCK4cDL_X6auBAPTYUK5PoKNPBU_62mRi8",
  authDomain: "ambrits-training-hub.firebaseapp.com",
  projectId: "ambrits-training-hub",
  storageBucket: "ambrits-training-hub.firebasestorage.app",
  messagingSenderId: "347128324982",
  appId: "1:347128324982:web:e67b128cbe65860edc5057",
};

const attConfig = {
  apiKey: "AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY",
  authDomain: "ambrits-attendance.firebaseapp.com",
  projectId: "ambrits-attendance",
  storageBucket: "ambrits-attendance.firebasestorage.app",
  messagingSenderId: "847313092876",
  appId: "1:847313092876:web:3108606c923cce6adf8929",
};

const hubApp = initializeApp(hubConfig, "hub");
const attApp = initializeApp(attConfig, "att");
const hubAuth = getAuth(hubApp);
const attAuth = getAuth(attApp);
const hubDb = getFirestore(hubApp);
const attDb = getFirestore(attApp);

// Emails that are always valid/keepable in the attendance DB
const KEEP_EMAILS = new Set([
  "ambritstrainninginstitute@gmail.com",
  "seed_admin@ambrits.test",
  "mohammedshaz2001@gmail.com",
]);

// Emails to always skip from hub (invalid / system)
const SKIP_EMAILS = new Set([
  "ambritstrainninginstitute@gmail.con",
  "seed_admin@ambrits.test",
  "imran.shah@ambrits.local",
  "ahmed.khan@ambrits.local",
  "ayesha.malik@ambrits.local",
  "hassan.raza@ambrits.local",
  "sara.ali@ambrits.local",
]);

function isValidEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function run() {
  console.log("[1] Signing in...");
  await signInWithEmailAndPassword(hubAuth, "ambritstrainninginstitute@gmail.com", "REDACTED****");
  try {
    await signInWithEmailAndPassword(attAuth, "ambritstrainninginstitute@gmail.com", "REDACTED****");
  } catch {
    await signInWithEmailAndPassword(attAuth, "seed_admin@ambrits.test", "Test@1234");
  }
  console.log("    Signed in.");

  // Build set of valid attendance UIDs by reading hub staff emails
  // and matching against attendance user docs by email field
  console.log("\n[2] Reading hub staff emails...");
  const hubSnap = await getDocs(collection(hubDb, "users"));
  const hubUsers = hubSnap.docs.map(d => ({ hubUid: d.id, ...d.data() }));

  const validEmails = new Set();
  for (const u of hubUsers) {
    const email = (u.email || "").toLowerCase().trim();
    if (!email || SKIP_EMAILS.has(email) || !isValidEmail(email)) continue;
    if (u.role === "super_admin") continue;
    validEmails.add(email);
  }
  // Also add keep-list emails
  KEEP_EMAILS.forEach(e => validEmails.add(e));

  console.log(`    Valid emails from hub: ${validEmails.size}`);

  console.log("\n[3] Reading attendance user docs...");
  const attSnap = await getDocs(collection(attDb, "users"));

  const toDelete = [];
  const toKeep   = [];

  attSnap.forEach(d => {
    const data = d.data();
    const email = (data.email || "").toLowerCase().trim();

    // Always keep admin role docs
    if (data.role === "admin") {
      toKeep.push({ id: d.id, name: data.name, email, reason: "admin role" });
      return;
    }

    // Keep if email is in valid list
    if (validEmails.has(email)) {
      toKeep.push({ id: d.id, name: data.name, email, reason: "valid email" });
      return;
    }

    // Otherwise it's an orphan
    toDelete.push({ id: d.id, name: data.name, email, role: data.role });
  });

  console.log(`\n    To KEEP:   ${toKeep.length} docs`);
  console.log(`    To DELETE: ${toDelete.length} orphan docs`);

  if (toDelete.length === 0) {
    console.log("\n✓ No orphans found! Database is already clean.");
    process.exit(0);
  }

  console.log("\nOrphans to be deleted:");
  console.table(toDelete.map(o => ({ DocID: o.id.slice(0, 20), Name: o.name, Email: o.email, Role: o.role })));

  console.log("\n[4] Deleting orphan docs...");
  let deleted = 0;
  for (const orphan of toDelete) {
    try {
      await deleteDoc(doc(attDb, "users", orphan.id));
      console.log(`  ✓ Deleted: ${orphan.name} (${orphan.email}) [${orphan.id}]`);
      deleted++;
    } catch (err) {
      console.error(`  ✗ Failed to delete ${orphan.id}: ${err.message}`);
    }
  }

  console.log(`\n═══════════════════════════════════════════════`);
  console.log(`  DONE: Deleted ${deleted}/${toDelete.length} orphan docs`);
  console.log(`  The attendance user count should now be correct!`);
  console.log(`═══════════════════════════════════════════════\n`);

  process.exit(0);
}

run().catch(e => {
  console.error("Fatal:", e.message);
  process.exit(1);
});
