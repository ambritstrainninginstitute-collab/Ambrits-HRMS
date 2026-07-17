const admin = require("firebase-admin");
const serviceAccount = require("../../ambrits-attendance-service-account.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://ambrits-attendance-default-rtdb.firebaseio.com"
});

const rtdb = admin.database();

async function run() {
  console.log("--- SCANNING RTDB CHATS ---");
  const snap = await rtdb.ref("chats").get();
  if (snap.exists()) {
    const chats = snap.val();
    Object.keys(chats).forEach(k => {
      console.log(`Chat Key: ${k}`);
      const messages = chats[k].messages || {};
      Object.keys(messages).forEach(mId => {
        const m = messages[mId];
        console.log(`  [${new Date(m.timestamp).toLocaleString()}] ${m.senderName} (${m.senderId}) [${m.senderRole}]: ${m.text}`);
      });
    });
  } else {
    console.log("No chats found.");
  }
  process.exit(0);
}

run().catch(e => { console.error(e); process.exit(1); });
