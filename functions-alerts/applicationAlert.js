'use strict';
// New careers-site application -> HR gets (1) an entry in the HR bell, always, and (2) a phone push, at most one every
// 5 minutes so an ad campaign does not buzz the phone 300 times. Dependencies are passed in so this can be tested without Firebase.

const PUSH_GAP_MS = 5 * 60 * 1000;
const clip = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);

/** Text for one application. */
function alertFor(c) {
  const name = clip(c.name, 60) || 'Someone';
  const role = clip(c.position, 80) || 'a role';
  const phone = clip(c.phone, 20);
  return {
    title: `New application: ${name}`,
    body: `${role}${phone ? ` · ${phone}` : ''}`,
    link: '/hrms/recruitment',
  };
}

/** True when enough time has passed since the last phone push. */
const pushDue = (lastPushMs, nowMs, gap = PUSH_GAP_MS) => !lastPushMs || nowMs - lastPushMs >= gap;

/** Text for the phone push: one person, or a count when applications piled up while the gap was running. */
function pushFor(c, waiting) {
  const one = alertFor(c);
  if (waiting <= 1) return { title: one.title, body: one.body };
  return { title: `${waiting} new applications`, body: `Latest: ${clip(c.name, 60) || 'Someone'} for ${clip(c.position, 80) || 'a role'}` };
}

/**
 * @param deps { db, serverTimestamp, now, getTokens, send }
 *   db           Firestore (Admin SDK)
 *   serverTimestamp() value for createdAt
 *   now          () => ms
 *   getTokens    async () => device tokens of the admins
 *   send         async (tokens, {title, body}, data) => void
 */
async function alertHr({ db, serverTimestamp, now, getTokens, send }, c) {
  if (!c || c.source !== 'Careers Site') return { notified: false };
  const a = alertFor(c);
  // 1. the HR bell (HR staff see it in the HRMS header, newest first, unread count on the bell)
  await db.collection('hrms_notifications').add({
    employeeId: 'HR', type: 'application', title: a.title, body: a.body, link: a.link, read: false, createdAt: serverTimestamp(),
  });
  // 2. phone push, throttled. The counter lives in one server-only document.
  const ref = db.collection('hrms_alert_state').doc('applications');
  const waiting = await db.runTransaction(async (t) => {
    const s = await t.get(ref);
    const d = s.exists ? s.data() : {};
    const pending = (Number(d.pending) || 0) + 1;
    const t0 = now();
    if (!pushDue(Number(d.lastPushMs) || 0, t0)) { t.set(ref, { pending }, { merge: true }); return 0; }
    t.set(ref, { lastPushMs: t0, pending: 0 });
    return pending;
  });
  if (!waiting) return { notified: true, pushed: false };
  try {
    const tokens = await getTokens();
    if (tokens && tokens.length) await send(tokens, pushFor(c, waiting), { type: 'new_application', channel: 'admin' });
  } catch (e) {
    console.error('application push failed:', e && e.message);
  }
  return { notified: true, pushed: true, waiting };
}

// Never rejects: the trigger goes on to the applicant's mail after this, and nothing retries it.
const handleApplication = (deps, c) => alertHr(deps, c).catch((e) => { console.error('application alert failed:', e && e.message); return { notified: false }; });

module.exports = { alertFor, pushDue, pushFor, handleApplication, PUSH_GAP_MS };
