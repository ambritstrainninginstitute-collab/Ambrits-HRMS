console.log('Testing firebase-functions/v1 load...');
const start1 = Date.now();
try {
  require('firebase-functions/v1');
  console.log(`firebase-functions/v1 loaded in ${Date.now() - start1}ms`);
} catch (e) {
  console.error('Failed to load firebase-functions/v1:', e.message);
}

console.log('Testing firebase-admin load...');
const start2 = Date.now();
try {
  require('firebase-admin');
  console.log(`firebase-admin loaded in ${Date.now() - start2}ms`);
} catch (e) {
  console.error('Failed to load firebase-admin:', e.message);
}

console.log('Testing admin.initializeApp()...');
const admin = require('firebase-admin');
const start3 = Date.now();
admin.initializeApp();
console.log(`admin.initializeApp() done in ${Date.now() - start3}ms`);
