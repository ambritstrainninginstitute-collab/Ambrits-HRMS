'use strict';
// One-click login from AIMS (HRMS side of the AIMS -> HRMS SSO). AIMS sends the trainer to /sso/aims?code=<one-time code>;
// the page posts the code here (same origin, /api/aims-sso). We redeem it with AIMS server to server (HMAC signed, see AIMS
// functions/src/hrmsSso/crypto.ts), find the ONE HRMS login the owner linked to that AIMS uid (users/{uid}.aimsUid), and
// return a custom token for that login. No account is ever created; admin and owner logins never sign in this way.
// Not linked yet (a new hire), or the AIMS email changed since the link was approved: the server files ONE request per AIMS
// account (aims_link_requests/{aimsUid}) and the admin approves it in Settings > AIMS one-click login.
const crypto = require('crypto');
const https = require('https');

const REDEEM_URL = process.env.AIMS_SSO_REDEEM_URL || 'https://asia-south1-ambrits-training-hub.cloudfunctions.net/redeemHrmsSsoHandoff'; // Mumbai, next to the AIMS database
const HRMS_ORIGINS = ['https://hrms.ambrits.com', 'https://ambrits-attendance.web.app', 'https://ambrits-attendance.firebaseapp.com', 'http://localhost:3000']; // last: the dev server (hrms-web vite.config.js)
const OWNER_EMAILS = ['ambritstraininghub@gmail.com', 'ambritstrainninginstitute@gmail.com'];
const CODE = /^[A-Za-z0-9_-]{43}$/; // AIMS: 32 random bytes, base64url
const SEPARATED = ['Separated', 'Resigned', 'Relieved', 'Absconded'];

// Same rule as AIMS crypto.ts: hex( HMAC-SHA256( secret, `${unixSeconds}.${rawBody}` ) ).
const norm = (e) => String(e || '').toLowerCase().trim();
const sign = (secret, ts, body) => crypto.createHmac('sha256', secret).update(`${ts}.${body}`).digest('hex');

// Port of hrms-web isInactiveEmployee (hrmsAccountUtils.js): gone from the separation date, not from the click.
function isGone(emp, today) {
  if (!emp) return false; // a login without an HR record yet is still a person
  if (emp.status === 'Withdrawn') return true;
  if (emp.status === 'Notice Period') return Boolean(emp.separationDate) && String(emp.separationDate) <= today;
  if (!SEPARATED.includes(emp.status) && !emp.separatedAt) return false;
  return !(['Separated', 'Resigned'].includes(emp.status) && emp.separationDate && String(emp.separationDate) > today);
}

// One kept-open connection to AIMS: a new one costs ~0.5 s (TCP + TLS across the ocean). Node's fetch drops it after 4 s idle;
// this keeps it until 9 min idle, under Google's ~10 min, and the 5-minute keep-warm ping reuses it.
const agent = new https.Agent({ keepAlive: true, timeout: 540000 });
function keptAliveFetch(url, { method, headers, body, signal }, retried = false) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, { method, headers, agent, signal }, (r) => {
      let text = '';
      r.setEncoding('utf8').on('data', (c) => { text += c; }).on('end', () => resolve({ status: r.statusCode, json: async () => JSON.parse(text) }));
    });
    // Node docs: a reused socket the far end already closed fails at once, before AIMS sees the request, so one retry is safe.
    req.on('error', (e) => (req.reusedSocket && e.code === 'ECONNRESET' && !retried ? keptAliveFetch(url, { method, headers, body, signal }, true).then(resolve, reject) : reject(e)));
    req.end(body);
  });
}

// What the trainer sees for each failure. Never says which check failed beyond what helps them.
const MSG = {
  bad_request: 'This sign-in link is not valid. Please go back to AIMS and click HR Management again.',
  expired: 'This sign-in link has expired or was already used. Please go back to AIMS and click HR Management again.',
  denied: 'Your AIMS account is not allowed into HRMS. Please contact the admin.',
  requested: 'Request sent. Once the admin approves it in HRMS, click HR Management in AIMS again.',
  not_linked: 'Your HRMS login could not be found. Please contact the admin.',
  privileged: 'This HRMS login has admin sections, so it cannot be opened from AIMS. Please sign in with your email and password.',
  unavailable: 'HRMS sign-in is busy right now. Please go back to AIMS and try again in a minute.',
  not_configured: 'HRMS sign-in from AIMS is not set up yet. Please contact HR.',
};

function makeAimsSso({ db, auth, fetch = keptAliveFetch, getSecret, now = Date.now, log = console }) {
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
    return { aimsUid: id.aimsUid, email: norm(id.email), name: typeof id.name === 'string' ? id.name : '' };
  }

  // The HRMS login the admin linked to this AIMS account: exactly one, approved for this same AIMS email, an ordinary
  // employee (no admin sections), active.
  async function loginFor(id) {
    const hits = await db.collection('users').where('aimsUid', '==', id.aimsUid).limit(2).get();
    if (hits.docs.length > 1) return { fail: 'not_linked', why: 'ambiguous' };
    // A changed AIMS email may be the account handed to someone else: back to the admin, never straight in.
    if (!hits.docs.length || norm(hits.docs[0].data().aimsEmail) !== id.email) {
      await db.collection('aims_link_requests').doc(id.aimsUid).set({ aimsUid: id.aimsUid, email: id.email, name: id.name, at: new Date(now()).toISOString() });
      return { fail: 'requested', why: hits.docs.length ? 'email_changed' : 'none' };
    }
    const { id: uid } = hits.docs[0];
    const u = hits.docs[0].data();
    if (u.role !== 'employee' || u.canManageAttendance === true || (u.moduleAccess || []).length || OWNER_EMAILS.includes(norm(u.email))) return { fail: 'privileged', why: 'privileged' };
    // Every HR record of this login: filed under the login (id or uid), or by Add Employee as AMB-xxx with attendanceUid.
    // ponytail: any one marked as left refuses, so a rehire whose old record still says Resigned is refused until HR fixes it.
    // All at once, token too (it is only sent back if every check below passes): one wait instead of three.
    const hr = db.collection('hrms_employees');
    const [authUser, byId, byUid, byAtt, token] = await Promise.all([auth.getUser(uid).catch(() => null), hr.doc(uid).get(),
      hr.where('uid', '==', uid).get(), hr.where('attendanceUid', '==', uid).get(), auth.createCustomToken(uid, { via: 'aims' })]);
    if (!authUser) return { fail: 'not_linked', why: 'no_auth_user' };
    if (authUser.disabled || OWNER_EMAILS.includes(norm(authUser.email))) return { fail: 'denied', why: 'disabled' };
    const records = [...(byId.exists ? [byId.data()] : []), ...byUid.docs.map((d) => d.data()), ...byAtt.docs.map((d) => d.data())];
    const today = new Date(now() + 5.5 * 3600e3).toISOString().slice(0, 10); // IST
    if (records.some((emp) => isGone(emp, today))) return { fail: 'denied', why: 'separated' };
    return { uid, token };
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
      const t0 = now();
      const r = await redeem(code, secret);
      if (r.fail) return done({ expired: 400, denied: 403 }[r.fail] || 503, r.fail);
      const t1 = now();
      const login = await loginFor(r);
      if (login.fail) { log.log('aimsSso: refused', login.why); return done(403, login.fail); }
      log.log('aimsSso: signed in via AIMS', `redeem ${t1 - t0} ms, checks ${now() - t1} ms`);
      return res.status(200).json({ token: login.token, uid: login.uid }); // uid: the page skips signing in again if already this person
    } catch (e) {
      log.error('aimsSso: failed', e && e.message);
      return done(503, 'unavailable');
    }
  };
}

module.exports = { makeAimsSso, sign, isGone, MSG };
