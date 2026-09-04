/**
 * Deploy firestore indexes via firebase-tools CLI using refresh token
 */
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const home = process.env.USERPROFILE || process.env.HOME;
const p1 = path.join(home, '.config', 'configstore', 'firebase-tools.json');
const config = JSON.parse(fs.readFileSync(p1, 'utf8'));
const token = config.tokens?.refresh_token;

console.log('Deploying firestore:indexes via firebase CLI token...');
try {
  const output = execSync(`npx firebase-tools deploy --only firestore:indexes --project ambrits-attendance --token "${token}"`, {
    cwd: 'c:\\Users\\SHAZ\\OneDrive\\Desktop\\attendance\\Attendance-App',
    encoding: 'utf8'
  });
  console.log(output);
  console.log('✅ FIRESTORE INDEXES DEPLOYED OK!');
} catch (e) {
  console.error('CLI deploy error:', e.stdout || e.message);
}
