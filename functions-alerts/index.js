'use strict';
// A separate, tiny functions codebase on purpose: deploying it can never touch the main functions (punch machine webhook,
// attendance alerts, chat), and it needs no secrets. Deploy: firebase deploy --only functions:alerts
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { setGlobalOptions } = require('firebase-functions/v2');
const { handleApplication } = require('./applicationAlert');

setGlobalOptions({ region: 'us-central1', maxInstances: 3 });

let _admin;
const admin = () => { if (!_admin) { _admin = require('firebase-admin'); _admin.initializeApp(); } return _admin; };

// Device tokens of every admin (same places the attendance app stores them: users/{uid}.fcmToken and users/{uid}/fcmTokens/*).
async function adminTokens() {
  try {
    const db = admin().firestore();
    const users = await db.collection('users').where('role', '==', 'admin').get();
    const out = new Set();
    for (const u of users.docs) {
      if (u.data().fcmToken) out.add(u.data().fcmToken);
      const sub = await db.collection('users').doc(u.id).collection('fcmTokens').get().catch(() => null);
      if (sub) sub.forEach((d) => { if (d.data().token) out.add(d.data().token); });
    }
    return [...out];
  } catch (e) {
    console.error('admin tokens failed:', e && e.message);
    return [];
  }
}

async function push(tokens, { title, body }, data = {}) {
  if (!tokens.length) return;
  const stringData = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)]));
  const messages = tokens.map((token) => ({
    token,
    notification: { title, body },
    android: { priority: 'high', notification: { channelId: data.channel || 'admin', sound: 'default' } },
    webpush: { notification: { title, body, icon: '/icon-192x192.png' }, fcmOptions: { link: '/hrms/recruitment' } },
    apns: { payload: { aps: { sound: 'default', badge: 1 } } },
    data: stringData,
  }));
  const r = await admin().messaging().sendEach(messages);
  console.log(`new-application push: ${r.successCount}/${messages.length} delivered`);
}

// A new careers-site application: HR bell entry + a phone push at most every 5 minutes (see applicationAlert.js).
exports.onApplicationSubmitted = onDocumentCreated('hrms_candidates/{id}', async (event) => {
  await handleApplication(
    {
      db: admin().firestore(),
      serverTimestamp: () => admin().firestore.FieldValue.serverTimestamp(),
      now: () => Date.now(),
      getTokens: adminTokens,
      send: push,
    },
    event.data && event.data.data(),
  );
});
