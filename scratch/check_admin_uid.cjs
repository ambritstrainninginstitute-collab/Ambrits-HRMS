const { initializeApp } = require("firebase/app");
const { getFirestore, collection, getDocs, query, where, getDoc, doc } = require("firebase/firestore");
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

async function run() {
  const email = "ambritstrainninginstitute@gmail.com";
  const cred = await signInWithEmailAndPassword(attAuth, email, "REDACTED****");
  console.log(`Auth UID for ${email}: ${cred.user.uid}`);
  
  const userDoc = await getDoc(doc(attDb, "users", cred.user.uid));
  if (userDoc.exists()) {
    console.log(`Firestore document found for UID ${cred.user.uid}:`, userDoc.data());
  } else {
    console.log(`Firestore document NOT found for UID ${cred.user.uid}`);
  }
  process.exit(0);
}

run().catch(e => { console.error(e.message); process.exit(1); });
