/**
 * One-off, before deploying database.rules.json: group chats now need the users/{uid} entry that onUserCreatedSyncToRTDB and
 * onUserSyncToRTDB keep. Staff not written since those triggers existed have none. Dry run by default, counts who is missing;
 * --write adds them with the triggers' own fields. Never overwrites an entry.
 */
const admin = require('../functions/node_modules/firebase-admin');
admin.initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'ambrits-attendance', databaseURL: process.env.DATABASE_URL });
(async () => {
  const users = await admin.firestore().collection('users').get();
  const entries = (await admin.database().ref('users').once('value')).val() || {};
  const missing = users.docs.filter((d) => !entries[d.id]);
  console.log(`${users.size} users, ${missing.length} without an RTDB entry`);
  if (process.argv.includes('--write')) {
    for (const d of missing) {
      const { role, name, photoURL } = d.data();
      await admin.database().ref(`users/${d.id}`).set({ role: role || 'employee', name: name || '', photoURL: photoURL || '' });
    }
    console.log(`wrote ${missing.length}`);
  }
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });