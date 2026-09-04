const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

let serviceAccount = null;
const rootFiles = fs.readdirSync('..');
const jsonFile = rootFiles.find(f => f.endsWith('.json') && f.includes('firebase-adminsdk'));

if (jsonFile) {
  serviceAccount = require(path.join('..', jsonFile));
} else {
  // Fallback to accounts.json
  serviceAccount = require('../accounts.json');
}

if (!admin.apps.length) {
  if (serviceAccount) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
  } else {
    admin.initializeApp();
  }
}
const db = admin.firestore();

async function purgeOldAlerts() {
  console.log('Starting adminAlerts cleanup...');
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 7); // 7 days ago

  let totalDeleted = 0;
  let hasMore = true;

  while (hasMore) {
    const snap = await db.collection('adminAlerts').limit(400).get();
    if (snap.empty) {
      hasMore = false;
      break;
    }

    const batch = db.batch();
    let batchCount = 0;

    for (const d of snap.docs) {
      const data = d.data();
      const created = data.createdAt?.toDate ? data.createdAt.toDate() : (data.createdAt ? new Date(data.createdAt) : null);
      
      if (!created || created < cutoff || data.read === true || data.type === 'clock_drift') {
        batch.delete(d.ref);
        batchCount++;
      }
    }

    if (batchCount > 0) {
      await batch.commit();
      totalDeleted += batchCount;
      console.log(`Deleted batch of ${batchCount} old/read alerts. Total deleted: ${totalDeleted}`);
    } else {
      hasMore = false;
    }
  }

  const remaining = await db.collection('adminAlerts').get();
  console.log(`✅ Cleaned up old alerts! Remaining adminAlerts count: ${remaining.size}`);
}

purgeOldAlerts().catch(console.error);
