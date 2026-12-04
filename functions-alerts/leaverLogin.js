'use strict';
// Someone who has left can no longer sign in: when an HR record turns separated (from its separation date), its login is
// switched off and signed out everywhere; HR undoing the separation switches it back on. Admin and owner logins are never
// touched. Separation was only a label before: a terminated person could still open the app.

const SEPARATED = ['Separated', 'Resigned', 'Relieved', 'Absconded'];
const PROTECTED_ROLES = ['admin', 'super_admin', 'owner'];
const istToday = (ms = Date.now()) => new Date(ms + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

// Same rule as the web app's isSeparatedEmployee (hrms-web/.../hrmsAccountUtils.js): gone from the separation date.
function isGone(emp, today) {
  if (!emp) return false;
  if (emp.deleted) return true; // removed in Employee Management
  if (emp.status === 'Notice Period') return Boolean(emp.separationDate) && String(emp.separationDate) <= today;
  if (!(SEPARATED.includes(emp.status) || emp.separatedAt)) return false;
  if (['Separated', 'Resigned'].includes(emp.status) && emp.separationDate && String(emp.separationDate) > today) return false;
  return true;
}

// true = switch the login off, false = back on, null = leave it alone.
function loginChange(before, after, today) {
  if (!after) return null; // HR record deleted: says nothing about the login
  const was = isGone(before, today);
  const now = isGone(after, today);
  if (was === now) return null;
  return now;
}

// The login (users/<uid>) behind an HR record, or null.
async function findLogin(db, id, emp) {
  for (const uid of [emp.uid, emp.attendanceUid, emp.authUid, id].filter(Boolean)) {
    const d = await db.collection('users').doc(String(uid)).get();
    if (d.exists) return d;
  }
  if (emp.employeeId) {
    const q = await db.collection('users').where('employeeId', '==', emp.employeeId).limit(1).get();
    if (!q.empty) return q.docs[0];
  }
  return null;
}

// Another HR record for the same login that is still on the team (a stray duplicate must never lock a working person out).
async function activeElsewhere(db, id, login, today) {
  const hr = db.collection('hrms_employees');
  const eid = login.data().employeeId;
  const snaps = await Promise.all([hr.where('uid', '==', login.id).get(), ...(eid ? [hr.where('employeeId', '==', eid).get()] : [])]);
  const own = await hr.doc(login.id).get();
  const docs = [...snaps.flatMap((q) => q.docs), ...(own.exists ? [own] : [])];
  return docs.some((d) => d.id !== id && !isGone(d.data(), today));
}

// Applies one change. Returns what happened, for the log.
async function applyLoginChange({ db, auth }, id, emp, off) {
  const login = await findLogin(db, id, emp || {});
  if (!login) return 'no login';
  if (PROTECTED_ROLES.includes(String(login.data().role || '').toLowerCase())) return 'admin login kept';
  if (off && await activeElsewhere(db, id, login, istToday())) return 'kept: still on the team in another HR record';
  try {
    await auth.updateUser(login.id, { disabled: off });
  } catch (e) {
    if (e && e.code === 'auth/user-not-found') return 'no sign-in account';
    throw e;
  }
  if (off) await auth.revokeRefreshTokens(login.id);
  return off ? 'login switched off' : 'login switched on';
}

module.exports = { isGone, loginChange, findLogin, applyLoginChange, istToday, SEPARATED };
