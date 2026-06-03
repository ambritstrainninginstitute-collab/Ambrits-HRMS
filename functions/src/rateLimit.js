const admin = require('firebase-admin');
const { HttpsError } = require('firebase-functions/v2/https');

const MAX_CALLS = 100; // max calls per window
const WINDOW_MS = 60 * 60 * 1000; // 1 hour

// Get the Firestore instance dynamically inside functions to avoid loading timeouts

/**
 * Simple per‑user rate limiter for token enumeration.
 * Stores a timestamped counter in Firestore under `rateLimits/{uid}`.
 * Allows up to `MAX_CALLS` within `WINDOW_MS`.
 */
async function enforceRateLimit(uid) {
  if (!uid) {
    return;
  } // safety – should never happen
  const db = admin.firestore();
  const limitRef = db.collection('rateLimits').doc(uid);
  const snap = await limitRef.get();
  const now = Date.now();
  let data = { calls: 0, firstSeen: now };
  if (snap.exists) {
    data = snap.data();
    // Reset window if older than WINDOW_MS
    if (now - data.firstSeen > WINDOW_MS) {
      data = { calls: 0, firstSeen: now };
    }
  }
  if (data.calls >= MAX_CALLS) {
    throw new HttpsError(
      'resource-exhausted',
      'Rate limit exceeded for token enumeration'
    );
  }
  data.calls += 1;
  await limitRef.set(
    { calls: data.calls, firstSeen: data.firstSeen },
    { merge: true },
  );
}

module.exports = { enforceRateLimit };
