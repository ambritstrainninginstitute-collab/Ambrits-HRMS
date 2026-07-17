/**
 * wipe_today_records.cjs
 * Shows ALL of today's attendance records then deletes the ones
 * that belong to fake/seed UIDs (anything not in the real user list).
 */
const { initializeApp } = require("firebase/app");
const { getFirestore, collection, getDocs, deleteDoc, doc } = require("firebase/firestore");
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

// Today's date key
const today = new Date().toISOString().split("T")[0];

// Real UIDs from our sync (only these are valid)
const REAL_UIDS = new Set([
  "01IBNtnZnUU7FSxGAQ5V7G7EgEu2", // Kavya Reddy
  "1zyzYRimoHXkKa3GGujcOy8VYiz2", // Vikram Singh
  "2RHKSNQFP6Pc8LDxyOimIZbzHZJ2", // ambrits
  "4wtMfFxvPFNHn0hTUAfEFb1z5tk1", // Rashad Ahmed
  "53zg3Iw3YNXL8UmTJYPlP9gTwRn1", // Rohan Das
  "6FZbmkUoAAUcD7itTUBWzxCkRxR2", // Rahul Sharma
  "7J6yqxiEwGMohLHj09mMv63s3ar2", // Mohammed Zain
  "9vesKI4fzzVdDLKVNnQpg28DkUf2", // Priya Nair
  "BDHWmaB6bKhtQJLRyMid4DJiwgn2", // AL Hannan
  "BKU0FutmuMbf5gzioMOGGRDcui02", // Neha Gupta
  "OQSdeAjHZ9ceUc2AmCPiorBLt3t1", // Sneha Reddy
  "OeLNC2DeydWDDg7bsSeifEfRYMA2", // Vikram Joshi
  "WqZYuqi7lzNArKEEk4diyMGUkoX2", // Priya Sharma
  "X7jqshWP6PYcPvpFhbE7Rgyb7Xp2", // Divya Menon
  "f59gBJ4u1HRuv7ycR1Ue1npG99o1", // Sneha Pillai
  "juuJlyDdd2RFh18q8mfNBnCk8H63", // Habiba
  "msET4pUGBiO4k7jAeVAh9li1ZaV2", // Anjali Singh
  "my1P8REvOhOmn1ql0XhcxNjgCdy1", // Arjun Mehta
  "tgyxWJUYy0PC7hHv1wQXltFR3j13", // Amit Patel
  "zgGzIA8dc8NlAmUlU1Y3F455yvL2", // Rajesh Kumar
  // Admin UIDs (keep their records too if any)
  "hVQmxGvDlLSX6QkVJ9zvlcxdqez2", // Super Admin
  "39Sv4omYAsQM8yRs9UHCIONYp9C3", // System Seeder
  "qTWcJEmFfvYJqkYeTbBKKdZMeiB2", // Mohammed Shahnawaz
]);

async function run() {
  await signInWithEmailAndPassword(attAuth, "ambritstrainninginstitute@gmail.com", "REDACTED****");
  console.log(`Signed in. Checking today's records: ${today}\n`);

  const recSnap = await getDocs(collection(attDb, "attendance", today, "records"));
  console.log(`Total records for ${today}: ${recSnap.size}\n`);

  const toDelete = [];
  const toKeep   = [];

  recSnap.forEach(d => {
    const data = d.data();
    const empId = data.employeeId;
    if (REAL_UIDS.has(empId)) {
      toKeep.push({ docId: d.id, empId, name: data.employeeName, status: data.status });
    } else {
      toDelete.push({ docId: d.id, empId, name: data.employeeName, status: data.status });
    }
  });

  console.log(`Records with REAL UIDs (keep): ${toKeep.length}`);
  if (toKeep.length) console.table(toKeep);

  console.log(`\nRecords with FAKE/SEED UIDs (delete): ${toDelete.length}`);
  if (toDelete.length) console.table(toDelete);

  if (toDelete.length === 0) {
    console.log("\n✓ No fake records found. All good!");
    process.exit(0);
  }

  console.log("\nDeleting fake records...");
  let deleted = 0;
  for (const r of toDelete) {
    await deleteDoc(doc(attDb, "attendance", today, "records", r.docId));
    console.log(`  ✓ Deleted: ${r.name} (${r.empId})`);
    deleted++;
  }

  console.log(`\n✓ Done! Deleted ${deleted} fake records.`);
  console.log(`  Today's real records remaining: ${toKeep.length}`);
  process.exit(0);
}

run().catch(e => { console.error("Fatal:", e.message); process.exit(1); });
