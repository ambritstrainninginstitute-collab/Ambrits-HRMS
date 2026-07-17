const { initializeApp } = require("firebase/app");
const { getFirestore, collection, getDocs } = require("firebase/firestore");
const { getAuth, signInWithEmailAndPassword } = require("firebase/auth");
const { getDatabase, ref, get, child } = require("firebase/database");

const attConfig = {
  apiKey: "AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY",
  authDomain: "ambrits-attendance.firebaseapp.com",
  projectId: "ambrits-attendance",
  storageBucket: "ambrits-attendance.firebasestorage.app",
  messagingSenderId: "847313092876",
  appId: "1:847313092876:web:3108606c923cce6adf8929",
  databaseURL: "https://ambrits-attendance-default-rtdb.firebaseio.com"
};
const attApp = initializeApp(attConfig, "att");
const attAuth = getAuth(attApp);
const attDb = getFirestore(attApp);
const attRtdb = getDatabase(attApp);

async function run() {
  const email = "ambritstrainninginstitute@gmail.com";
  await signInWithEmailAndPassword(attAuth, email, "REDACTED****");

  console.log("--- RTDB MESSAGES FOR SAMEER ---");
  const path = "chats/YTi0TMh7nEPPlefumo5nZwyQUuP2_hVQmxGvDlLSX6QkVJ9zvlcxdqez2/messages";
  const rtdbSnap = await get(ref(attRtdb, path));
  if (rtdbSnap.exists()) {
    console.log(JSON.stringify(rtdbSnap.val(), null, 2));
  } else {
    console.log("No messages at: " + path);
  }
  process.exit(0);
}

run().catch(e => { console.error(e.message); process.exit(1); });
