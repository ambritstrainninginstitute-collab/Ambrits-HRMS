const admin = require("firebase-admin");
const serviceAccount = require("./ambrits-attendance-service-account.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: "ambrits-attendance",
});

const db = admin.firestore();

async function run() {
  const snap = await db.collection("users").get();
  const roles = {};
  snap.forEach(d => {
    const r = d.data().role;
    roles[r] = (roles[r] || 0) + 1;
  });
  console.log("Roles breakdown in Attendance DB:");
  console.log(roles);
  
  const inQuery = await db.collection("users").where('role', 'in', ['employee', 'counselor', 'trainer', 'marketer']).get();
  console.log(`\n'in' query size: ${inQuery.size}`);
  
  process.exit(0);
}

run();
