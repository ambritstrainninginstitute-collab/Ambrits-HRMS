const admin = require('firebase-admin');
const { HttpsError } = require('firebase-functions/v2/https');

// Get the Firestore instance dynamically inside functions to avoid loading timeouts


/**
 * Throws a permission‑denied error if the caller is not an authenticated admin.
 *
 * @param {object} request – The callable request object.
 */
async function verifyAdmin(request) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Login required');
  }

  const uid = request.auth.uid;
  // verifyAdmin is usually the first thing a callable runs, before index.js's lazy getAdmin(); on a fresh
  // instance the DEFAULT app may not exist yet. Check the default app itself: in production admin.apps can be
  // non-empty while the default app is missing (seen 2026-10-14), so an apps.length check is not enough.
  try { admin.app(); } catch { admin.initializeApp(); }
  const db = admin.firestore();
  const userDoc = await db.collection('users').doc(uid).get();
  const user = userDoc.data();
  if (!user || (user.role || '').toLowerCase() !== 'admin') {
    throw new HttpsError('permission-denied', 'Admin privileges required');
  }
  return uid; // return uid for convenience if the caller needs it.
}

module.exports = { verifyAdmin };
