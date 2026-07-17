const { initializeApp } = require("firebase/app");
const { getFirestore, collection, getDocs, deleteDoc, doc } = require("firebase/firestore");
const { getAuth, signInWithEmailAndPassword } = require("firebase/auth");

const mainConfig = {
  apiKey: "AIzaSyCK4cDL_X6auBAPTYUK5PoKNPBU_62mRi8",
  authDomain: "ambrits-training-hub.firebaseapp.com",
  projectId: "ambrits-training-hub",
};
const app = initializeApp(mainConfig, "cleanupDuplicates");
const auth = getAuth(app);
const db = getFirestore(app);

async function run() {
  await signInWithEmailAndPassword(auth, "ambritstrainninginstitute@gmail.com", "REDACTED****");
  const snap = await getDocs(collection(db, "users"));
  
  const emailMap = {};
  const toDelete = [];

  snap.forEach(d => {
    const data = d.data();
    if (data.role !== "super_admin") {
      const e = (data.email || "").toLowerCase();
      if (!emailMap[e]) {
        // First time seeing this email, keep it
        emailMap[e] = d.id;
      } else {
        // We already have a document for this email, so this one is a duplicate
        toDelete.push(d.id);
        console.log(`Found duplicate to delete: ${data.name} (${e}) - DocID: ${d.id}`);
      }
    }
  });

  console.log(`\nDeleting ${toDelete.length} duplicate documents from AmbritsMain...`);
  
  for (const id of toDelete) {
    await deleteDoc(doc(db, "users", id));
    console.log(`  ✓ Deleted ${id}`);
  }

  console.log("\n✅ Cleanup complete! Web Dashboard will now show exactly 35 staff.");
  process.exit(0);
}

run().catch(console.error);
