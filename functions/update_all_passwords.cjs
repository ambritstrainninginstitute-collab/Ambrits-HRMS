const admin = require('firebase-admin');
const fs = require('fs');

// Initialize firebase admin with default or service account
try {
  admin.initializeApp({
    projectId: 'ambrits-attendance'
  });
} catch (e) {
  // Already initialized
}

const accountsData = JSON.parse(fs.readFileSync('../accounts.json', 'utf8'));

async function bulkUpdatePasswords() {
  const newPassword = 'test@123';
  console.log(`=== BULK UPDATING ALL EMPLOYEE PASSWORDS TO "${newPassword}" ===`);
  
  let count = 0;
  for (const u of accountsData.users) {
    if (!u.email) continue;
    try {
      await admin.auth().updateUser(u.localId, { password: newPassword });
      console.log(`✅ [${++count}] ${u.email} -> password set to "${newPassword}"`);
    } catch (err) {
      console.log(`⚠️ ${u.email}: ${err.message}`);
    }
  }
  console.log(`\n🎉 DONE! ${count} employee accounts updated.`);
}

bulkUpdatePasswords().catch(console.error);
