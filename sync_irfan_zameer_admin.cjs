/**
 * sync_irfan_zameer_admin.cjs
 * Uses Firebase Admin SDK to look up existing auth UIDs by email
 * and write their Firestore docs — no password needed.
 */
const admin = require("firebase-admin");
const serviceAccount = require("./ambrits-attendance-service-account.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: "ambrits-attendance",
});
const db = admin.firestore();
const auth = admin.auth();

const usersToSync = [
  { name: "Syed Irfan", email: "irfan@ambrits.com",  role: "employee", employeeId: "AMB-012" },
  { name: "Zameer",     email: "zameer@gmail.com",    role: "employee", employeeId: "AMB-013" },
];

async function run() {
  for (const u of usersToSync) {
    try {
      // Get UID by email from Firebase Auth
      const userRecord = await auth.getUserByEmail(u.email);
      const uid = userRecord.uid;
      console.log(`Found: ${u.name} → ${uid}`);

      // Reset password to Test@1234
      await auth.updateUser(uid, { password: "Test@1234" });
      console.log(`  ✓ Password reset to Test@1234`);

      // Write Firestore doc
      await db.collection("users").doc(uid).set({
        uid,
        name: u.name,
        email: u.email,
        phone: "",
        role: u.role,
        employeeId: u.employeeId,
        isActive: true,
        canManageAttendance: false,
        updatedAt: admin.firestore.Timestamp.now(),
      }, { merge: true });
      console.log(`  ✓ Firestore doc written\n`);
    } catch (err) {
      if (err.code === "auth/user-not-found") {
        // Create fresh
        const newUser = await auth.createUser({ email: u.email, password: "Test@1234", displayName: u.name });
        console.log(`  [CREATED] ${u.name} → ${newUser.uid}`);
        await db.collection("users").doc(newUser.uid).set({
          uid: newUser.uid,
          name: u.name,
          email: u.email,
          phone: "",
          role: u.role,
          employeeId: u.employeeId,
          isActive: true,
          canManageAttendance: false,
          updatedAt: admin.firestore.Timestamp.now(),
        });
        console.log(`  ✓ Firestore doc written\n`);
      } else {
        console.error(`  [FAIL] ${u.name}: ${err.message}\n`);
      }
    }
  }
  console.log("✅ Done!");
  process.exit(0);
}

run().catch(e => { console.error("Fatal:", e.message); process.exit(1); });
