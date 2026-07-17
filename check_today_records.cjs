/**
 * check_today_records.cjs
 * Shows today's attendance records + employee count breakdown.
 */
const { initializeApp } = require("firebase/app");
const { getFirestore, collection, getDocs, where, query } = require("firebase/firestore");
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

const today = new Date().toISOString().split("T")[0]; // e.g. 2026-06-15

async function run() {
  await signInWithEmailAndPassword(attAuth, "ambritstrainninginstitute@gmail.com", "REDACTED****");

  // 1. Today's attendance records
  console.log(`\n=== TODAY'S ATTENDANCE RECORDS (${today}) ===`);
  const recSnap = await getDocs(collection(attDb, "attendance", today, "records"));
  console.log(`Total records for today: ${recSnap.size}`);
  const recRows = [];
  recSnap.forEach(d => {
    const data = d.data();
    recRows.push({ DocID: d.id.slice(0, 30), EmpID: data.employeeId, Name: data.employeeName, Status: data.status, WorkStatus: data.workStatus });
  });
  console.table(recRows);

  // 2. All attendance date keys
  console.log("\n=== ALL ATTENDANCE DATE KEYS ===");
  const attSnap = await getDocs(collection(attDb, "attendance"));
  attSnap.forEach(d => console.log(`  ${d.id}`));

  // 3. Employee role breakdown in users collection
  console.log("\n=== USERS ROLE BREAKDOWN ===");
  const usersSnap = await getDocs(collection(attDb, "users"));
  const roleCounts = {};
  usersSnap.forEach(d => {
    const role = d.data().role || "NO_ROLE";
    roleCounts[role] = (roleCounts[role] || 0) + 1;
  });
  console.table(roleCounts);

  // 4. What does 'role != admin' return?
  console.log("\n=== role != 'admin' query result ===");
  const nonAdminSnap = await getDocs(query(collection(attDb, "users"), where("role", "!=", "admin")));
  console.log(`Count: ${nonAdminSnap.size}`);
  nonAdminSnap.forEach(d => {
    const data = d.data();
    console.log(`  [${data.role}] ${data.name}`);
  });

  process.exit(0);
}
run().catch(e => { console.error(e.message); process.exit(1); });
