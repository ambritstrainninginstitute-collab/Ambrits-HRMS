// Empty index.js for debugging
exports.helloWorld = require('firebase-functions/v1').https.onRequest((req, res) => {
  res.send("Hello from Firebase!");
});
