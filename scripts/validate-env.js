const fs = require('fs');
const path = require('path');

// Manually load .env file if it exists
const envPath = path.resolve(__dirname, '../.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split(/\r?\n/).forEach(line => {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      const key = match[1];
      let value = match[2] || '';
      if (value.length > 0 && value.charAt(0) === '"' && value.charAt(value.length - 1) === '"') {
        value = value.replace(/^"|"/g, '');
      } else if (value.length > 0 && value.charAt(0) === "'" && value.charAt(value.length - 1) === "'") {
        value = value.replace(/^'|'/g, '');
      }
      process.env[key] = value.trim();
    }
  });
}

console.log('🔍 Running pre-build environment validation...');

// 1. Check for Firebase API Key
const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
if (!apiKey) {
  console.warn(
    '⚠️  Warning: EXPO_PUBLIC_FIREBASE_API_KEY is not set. Admin user creation inside the app will fail at runtime.'
  );
} else {
  console.log('✅ EXPO_PUBLIC_FIREBASE_API_KEY is configured.');
}

// 2. If building a release/production build, verify Android signing keys
const isReleaseBuild =
  process.argv.includes('--release') || process.env.NODE_ENV === 'production';

if (isReleaseBuild) {
  console.log('📦 Validating release build signing configuration...');
  const requiredVars = [
    'KEYSTORE_FILE',
    'KEYSTORE_PASSWORD',
    'KEY_ALIAS',
    'KEY_PASSWORD',
  ];

  const missing = requiredVars.filter((v) => !process.env[v]);
  if (missing.length > 0) {
    console.error(
      `❌ Error: Missing required environment variables for signing release build:\n   ${missing.join(
        ', '
      )}`,
    );
    console.error('Please set these environment variables before building.');
    process.exit(1);
  }

  const keystorePath = process.env.KEYSTORE_FILE;
  if (!fs.existsSync(keystorePath)) {
    console.error(`❌ Error: Keystore file not found at path: ${keystorePath}`);
    process.exit(1);
  }

  console.log('✅ Keystore file and signing credentials verified.');
}

console.log('✅ Pre-build validation completed successfully.\n');
process.exit(0);
