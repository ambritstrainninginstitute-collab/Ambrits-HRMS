/**
 * sync_staff_to_attendance.cjs
 * Syncs real staff from AmbritsMain to the attendance Firebase.
 * - Deduplicates by email
 * - Skips .local / invalid / test-only accounts
 * - Never crashes on bad credentials
 */

const { initializeApp } = require("firebase/app");
const { getFirestore, doc, setDoc, collection, getDocs, Timestamp } = require("firebase/firestore");
const { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } = require("firebase/auth");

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

// Emails to always skip (system/seed accounts, malformed, or purely local)
const SKIP_EMAILS = new Set([
  "ambritstrainninginstitute@gmail.con", // typo email
  "seed_admin@ambrits.test",             // system seeder
  "imran.shah@ambrits.local",
  "ahmed.khan@ambrits.local",
  "ayesha.malik@ambrits.local",
  "hassan.raza@ambrits.local",
  "sara.ali@ambrits.local",
]);

// These roles count as admin — skip from staff sync, keep in attendance as-is
const ADMIN_ROLES = new Set(["super_admin"]);

function isValidEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function mapRole(hubRole) {
  if (hubRole === "trainer")   return "trainer";
  if (hubRole === "counselor") return "counselor";
  if (hubRole === "admin")     return "counselor"; // admin-role employees → counselor in attendance
  return "employee";
}

async function getOrCreateAttUid(email, password) {
  // Try create first
  try {
    const cred = await createUserWithEmailAndPassword(attAuth, email, password);
    console.log(`  [NEW]     ${email} → ${cred.user.uid}`);
    return cred.user.uid;
  } catch (err) {
    if (err.code === "auth/email-already-in-use") {
      // Already exists — sign in with provided password
      try {
        const cred = await signInWithEmailAndPassword(attAuth, email, password);
        console.log(`  [FOUND]   ${email} → ${cred.user.uid}`);
        return cred.user.uid;
      } catch {
        // Wrong password stored — try universal fallback
        try {
          const cred = await signInWithEmailAndPassword(attAuth, email, "Test@1234");
          console.log(`  [FALLBK]  ${email} → ${cred.user.uid}`);
          return cred.user.uid;
        } catch (e3) {
          console.log(`  [SKIP]    ${email} — cannot authenticate: ${e3.code}`);
          return null;
        }
      }
    }
    console.log(`  [SKIP]    ${email} — create failed: ${err.code}`);
    return null;
  }
}

async function run() {
  // ── Step 1: Sign in ────────────────────────────────────────────────────
  console.log("\n[1] Signing in to both Firebase projects...");
  await signInWithEmailAndPassword(hubAuth, "ambritstrainninginstitute@gmail.com", "REDACTED****");
  try {
    await signInWithEmailAndPassword(attAuth, "ambritstrainninginstitute@gmail.com", "REDACTED****");
  } catch {
    await signInWithEmailAndPassword(attAuth, "seed_admin@ambrits.test", "Test@1234");
  }
  console.log("    Signed in to both projects.");

  // ── Step 2: Read all hub users ─────────────────────────────────────────
  console.log("\n[2] Reading staff from AmbritsMain...");
  const snap = await getDocs(collection(hubDb, "users"));
  const allHub = snap.docs.map(d => ({ hubUid: d.id, ...d.data() }));
  console.log(`    Total users found: ${allHub.length}`);

  // Deduplicate: keep the LAST occurrence per email (newest doc wins)
  const byEmail = new Map();
  for (const u of allHub) {
    const email = (u.email || "").toLowerCase().trim();
    if (!email) continue;
    byEmail.set(email, u); // later entry overwrites
  }

  // Filter to real, syncable staff
  const toSync = [];
  const skipped = [];

  for (const [email, u] of byEmail) {
    if (ADMIN_ROLES.has(u.role)) { skipped.push({ email, reason: "super_admin" }); continue; }
    if (SKIP_EMAILS.has(email))  { skipped.push({ email, reason: "skip-list" });   continue; }
    if (!isValidEmail(email))    { skipped.push({ email, reason: "invalid email" }); continue; }
    toSync.push({ ...u, email });
  }

  console.log(`    Unique emails: ${byEmail.size}`);
  console.log(`    To sync: ${toSync.length}  |  Skipped: ${skipped.length}`);
  if (skipped.length) {
    console.log("    Skipped:");
    skipped.forEach(s => console.log(`      ✗ ${s.email} (${s.reason})`));
  }

  // ── Step 3: Sync each to attendance ───────────────────────────────────
  console.log("\n[3] Syncing to attendance Firebase...\n");
  const syncedUids = new Set();
  const results   = [];
  const failed    = [];

  for (const staff of toSync) {
    const password = staff.email.endsWith("@ambrits.test")
      ? "Test@1234"
      : (staff.password && staff.password.length >= 6 ? staff.password : "Test@1234");

    process.stdout.write(`  ${staff.name} (${staff.email}) [${staff.role}]\n`);
    const attUid = await getOrCreateAttUid(staff.email, password);

    if (!attUid) { failed.push(staff.email); continue; }

    syncedUids.add(attUid);

    await setDoc(doc(attDb, "users", attUid), {
      uid:                  attUid,
      name:                 staff.name,
      email:                staff.email,
      phone:                staff.phone || "",
      role:                 mapRole(staff.role),
      employeeId:           staff.employeeId || "",
      isActive:             staff.isActive !== false,
      canManageAttendance:  staff.permissions?.canManageAttendance === true,
      updatedAt:            Timestamp.now(),
    }, { merge: true });

    results.push({ Name: staff.name, Email: staff.email, Role: staff.role, AttUID: attUid });
  }

  // ── Step 4: Report orphan docs ─────────────────────────────────────────
  console.log("\n[4] Checking for orphan docs in attendance Firestore...");
  const attSnap = await getDocs(collection(attDb, "users"));
  const orphans = [];

  attSnap.forEach(d => {
    const data = d.data();
    if (data.role === "admin") return;          // skip admin docs
    if (!syncedUids.has(d.id)) {
      orphans.push({ DocID: d.id, Name: data.name, Email: data.email, Role: data.role });
    }
  });

  // ── Summary ────────────────────────────────────────────────────────────
  console.log("\n═══════════════════════════════════════════════════════");
  console.log("  SYNC COMPLETE");
  console.log("═══════════════════════════════════════════════════════");
  console.log(`  ✓ Synced:  ${results.length} staff`);
  console.log(`  ✗ Failed:  ${failed.length}`);
  if (failed.length) console.log("    Failed emails:", failed.join(", "));

  console.log("\n  Synced staff:");
  console.table(results);

  if (orphans.length) {
    console.log(`\n  ⚠ ORPHAN DOCS (${orphans.length}) — these inflate your counts and should be deleted:`);
    console.table(orphans);
    console.log("\n  → Go to: Firebase Console > ambrits-attendance > Firestore > users");
    console.log("    Delete each document with the DocID shown above.\n");
  } else {
    console.log("\n  ✓ No orphan docs — attendance DB is clean!\n");
  }

  process.exit(0);
}

run().catch(e => {
  console.error("Fatal:", e.message);
  process.exit(1);
});
