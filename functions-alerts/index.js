'use strict';
// A separate, tiny functions codebase on purpose: deploying it can never touch the main functions (punch machine webhook,
// attendance alerts, chat), and it needs no secrets. Deploy: firebase deploy --only functions:alerts
const { onDocumentCreated, onDocumentWritten, onDocumentUpdated } = require('firebase-functions/v2/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const { setGlobalOptions } = require('firebase-functions/v2');
const { handleApplication } = require('./applicationAlert');
const { buildApplicantAck, ackKey, ackDue } = require('./applicantAck');
const { buildMail, sendWithRetry, isAuthError, renderRawMessage, appendToImapSent } = require('./hrMail');

setGlobalOptions({ region: 'us-central1', maxInstances: 1 }); // each instance reserves 1 CPU against the project quota; one serves 80 requests at once

// The Hostinger mailbox password. Set once with: firebase functions:secrets:set HR_MAIL_PASSWORD
// (typed at a hidden prompt — never in code, chat or the repo). Needs the Secret Manager API enabled on the project.
const HR_MAIL_PASSWORD = defineSecret('HR_MAIL_PASSWORD');

// Non-secret mailbox settings. Overridable by env at deploy time; defaults are the client's Hostinger HR mailbox.
const MAIL = {
  host: process.env.HR_MAIL_HOST || 'smtp.hostinger.com',
  port: Number(process.env.HR_MAIL_PORT || 465),
  secure: (process.env.HR_MAIL_SECURE || 'true') !== 'false', // port 465 = implicit SSL
  user: process.env.HR_MAIL_USER || 'hr@ambrits.com',
  from: process.env.HR_MAIL_FROM || 'Ambrits Training Hub <hr@ambrits.com>',
  replyTo: process.env.HR_MAIL_REPLYTO || 'hr@ambrits.com',
  imapHost: process.env.HR_MAIL_IMAP_HOST || 'imap.hostinger.com',
  imapPort: Number(process.env.HR_MAIL_IMAP_PORT || 993),
};

let _admin;
const admin = () => { if (!_admin) { _admin = require('firebase-admin'); _admin.initializeApp(); } return _admin; };

// Device tokens of every admin (same places the attendance app stores them: users/{uid}.fcmToken and users/{uid}/fcmTokens/*).
const tokenHome = new Map(); // token -> where it is stored, so push() can remove the ones Firebase reports as gone
async function adminTokens() {
  try {
    const db = admin().firestore();
    const users = await db.collection('users').where('role', 'in', ['admin', 'super_admin', 'owner']).get();
    const out = new Set();
    for (const u of users.docs) {
      if (u.data().fcmToken) { out.add(u.data().fcmToken); tokenHome.set(u.data().fcmToken, { ref: u.ref, field: 'fcmToken' }); }
      const sub = await db.collection('users').doc(u.id).collection('fcmTokens').get().catch(() => null);
      if (sub) sub.forEach((d) => { if (d.data().token) { out.add(d.data().token); tokenHome.set(d.data().token, { ref: d.ref }); } });
    }
    return [...out];
  } catch (e) {
    console.error('admin tokens failed:', e && e.message);
    return [];
  }
}

// tag: the phone replaces an earlier alert with the same tag instead of stacking a second one.
async function push(tokens, { title, body, link = '/hrms/recruitment', tag }, data = {}) {
  if (!tokens.length) return;
  const stringData = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)]));
  const shown = { title, body, icon: '/icon-hrms-192.png', ...(tag ? { tag, renotify: true } : {}) };
  const messages = tokens.map((token) => ({
    token,
    notification: { title, body },
    android: { priority: 'high', notification: { channelId: data.channel || 'admin', sound: 'default', ...(tag ? { tag } : {}) } },
    webpush: { headers: { Urgency: 'high' }, notification: shown, fcmOptions: { link } },
    apns: { payload: { aps: { sound: 'default', badge: 1 } } },
    data: stringData,
  }));
  const r = await admin().messaging().sendEach(messages);
  console.log(`${data.type || 'admin'} push: ${r.successCount}/${messages.length} delivered`);
  const dead = require('./staffAlerts').deadTokens(tokens, r.responses).filter((tk) => tokenHome.has(tk));
  await Promise.all(dead.map((tk) => { const { ref, field } = tokenHome.get(tk); tokenHome.delete(tk);
    return (field ? ref.update({ [field]: require('firebase-admin/firestore').FieldValue.delete() }) : ref.delete()).catch(() => {}); }));
  if (dead.length) console.log(`removed ${dead.length} phone(s) that no longer exist`);
}

// A new careers-site application: HR bell entry + a phone push at most every 5 minutes (see applicationAlert.js).
exports.onApplicationSubmitted = onDocumentCreated({ document: 'hrms_candidates/{id}', secrets: [HR_MAIL_PASSWORD] }, async (event) => {
  await handleApplication(
    {
      db: admin().firestore(),
      serverTimestamp: () => require('firebase-admin/firestore').FieldValue.serverTimestamp(),
      now: () => Date.now(),
      getTokens: adminTokens,
      send: push,
    },
    event.data && event.data.data(),
  );
  await sendApplicantAck(event.params.id, event.data && event.data.data());
});

// The applicant's "thank you for applying" mail. Best effort: it must never fail the trigger (the HR bell above already ran).
// The claim below makes a re-delivered event a no-op, so nobody gets two mails; a failed send is recorded, not retried.
async function sendApplicantAck(id, c) {
  try {
    if (!c || c.source !== 'Careers Site') return; // walk-ins and old imports are not acknowledged from here
    const db = admin().firestore();
    const { FieldValue } = require('firebase-admin/firestore');
    const ref = db.collection('hrms_candidates').doc(id);
    let saved = null;
    try { const s = await db.collection('hrms_settings').doc('ats_settings').get(); saved = s.exists ? (s.data().templates || {}).applied || null : null; } catch (e) { /* default wording */ }
    const mail = buildApplicantAck(c, saved);
    if (!mail) { await ref.update({ ackMailError: 'no usable email' }); return; }
    // One transaction: this event has not been handled yet (a re-delivery is a no-op) AND this address was not thanked in the last day.
    const throttleRef = db.collection('hrms_alert_state').doc(ackKey(mail.to));
    const claimed = await db.runTransaction(async (t) => {
      const [s, th] = await Promise.all([t.get(ref), t.get(throttleRef)]);
      if (!s.exists || s.data().ackMailClaimedAt) return false;
      const now = Date.now();
      if (!ackDue(th.exists ? Number(th.data().lastMs) || 0 : 0, now)) { t.update(ref, { ackMailError: 'skipped: this address was already thanked in the last 24 hours' }); return false; }
      t.update(ref, { ackMailClaimedAt: FieldValue.serverTimestamp() });
      t.set(throttleRef, { lastMs: now });
      return true;
    });
    if (!claimed) return;
    const pass = HR_MAIL_PASSWORD.value();
    if (!pass) { await ref.update({ ackMailError: 'mail password not configured' }); return; }
    const message = buildMail({ from: MAIL.from, replyTo: MAIL.replyTo, kind: 'candidate_email', payload: { to: mail.to, subject: mail.subject, body: mail.body } });
    const auth = { token: { email: 'system:applicant-ack' } };
    try {
      const info = await sendWithRetry(transportFor(pass), message);
      await ref.update({ ackMailSentAt: FieldValue.serverTimestamp() });
      await logMail(db, auth, 'applicant_ack', message.to, 'sent', (info && info.messageId) || 'ok');
    } catch (err) {
      await ref.update({ ackMailError: String((err && err.message) || err).slice(0, 120) });
      await logMail(db, auth, 'applicant_ack', message.to, 'failed', err && err.message);
    }
  } catch (e) { console.error('applicant ack failed:', e && e.message); }
}

// --- HR mail: send a letter PDF or an asset-assignment note through the Hostinger HR mailbox (SMTP) ---------------
// Not an open relay: admins only, fixed templates by kind, size-capped attachment, every send logged. Deploy with
// `firebase deploy --only functions:alerts` so it can never touch the main punch-webhook functions.

// Admin = one of the two owner emails, or users/{uid}.role admin, or canManageAttendance (mirrors firestore.rules).
async function assertAdmin(db, auth) {
  if (!auth) throw new HttpsError('unauthenticated', 'Please sign in.');
  const email = String((auth.token && auth.token.email) || '').toLowerCase();
  if (email === 'ambritstraininghub@gmail.com' || email === 'ambritstrainninginstitute@gmail.com') return;
  const snap = await db.collection('users').doc(auth.uid).get();
  const d = snap.exists ? snap.data() : {};
  if (d.role === 'admin' || d.role === 'Admin' || d.canManageAttendance === true) return;
  throw new HttpsError('permission-denied', 'Admins only.');
}

// A login may use only the sections listed in users/{uid}.moduleAccess.
async function assertModule(db, auth, mod) {
  if (!auth) throw new HttpsError('unauthenticated', 'Please sign in.');
  const d = (await db.collection('users').doc(auth.uid).get()).data() || {};
  if (Array.isArray(d.moduleAccess) && d.moduleAccess.includes(mod)) return;
  throw new HttpsError('permission-denied', 'Admins only.');
}
// Admin, or a recruitment-only login. Same Admins-only error for everyone else.
async function assertAdminOrModule(db, auth, mod) {
  try { await assertAdmin(db, auth); } catch (e) { await assertModule(db, auth, mod); }
}
// Mail kinds the hiring flow sends (offer PDF, plain candidate mail). Asset mail stays admin-only.
const HIRING_MAIL_KINDS = ['letter', 'candidate_email', 'ats_email'];

async function logMail(db, auth, kind, to, result, extra) {
  try {
    await db.collection('hrms_audit_log').add({
      type: 'mail', kind: String(kind || ''), to: String(to || ''), result,
      extra: String(extra || '').slice(0, 200),
      by: (auth && auth.token && auth.token.email) || (auth && auth.uid) || 'unknown',
      at: require('firebase-admin/firestore').FieldValue.serverTimestamp(),
    });
  } catch (e) { console.error('mail audit failed:', e && e.message); } // never fail a send because the log failed
}

function transportFor(password) {
  const nodemailer = require('nodemailer');
  return nodemailer.createTransport({ host: MAIL.host, port: MAIL.port, secure: MAIL.secure, auth: { user: MAIL.user, pass: password } });
}

exports.sendHrMail = onCall({ secrets: [HR_MAIL_PASSWORD] }, async (req) => {
  const db = admin().firestore();
  const { kind, payload } = req.data || {};
  // Each mail belongs to a section. A letter is sent from HR Letters or as the offer from hiring.
  if (kind === 'asset_assigned') await assertAdminOrModule(db, req.auth, 'assets');
  else if (kind === 'letter') { try { await assertAdminOrModule(db, req.auth, 'recruitment'); } catch (e) { await assertModule(db, req.auth, 'letters'); } }
  else if (kind === 'payslip') await assertAdminOrModule(db, req.auth, 'payroll');
  else if (HIRING_MAIL_KINDS.includes(kind)) await assertAdminOrModule(db, req.auth, 'recruitment');
  else await assertAdmin(db, req.auth);

  let message;
  try {
    let customTemplate = (payload && payload.template) || null;
    if (kind === 'asset_assigned' && !customTemplate) {
      try {
        const snap = await db.collection('hrms_settings').doc('asset_email_template').get();
        if (snap.exists) {
          customTemplate = snap.data();
        }
      } catch (err) {
        console.warn('Could not load custom asset template:', err && err.message);
      }
    }
    message = buildMail({ from: MAIL.from, replyTo: MAIL.replyTo, kind, payload: { ...(payload || {}), template: customTemplate } });
  } catch (e) {
    throw new HttpsError(e.code === 'invalid-argument' ? 'invalid-argument' : 'invalid-argument', e.message || 'bad request');
  }

  const pass = HR_MAIL_PASSWORD.value();
  if (!pass) throw new HttpsError('failed-precondition', 'Mail password not configured.');

  try {
    const info = await sendWithRetry(transportFor(pass), message);

    // Save copy directly to Hostinger "Sent" folder via IMAP
    let imapStatus = 'skipped';
    // Gmail files every SMTP mail in Sent by itself; appending again would show it twice.
    if (!/gmail\.com$/i.test(MAIL.host)) try {
      const rawBuffer = await renderRawMessage(message);
      const imapOk = await appendToImapSent({
        user: MAIL.user,
        pass,
        rawBuffer,
        host: MAIL.imapHost,
        port: MAIL.imapPort,
      });
      imapStatus = imapOk ? 'imap_sent_ok' : 'imap_sent_failed';
    } catch (imapErr) {
      imapStatus = `imap_err:${String(imapErr && imapErr.message).slice(0, 50)}`;
      console.warn('IMAP save to Sent failed:', imapErr && imapErr.message);
    }

    await logMail(db, req.auth, kind, message.to, 'sent', `${(info && info.messageId) || 'ok'} [${imapStatus}]`);

    return { ok: true, messageId: (info && info.messageId) || null };
  } catch (err) {
    await logMail(db, req.auth, kind, message.to, 'failed', err && err.message);
    if (isAuthError(err)) throw new HttpsError('permission-denied', 'The mail server rejected the login.');
    throw new HttpsError('unavailable', 'Could not send the email. Please try again or send it manually.');
  }
});

// --- ATS stage password: checked here, never in the browser. Hash lives in hrms_secure/ats_password (rules: no client access). ---
const { makeAtsHandlers } = require('./atsHandlers');
const atsHandlers = () => {
  const a = admin();
  return makeAtsHandlers({
    db: a.firestore(), HttpsError, assertAdmin,
    // moving a candidate asks for the password: recruitment-only logins too. Setting it stays super admin.
    assertVerifier: (db, auth) => assertAdminOrModule(db, auth, 'recruitment'),
    now: () => Date.now(), serverTimestamp: () => require('firebase-admin/firestore').FieldValue.serverTimestamp(), // admin.firestore.FieldValue is undefined in prod (CONTEXT §8)
  });
};
exports.verifyAtsStagePassword = onCall((req) => atsHandlers().verify(req));
exports.setAtsStagePassword = onCall((req) => atsHandlers().set(req));

// The same mechanism with its own secret: asked on Mark Paid and on Undo.
const payrollHandlers = () => {
  const a = admin();
  return makeAtsHandlers({
    db: a.firestore(), HttpsError, assertAdmin,
    assertVerifier: (db, auth) => assertAdminOrModule(db, auth, 'payroll'),
    now: () => Date.now(), serverTimestamp: () => require('firebase-admin/firestore').FieldValue.serverTimestamp(),
    secretId: 'payroll_password', attemptsPrefix: 'payroll_attempts_', auditType: 'payroll_password',
  });
};
exports.verifyPayrollPassword = onCall((req) => payrollHandlers().verify(req));
exports.setPayrollPassword = onCall((req) => payrollHandlers().set(req));

// Keeps the browser's copies of closed attendance days honest (see attendanceChanges.js). Past-day edits only, so very few writes.
const { makeAttendanceChangeHandler } = require('./attendanceChanges');
let _attendanceChange;
const { punchAlert, leaveAlert } = require('./staffAlerts');
// A failed phone alert is logged, never retried, and never fails the trigger's own job.
const alertAdmins = async (alert, type) => {
  if (!alert) return;
  try { await push(await adminTokens(), alert, { type, channel: 'admin' }); } catch (e) { console.error(`${type} push failed:`, e && e.message); }
};
exports.onAttendanceRecordWritten = onDocumentWritten({ document: 'attendance/{date}/records/{id}' }, async (event) => {
  _attendanceChange ||= makeAttendanceChangeHandler({ write: (patch) => admin().firestore().collection('config').doc('attendanceChanges').set(patch, { merge: true }) });
  const { date, id } = event.params;
  const before = event.data && event.data.before && event.data.before.data();
  const after = event.data && event.data.after && event.data.after.data();
  await Promise.all([
    _attendanceChange({ date, eventId: event.id }),
    alertAdmins(punchAlert(before, after, Date.now(), { id, date }), 'punch'),
  ]);
});

// Name / email edited (Employee Management, Login & password): old leave and attendance rows take the new details.
const { syncProfileCopies } = require('./profileSync');
exports.onLoginProfileChanged = onDocumentUpdated({ document: 'users/{uid}' }, async (event) => {
  const n = await syncProfileCopies(admin().firestore(), event.params.uid, event.data.before.data(), event.data.after.data());
  if (n) console.log(`profile sync: ${n} copies updated for ${event.params.uid}`);
});

// Leavers cannot sign in: on the HR record's change, and each night for exits dated today (see leaverLogin.js).
const leaver = require('./leaverLogin');
const leaverDeps = () => ({ db: admin().firestore(), auth: admin().auth() });
exports.onEmployeeExitChanged = onDocumentWritten({ document: 'hrms_employees/{id}' }, async (event) => {
  const before = event.data && event.data.before && event.data.before.data();
  const after = event.data && event.data.after && event.data.after.data();
  const off = leaver.loginChange(before, after, leaver.istToday());
  if (off === null) return;
  console.log(`exit ${event.params.id}: ${await leaver.applyLoginChange(leaverDeps(), event.params.id, after, off)}`);
});
exports.leaverLoginsDaily = onSchedule({ schedule: '15 0 * * *', timeZone: 'Asia/Kolkata' }, async () => {
  // Exits dated today, plus everyone already separated or removed (so people who left before this job existed are caught too).
  const today = leaver.istToday();
  const hr = leaverDeps().db.collection('hrms_employees');
  const [dated, separated, removed] = await Promise.all([hr.where('separationDate', '==', today).get(), hr.where('status', 'in', leaver.SEPARATED).get(), hr.where('deleted', '==', true).get()]);
  const seen = new Set();
  for (const d of [...dated.docs, ...separated.docs, ...removed.docs]) {
    if (seen.has(d.id) || !leaver.isGone(d.data(), today)) continue;
    seen.add(d.id);
    console.log(`exit ${d.id}: ${await leaver.applyLoginChange(leaverDeps(), d.id, d.data(), true)}`);
  }
});

// An employee filed a leave request (ESS or the attendance app): admins' phones.
exports.onLeaveRequestCreated = onDocumentCreated({ document: 'leaveRequests/{id}' }, (event) =>
  alertAdmins(leaveAlert(event.data && event.data.data(), event.params.id), 'leave_request'));

// --- AIMS (ambrits-training-hub) from the server: HRMS reads AIMS and books paid salaries there, no browser AIMS login. ---
const { makeAims, AIMS_PROJECT_ID } = require('./aims');
let _aims; // one per instance: keeps the 60s data cache between calls
const aims = () => {
  if (_aims) return _aims;
  const a = admin();
  // Second app on the AIMS project, same default service account (needs roles/datastore.user on ambrits-training-hub).
  const aimsApp = a.apps.find((x) => x && x.name === 'aims') || a.initializeApp({ projectId: AIMS_PROJECT_ID }, 'aims');
  return (_aims = makeAims({ db: a.firestore(), aimsDb: require('firebase-admin/firestore').getFirestore(aimsApp), HttpsError }));
};
exports.aimsData = onCall((req) => aims().data(req));
exports.aimsSalarySync = onDocumentWritten(
  { document: 'hrms_payslips/{id}', retry: false },
  (e) => aims().syncSalary(e.data && e.data.before.data(), e.data && e.data.after.data(), e.params.id),
);
exports.aimsReimbursementSync = onDocumentWritten(
  { document: 'hrms_expenses/{id}', retry: false },
  (e) => aims().syncReimbursement(e.data && e.data.before.data(), e.data && e.data.after.data(), e.params.id),
);

// --- One-click login from AIMS: /sso/aims page -> /api/aims-sso (hosting rewrite) -> this. See aimsSso.js. ---
// Same value as the AIMS project's HRMS_SSO_SHARED_SECRET. Set once with: firebase functions:secrets:set HRMS_SSO_SHARED_SECRET
const HRMS_SSO_SHARED_SECRET = defineSecret('HRMS_SSO_SHARED_SECRET');
const { makeAimsSso } = require('./aimsSso');
let _aimsSso;
exports.aimsSsoLogin = onRequest({ secrets: [HRMS_SSO_SHARED_SECRET], invoker: 'public' }, (req, res) => {
  _aimsSso ||= makeAimsSso({ db: admin().firestore(), auth: admin().auth(), getSecret: () => HRMS_SSO_SHARED_SECRET.value().trim() }); // a secret set on Windows can carry a hidden line ending
  return _aimsSso(req, res);
});
