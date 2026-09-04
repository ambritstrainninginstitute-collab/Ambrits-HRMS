const admin = require('firebase-admin');
const cred = require('C:\\Users\\SHAZ\\OneDrive\\Desktop\\attendance\\Attendance-App\\functions\\accounts.json');
cred.type = "service_account";

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(cred),
    databaseURL: "https://ambrits-attendance-default-rtdb.firebaseio.com"
  });
}
const db = admin.firestore();

async function run() {
  const snap1 = await db.collectionGroup("records").where("employeeId", "==", "emp_2").get();
  const snap2 = await db.collectionGroup("records").where("employeeId", "==", "juuJlynI0dZ7uB8b3687v2s7tKj2").get();
  
  const allDocs = [...snap1.docs, ...snap2.docs];
  console.log(`Found ${allDocs.length} total records for Habiba`);
  
  allDocs.forEach(d => {
    const data = d.data();
    console.log(`Path: ${d.ref.path} | date: ${data.date} | id: ${d.id} | checkIn: ${data.checkInTime}`);
  });
}

run().catch(console.error);
