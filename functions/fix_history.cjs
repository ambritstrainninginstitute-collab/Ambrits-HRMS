const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const path = require("path");
const fs = require("fs");

initializeApp({ projectId: 'ambrits-attendance' });

const db = getFirestore();

async function fixHistory() {
  console.log("Fetching real users...");
  const usersSnap = await db.collection("users").get();
  const realUsers = {};
  usersSnap.forEach(snap => {
    const data = snap.data();
    if (data.email) realUsers[data.email.toLowerCase()] = data.uid;
  });

  const oldToNew = {};
  usersSnap.forEach(snap => {
    const data = snap.data();
    if (data.uid && data.uid.startsWith("emp_") && data.email) {
      const realUid = realUsers[data.email.toLowerCase()];
      if (realUid && realUid !== data.uid) {
        oldToNew[data.uid] = realUid;
      }
    }
  });

  oldToNew["emp_2"] = "juuJlyDdd2RFh18q8mfNBnCk8H63"; // Habiba
  
  console.log("UID Migration Map:", oldToNew);

  console.log("Fetching attendance records...");
  const attSnap = await db.collection("attendance").get();
  let count = 0;

  for (const record of attSnap.docs) {
    const data = record.data();
    if (data.uid && oldToNew[data.uid]) {
      const newUid = oldToNew[data.uid];
      const newId = record.id.replace(data.uid, newUid); 
      
      data.uid = newUid;
      
      await db.collection("attendance").doc(newId !== record.id ? newId : record.id + "_migrated").set(data);
      await db.collection("attendance").doc(record.id).delete();
      console.log(`Migrated attendance record for ${newUid}`);
      count++;
    }
  }
  console.log(`Successfully migrated ${count} attendance records.`);

  for (const oldUid of Object.keys(oldToNew)) {
    try {
      await db.collection("users").doc(oldUid).delete();
      console.log(`Deleted deprecated user doc: ${oldUid}`);
    } catch (e) {}
  }

  process.exit(0);
}

fixHistory().catch(e => {
  console.error("Error:", e);
  process.exit(1);
});
