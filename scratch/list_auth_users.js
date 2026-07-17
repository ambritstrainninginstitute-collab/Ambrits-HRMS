const admin = require('firebase-admin');

// Initialize Firebase Admin SDK
admin.initializeApp({
  projectId: 'ambrits-attendance'
});

const auth = admin.auth();
const db = admin.firestore();

async function listAllUsers() {
  console.log('Fetching users from Firebase Authentication...');
  try {
    const listUsersResult = await auth.listUsers(100);
    console.log(`\nFound ${listUsersResult.users.length} accounts in Firebase Auth:\n`);
    
    for (const userRecord of listUsersResult.users) {
      const uid = userRecord.uid;
      const email = userRecord.email;
      
      // Fetch user profile from Firestore to check role
      let role = 'Unknown';
      let name = 'Unknown';
      try {
        const userDoc = await db.collection('users').doc(uid).get();
        if (userDoc.exists) {
          const data = userDoc.data();
          role = data.role || 'employee';
          name = data.name || 'No Name';
        } else {
          role = 'No Firestore Document';
        }
      } catch (err) {
        role = `Error fetching role: ${err.message}`;
      }
      
      console.log(`- Name: ${name}`);
      console.log(`  Email: ${email}`);
      console.log(`  Role: ${role}`);
      console.log(`  UID: ${uid}`);
      console.log(`  Disabled: ${userRecord.disabled}`);
      console.log('-----------------------------------');
    }
  } catch (error) {
    console.error('Error listing users:', error);
  }
}

listAllUsers();
