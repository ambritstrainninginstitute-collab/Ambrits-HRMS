const { initializeApp } = require("firebase/app");
const { getFirestore, collection, getDocs } = require("firebase/firestore");

const mainConfig = {
  apiKey: "AIzaSyCK4cDL_X6auBAPTYUK5PoKNPBU_62mRi8",
  authDomain: "ambrits-training-hub.firebaseapp.com",
  projectId: "ambrits-training-hub",
};
const { getAuth, signInWithEmailAndPassword } = require("firebase/auth");
const app = initializeApp(mainConfig, "checkDuplicates");
const auth = getAuth(app);
const db = getFirestore(app);

async function run() {
  await signInWithEmailAndPassword(auth, "ambritstrainninginstitute@gmail.com", "REDACTED****");
  const snap = await getDocs(collection(db, "users"));
  const emails = {};
  let totalStaff = 0;
  snap.forEach(d => {
    const data = d.data();
    if (data.role !== "super_admin") {
      totalStaff++;
      const e = (data.email || "").toLowerCase();
      if (!emails[e]) emails[e] = [];
      emails[e].push(data.name);
    }
  });
  console.log("Total staff in AmbritsMain:", totalStaff);
  let uniqueCount = 0;
  for (const [e, names] of Object.entries(emails)) {
    uniqueCount++;
    if (names.length > 1) {
      console.log(`Duplicate email: ${e} ->`, names);
    }
  }
  console.log("Unique emails:", uniqueCount);
  process.exit(0);
}

run();
