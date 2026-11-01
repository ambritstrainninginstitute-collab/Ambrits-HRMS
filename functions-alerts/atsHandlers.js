'use strict';
// Handler bodies for the ATS stage password callables, with dependencies injected so node --test can use a fake db.
const { hashPassword, verifyPassword, validateNewPassword } = require('./atsPassword');

const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60 * 1000;

function makeAtsHandlers({ db, HttpsError, assertAdmin, assertVerifier = assertAdmin, now, serverTimestamp, secretId = 'ats_password', attemptsPrefix = 'ats_attempts_', auditType = 'ats_password' }) {
  const secure = (id) => db.collection('hrms_secure').doc(id);

  async function verify(req) {
    await assertVerifier(db, req.auth);
    const uid = req.auth.uid;
    const attemptsRef = secure(`${attemptsPrefix}${uid}`);
    // The guess is counted in a transaction before it is checked, so parallel guesses cannot get past the limit.
    const before = await db.runTransaction(async (tx) => {
      const snap = await tx.get(attemptsRef);
      let a = snap.exists ? snap.data() : { fails: 0, firstFail: 0 };
      if (now() - a.firstFail > WINDOW_MS) a = { fails: 0, firstFail: 0 };
      if (a.fails >= MAX_FAILS) throw new HttpsError('resource-exhausted', 'Too many wrong attempts. Try again later.');
      tx.set(attemptsRef, { fails: a.fails + 1, firstFail: a.fails ? a.firstFail : now() });
      return a;
    });

    const stored = await secure(secretId).get();
    if (!stored.exists) { await attemptsRef.set(before); return { ok: false, notSet: true }; } // fail closed; no password to guess yet
    if (!verifyPassword(req.data && req.data.password, stored.data())) return { ok: false };
    await attemptsRef.set({ fails: 0, firstFail: 0 });
    return { ok: true };
  }

  async function set(req) {
    await assertAdmin(db, req.auth);
    try { validateNewPassword(req.data && req.data.newPassword); }
    catch (e) { throw new HttpsError('invalid-argument', e.message); }
    await secure(secretId).set({ ...hashPassword(req.data.newPassword), updatedAt: serverTimestamp() });
    try {
      await db.collection('hrms_audit_log').add({
        type: auditType, kind: 'set', result: 'ok',
        by: (req.auth.token && req.auth.token.email) || req.auth.uid || 'unknown', at: serverTimestamp(),
      });
    } catch (e) { console.error('ats audit failed:', e && e.message); }
    return { ok: true };
  }

  return { verify, set };
}

module.exports = { makeAtsHandlers, MAX_FAILS, WINDOW_MS };
