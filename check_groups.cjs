const admin = require("firebase-admin");
const serviceAccount = require("./ambrits-attendance-service-account.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: "ambrits-attendance",
});

const db = admin.firestore();

(async () => {
  const snap = await db.collection('conversations').get();
  console.log(`Total conversations: ${snap.size}`);
  snap.docs.forEach(doc => {
    const d = doc.data();
    console.log(`  [${d.type || 'direct'}] id=${doc.id} name=${d.name || '-'} lastMsg="${(d.lastMessage || '').slice(0,40)}" roles=${JSON.stringify(d.allowedRoles || [])}`);
  });
  process.exit(0);
})();
