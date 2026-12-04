'use strict';
// A login's name or email changed (Employee Management saves the name onto users/<uid>; Login & password changes the email):
// the copies kept on that person's leave requests and attendance rows follow, so every list shows the current details.
// Paid payslips are left as issued: they are the record of what was paid and feed the AIMS salary booking.

const NAME_KEYS = ['employeeName', 'name', 'userName'];
const EMAIL_KEYS = ['employeeEmail', 'userEmail', 'email'];
const clean = (v) => String(v || '').trim();

// What changed on the login, or null when nothing the copies hold did.
function profileChange(before, after) {
  if (!before || !after) return null;
  const name = clean(after.name) !== clean(before.name) && clean(after.name) ? clean(after.name) : '';
  const email = clean(after.email).toLowerCase() !== clean(before.email).toLowerCase() && clean(after.email) ? clean(after.email).toLowerCase() : '';
  return name || email ? { name, email, oldEmail: clean(before.email).toLowerCase() } : null;
}

// The fields to rewrite on one copy: only keys it already has, only when they differ.
function copyPatch(row, change) {
  const patch = {};
  if (change.name) for (const k of NAME_KEYS) if (k in row && row[k] !== change.name) patch[k] = change.name;
  // An email key is rewritten only when it held this person's old login email: a personal email stays.
  if (change.email) {
    for (const k of EMAIL_KEYS) if (k in row && clean(row[k]).toLowerCase() === change.oldEmail && row[k] !== change.email) patch[k] = change.email;
  }
  return Object.keys(patch).length ? patch : null;
}

// db: Admin Firestore. Returns how many copies were rewritten.
async function syncProfileCopies(db, uid, before, after) {
  const change = profileChange(before, after);
  if (!change) return 0;
  const ids = [...new Set([uid, clean(after.employeeId)].filter(Boolean))];
  const snaps = await Promise.all([
    db.collection('leaveRequests').where('userId', '==', uid).get(),
    db.collection('leaveRequests').where('employeeId', 'in', ids).get(),
    db.collectionGroup('records').where('userId', '==', uid).get(),
  ]);
  const seen = new Set();
  let batch = db.batch();
  let pending = 0;
  let total = 0;
  for (const snap of snaps) {
    for (const d of snap.docs) {
      if (seen.has(d.ref.path)) continue;
      seen.add(d.ref.path);
      const patch = copyPatch(d.data(), change);
      if (!patch) continue;
      batch.update(d.ref, patch);
      total += 1;
      if (++pending === 400) { await batch.commit(); batch = db.batch(); pending = 0; }
    }
  }
  if (pending) await batch.commit();
  return total;
}

module.exports = { profileChange, copyPatch, syncProfileCopies };
