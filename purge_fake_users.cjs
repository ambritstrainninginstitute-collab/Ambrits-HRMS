/**
 * purge_fake_users.cjs
 * Deletes all known fake/seed/orphan docs from attendance Firestore.
 */
const { initializeApp } = require("firebase/app");
const { getFirestore, doc, deleteDoc } = require("firebase/firestore");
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

// Exact DocIDs to purge (fake seed UIDs + duplicates + junk accounts)
const TO_DELETE = [
  // Old seed/fake UIDs
  "aim_uid",
  "alhannan_uid",
  "amit_uid",
  "habiba_uid",
  "neha_uid",
  "priya_uid",
  "rajesh_uid",
  "rashad_uid",
  "sneha_uid",
  "vikram_uid",
  // Duplicate real-email docs (duplicates of already-synced real UIDs)
  "juuJlyDdd2RFh18q8mfNBnCk8H63",  // Habiba duplicate
  // Accounts that cannot authenticate + have no real meaning
  "0sMWKoeyLyQhpqlCUKDXPaOpfyr2",  // Ach (abc@gmail.com) - can't auth
  "YTi0TMh7nEPPlefumo5nXwyQUuP2",  // sameer@gmail.com - can't auth (wrong ID?)
  "awS4MNAMi0hngBey09Y854X7IC03",  // Syed Irfan (irfan@ambrits.com) - can't auth
  "t7TEFEKJ0gaj2kDQytZu7cp34oJ3",  // Zameer (zameer@gmail.com) - can't auth
  // Fake admin local accounts (not real Firebase Auth users)
  "23myrXt87YhhzQWqmOW49zBF22X2",  // Imran Shah (ambrits.local)
  "EBsToSHL8Hc7fHRnXjUOWw6Tk333",  // Ahmed Khan (ambrits.local)
  "HwHU4ZhjcIXu5atcAIiTDr0Fs8p1",  // Ayesha Malik (ambrits.local)
  "NxnCmt5P6jekeNyzfGNHqAaLTvF3",  // Hassan Raza (ambrits.local)
  "z7po6fzhjnOaLXSeHoIFkE1dtP22",  // Sara Ali (ambrits.local)
  "Dk613K6g8Yhf24vCy96HaeWyRVu1",  // Test1 (trst1@gmail.com)
  "LLrywMIsIPPSZ2eUCCYcvwvRxw52",  // Tester (testing@gmail.com)
];

async function run() {
  console.log("Signing in...");
  await signInWithEmailAndPassword(attAuth, "ambritstrainninginstitute@gmail.com", "REDACTED****");
  console.log("Signed in. Deleting fake/orphan docs...\n");

  let deleted = 0;
  for (const docId of TO_DELETE) {
    try {
      await deleteDoc(doc(attDb, "users", docId));
      console.log(`  ✓ Deleted: ${docId}`);
      deleted++;
    } catch (err) {
      console.log(`  ⚠ Could not delete ${docId}: ${err.message}`);
    }
  }

  console.log(`\n✓ Done: ${deleted}/${TO_DELETE.length} docs deleted.`);
  console.log("  Remaining docs should now reflect ONLY real staff.");
  process.exit(0);
}

run().catch(e => { console.error("Fatal:", e.message); process.exit(1); });
