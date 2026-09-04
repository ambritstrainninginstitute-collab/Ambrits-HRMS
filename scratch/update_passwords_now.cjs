const admin = require('firebase-admin');
const path = require('path');

const keyPath = path.resolve(__dirname, '../ambrits-attendance-firebase-adminsdk-19pzt-2e3ebc8abf.json');
console.log('Loading service account from:', keyPath);

const serviceAccount = require(keyPath);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const auth = admin.auth();
const newPassword = 'test@123';

async function updateAllPasswords() {
  console.log(`=== UPDATING PASSWORDS TO "${newPassword}" ===`);
  let pageToken;
  let count = 0;
  
  do {
    const listResult = await auth.listUsers(100, pageToken);
    for (const u of listResult.users) {
      try {
        await auth.updateUser(u.uid, { password: newPassword });
        console.log(`✅ [${++count}] Updated password for: ${u.email || u.uid} (${u.displayName || 'User'})`);
      } catch (err) {
        console.error(`❌ Failed for ${u.email}:`, err.message);
      }
    }
    pageToken = listResult.pageToken;
  } while (pageToken);

  console.log(`\n🎉 DONE! Updated ${count} real employee accounts to password "${newPassword}".`);
}

updateAllPasswords().then(() => process.exit(0)).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
