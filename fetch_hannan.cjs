const { initializeApp: initMain } = require("firebase/app");
const { getFirestore: getDbMain, collection: colMain, getDocs: docsMain, query: qMain, where: wMain } = require("firebase/firestore");
const { initializeApp: initAtt } = require("firebase/app");
const { getFirestore: getDbAtt, collection: colAtt, getDocs: docsAtt, query: qAtt, where: wAtt } = require("firebase/firestore");
const { getAuth, signInWithEmailAndPassword } = require("firebase/auth");

const mainConfig = {
  apiKey: "AIzaSyCK4cDL_X6auBAPTYUK5PoKNPBU_62mRi8",
  authDomain: "ambrits-training-hub.firebaseapp.com",
  projectId: "ambrits-training-hub",
};

const attConfig = {
  apiKey: "AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY",
  authDomain: "ambrits-attendance.firebaseapp.com",
  projectId: "ambrits-attendance",
  storageBucket: "ambrits-attendance.firebasestorage.app",
};

const appMain = initMain(mainConfig, "main");
const dbMain = getDbMain(appMain);

const appAtt = initAtt(attConfig, "att");
const authAtt = getAuth(appAtt);
const dbAtt = getDbAtt(appAtt);

const authMain = getAuth(appMain);

async function run() {
  await signInWithEmailAndPassword(authAtt, "ambritstrainninginstitute@gmail.com", "REDACTED****");
  await signInWithEmailAndPassword(authMain, "ambritstrainninginstitute@gmail.com", "REDACTED****");
  
  // Get from Main
  const snapMain = await docsMain(qMain(colMain(dbMain, "users"), wMain("email", "==", "alhannan@ambrits.com")));
  console.log("=== AMBRITS MAIN (Web Dashboard) ===");
  snapMain.forEach(d => console.log(d.id, "=>", JSON.stringify(d.data(), null, 2)));

  // Get from Att
  const snapAtt = await docsAtt(qAtt(colAtt(dbAtt, "users"), wAtt("email", "==", "alhannan@ambrits.com")));
  console.log("\n=== AMBRITS ATTENDANCE (Mobile App) ===");
  snapAtt.forEach(d => console.log(d.id, "=>", JSON.stringify(d.data(), null, 2)));

  process.exit(0);
}

run();
