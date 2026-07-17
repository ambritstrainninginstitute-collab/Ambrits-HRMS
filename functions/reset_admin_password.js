const admin = require('firebase-admin');

// Use the local service account file utilized by Firebase CLI
process.env.GOOGLE_APPLICATION_CREDENTIALS = 'C:\\Users\\SHAZ\\AppData\\Local\\Temp\\service-account-key.json';

admin.initializeApp();

const auth = admin.auth();

async function resetPassword() {
  const email = 'Admin@gmail.com';
  console.log(`Searching for user: ${email}...`);
  try {
    const user = await auth.getUserByEmail(email);
    console.log(`Found user UID: ${user.uid}. Resetting password...`);
    
    // Update the password to "REDACTED*"
    await auth.updateUser(user.uid, {
      password: 'REDACTED*'
    });
    console.log('SUCCESS: Password reset to "REDACTED*" successfully!');
  } catch (error) {
    console.error('Error resetting password:', error);
  }
}

resetPassword();
