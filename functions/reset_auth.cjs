const { initializeApp, cert } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const path = require("path");
const fs = require("fs");

const findServiceAccount = () => {
  const dirs = [
    'c:/Users/SHAZ/OneDrive/Desktop/attendance/Attendance-App',
    'c:/Users/SHAZ/OneDrive/Desktop/attendance'
  ];
  for (const dir of dirs) {
    if (fs.existsSync(dir)) {
      const files = fs.readdirSync(dir);
      const sa = files.find(f => f.includes("ambrits-attendance-firebase-adminsdk") || f.includes("attendance-firebase-adminsdk") || f.endsWith(".json"));
      if (sa) return path.join(dir, sa);
    }
  }
  return null;
};

const serviceAccountPath = findServiceAccount();
if (!serviceAccountPath) {
  console.error("Service account JSON not found");
  process.exit(1);
}
const serviceAccount = require(serviceAccountPath);

initializeApp({ credential: cert(serviceAccount) });

async function fixUserPasswords() {
  const users = [
    { email: 'habiba@ambrits.com', password: 'test@123', name: 'HABIBA' },
    { email: 'safa@ambrits.com', password: 'test@123', name: 'SAFA' },
    { email: 'syid@ambrits.com', password: 'test@123', name: 'SYID' },
    { email: 'sabita@ambrits.com', password: 'test@123', name: 'SABITA' },
    { email: 'mohammedshaz2001@gmail.com', password: 'test@123', name: 'AL HANNAN' },
  ];

  for (const u of users) {
    try {
      const existing = await getAuth().getUserByEmail(u.email);
      await getAuth().updateUser(existing.uid, { password: u.password });
      console.log(`Updated password for ${u.email}`);
    } catch (e) {
      if (e.code === 'auth/user-not-found') {
        const created = await getAuth().createUser({ email: u.email, password: u.password, displayName: u.name });
        console.log(`Created auth account for ${u.email} (UID: ${created.uid})`);
      } else {
        console.error(`Error for ${u.email}:`, e.message);
      }
    }
  }
}

fixUserPasswords().then(() => process.exit(0)).catch(console.error);
