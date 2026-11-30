'use strict';
// One-click login from AIMS (HRMS side of the AIMS -> HRMS SSO). AIMS sends the trainer to /sso/aims?code=<one-time code>;
// the page posts the code here (same origin, /api/aims-sso). We redeem it with AIMS server to server (HMAC signed, see AIMS
// functions/src/hrmsSso/crypto.ts), find the ONE HRMS login the owner linked to that AIMS uid (users/{uid}.aimsUid), and
// return a custom token for that login. No account is ever created; admin and owner logins never sign in this way.
const crypto = require('crypto');

const REDEEM_URL = process.env.AIMS_SSO_REDEEM_URL || 'https://us-central1-ambrits-training-hub.cloudfunctions.net/redeemHrmsSsoHandoff';
const HRMS_ORIGINS = ['https://hrms.ambrits.com', 'https://ambrits-attendance.web.app', 'https://ambrits-attendance.firebaseapp.com', 'http://localhost:5173'];
const OWNER_EMAILS = ['ambritstraininghub@gmail.com', 'ambritstrainninginstitute@gmail.com'];
const CODE = /^[A-Za-z0-9_-]{43}$/; // AIMS: 32 random bytes, base64url
const SEPARATED = ['Separated', 'Resigned', 'Relieved', 'Absconded'];

// Same rule as AIMS crypto.ts: hex( HMAC-SHA256( secret, `${unixSeconds}.${rawBody}` ) ).
const sign = (secret, ts, body) => crypto.createHmac('sha256', secret).update(`${ts}.${body}`).digest('hex');

// Port of hrms-web isInactiveEmployee (hrmsAccountUtils.js): gone from the separation date, not from the click.
function isGone(emp, today) {
  if (!emp) return false; // a login without an HR record yet is still a person
  if (emp.status === 'Withdrawn') return true;
  if (emp.status === 'Notice Period') return Boolean(emp.separationDate) && String(emp.separationDate) <= today;
  if (!SEPARATED.includes(emp.status) && !emp.separatedAt) return false;
  return !(['Separated', 'Resigned'].includes(emp.status) && emp.separationDate && String(emp.separationDate) > today);
}

// What the trainer sees for each failure. Never says which check failed beyond what helps them.
const MSG = {
  bad_request: 'This sign-in link is not valid. Please go back to AIMS and click HR Management again.',
  expired: 'This sign-in link has expired or was already used. Please go back to AIMS and click HR Management again.',
  denied: 'Your AIMS account is not allowed into HRMS. Please contact HR.',
  not_linked: 'Your AIMS account is not linked to an HRMS login yet. Please ask HR to link it.',
  unavailable: 'HRMS sign-in is busy right now. Please go back to AIMS and try again in a minute.',
  not_configured: 'HRMS sign-in from AIMS is not set up yet. Please contact HR.',
};

function makeAimsSso({ db, auth, fetch = globalThis.fetch, getSecret, now = Date.now, log = console }) {
  async function redeem(code, secret) {
    const body = JSON.stringify({ code });
    const ts = String(Math.floor(now() / 1000));
    let r;
    try {
      r = await fetch(REDEEM_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-AIMS-Timestamp': ts, 'X-AIMS-Signature': sign(secret, ts, body) },
        body,
        signal: AbortSignal.timeout(10000),
      });
    } catch (e) { log.error('aimsSso: AIMS unreachable', e && e.name); return { fail: 'unavailable' }; }
    if (r.status === 400) return { fail: 'expired' };
    if (r.status === 403) return { fail: 'denied' };
    if (r.status === 401) { log.error('aimsSso: AIMS refused our signature (secret or clock)'); return { fail: 'not_configured' }; }
    if (r.status !== 200) { log.error('aimsSso: AIMS status', r.status); return { fail: 'unavailable' }; }
    const id = await r.json().catch(() => null);
    if (!id || typeof id.aimsUid !== 'string' || !id.aimsUid || id.role !== 'trainer' || id.hrmsAccess !== true) {
      log.error('aimsSso: unexpected AIMS reply');
      return { fail: 'denied' };
    }
    return { aimsUid: id.aimsUid };
  }

  // The HRMS login the owner linked to this AIMS uid. Exactly one, an ordinary employee, active.
  async function loginFor(aimsUid) {
    const hits = await db.collection('users').where('aimsUid', '==', aimsUid).limit(2).get();
    if (hits.docs.length !== 1) return { fail: 'not_linked', why: hits.docs.length ? 'ambiguous' : 'none' };
    const { id: uid } = hits.docs[0];
    const u = hits.docs[0].data();
    const email = String(u.email || '').toLowerCase();
    if (u.role !== 'employee' || u.canManageAttendance === true || OWNER_EMAILS.includes(email)) return { fail: 'denied', why: 'privileged' };
    const authUser = await auth.getUser(uid).catch(() => null);
    if (!authUser) return { fail: 'not_linked', why: 'no_auth_user' };
    if (authUser.disabled || OWNER_EMAILS.includes(String(authUser.email || '').toLowerCase())) return { fail: 'denied', why: 'disabled' };
    let emp = await db.collection('hrms_employees').doc(uid).get();
    emp = emp.exists ? emp.data() : (await db.collection('hrms_employees').where('uid', '==', uid).limit(1).get()).docs[0]?.data();
    const today = new Date(now() + 5.5 * 3600e3).toISOString().slice(0, 10); // IST
    if (isGone(emp, today)) return { fail: 'denied', why: 'separated' };
    return { uid };
  }

  return async function handle(req, res) {
    res.set('Cache-Control', 'no-store');
    res.set('Referrer-Policy', 'no-referrer');
    const done = (status, key) => res.status(status).json(key === 'ok' ? null : { error: key, message: MSG[key] });
    if (req.method !== 'POST') return done(405, 'bad_request');
    // Login CSRF: a browser always sends Origin on a POST; only our own pages may post here.
    const origin = req.get('Origin');
    if (origin && !HRMS_ORIGINS.includes(origin)) return done(403, 'bad_request');
    const code = req.body && req.body.code;
    if (typeof code !== 'string' || !CODE.test(code)) return done(400, 'bad_request');

    const secret = getSecret();
    if (typeof secret !== 'string' || secret.trim().length < 32) { log.error('aimsSso: HRMS_SSO_SHARED_SECRET missing'); return done(503, 'not_configured'); }

    try {
      const r = await redeem(code, secret);
      if (r.fail) return done({ expired: 400, denied: 403 }[r.fail] || 503, r.fail);
      const login = await loginFor(r.aimsUid);
      if (login.fail) { log.log('aimsSso: refused', login.why); return done(403, login.fail); }
      const token = await auth.createCustomToken(login.uid, { via: 'aims' });
      log.log('aimsSso: signed in via AIMS');
      return res.status(200).json({ token });
    } catch (e) {
      log.error('aimsSso: failed', e && e.message);
      return done(503, 'unavailable');
    }
  };
}

module.exports = { makeAimsSso, sign, isGone, MSG };
