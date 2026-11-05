/**
 * Hiring flow end to end, as a real manager login, through the REAL Cloud Functions (stage password, sendHrMail, applicant trigger).
 * Mail goes to a fake SMTP server inside this script, so nothing can reach a real inbox.
 *
 * Needs the Functions emulator (see docs/planning/REQUIREMENTS_2026-10-31_PLAN.md "E2E with functions"):
 *   functions-alerts/.env.local : HR_MAIL_HOST=127.0.0.1, HR_MAIL_PORT=2525, HR_MAIL_SECURE=false, HR_MAIL_IMAP_HOST=127.0.0.1, HR_MAIL_IMAP_PORT=1
 *   functions-alerts/.secret.local : HR_MAIL_PASSWORD=emulator-only
 */
const net = require('net');
const H = require('./harness.cjs');
const { doc, setDoc, getDoc, serverTimestamp } = require('firebase/firestore');
const { getApp } = require('firebase/app');
const { getFunctions, connectFunctionsEmulator, httpsCallable } = require('firebase/functions');

// ── Fake SMTP ───────────────────────────────────────────────
const inbox = [];
const smtp = net.createServer((sock) => {
  let buf = ''; let inData = false; let cur = { to: [], raw: '' };
  sock.write('220 fake ESMTP\r\n');
  sock.on('error', () => {});
  sock.on('data', (d) => {
    buf += d.toString('binary');
    for (;;) {
      if (inData) {
        const end = buf.indexOf('\r\n.\r\n');
        if (end < 0) return;
        cur.raw = buf.slice(0, end); buf = buf.slice(end + 5); inData = false;
        inbox.push(cur); cur = { to: [], raw: '' };
        sock.write('250 queued\r\n');
        continue;
      }
      const nl = buf.indexOf('\r\n');
      if (nl < 0) return;
      const line = buf.slice(0, nl); buf = buf.slice(nl + 2);
      const up = line.toUpperCase();
      if (up.startsWith('EHLO')) sock.write('250-fake\r\n250 AUTH PLAIN LOGIN\r\n');
      else if (up.startsWith('AUTH')) sock.write('235 ok\r\n');
      else if (up.startsWith('RCPT')) { cur.to.push((line.match(/<([^>]+)>/) || [])[1]); sock.write('250 ok\r\n'); }
      else if (up.startsWith('DATA')) { inData = true; sock.write('354 go\r\n'); }
      else if (up.startsWith('QUIT')) { sock.write('221 bye\r\n'); sock.end(); }
      else sock.write('250 ok\r\n');
    }
  });
});

// The decoded headers + text of a raw message (quoted-printable or base64 text parts; PDFs are left out).
function textOf(raw) {
  const qp = (s) => Buffer.from(s.replace(/=\r\n/g, '').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))), 'binary').toString('utf8');
  const parts = raw.split(/\r\n--[^\r\n]+\r\n/);
  return parts.map((p) => {
    const i = p.indexOf('\r\n\r\n');
    const head = i < 0 ? p : p.slice(0, i); const body = i < 0 ? '' : p.slice(i + 4);
    if (/application\/pdf/i.test(head)) return head;
    if (/transfer-encoding:\s*base64/i.test(head)) return `${head}\n${Buffer.from(body.replace(/\s/g, ''), 'base64').toString('utf8')}`;
    if (/transfer-encoding:\s*quoted-printable/i.test(head)) return `${head}\n${qp(body)}`;
    return p;
  }).join('\n');
}
const mailsTo = (addr) => inbox.filter((m) => m.to.includes(addr)).map((m) => ({ raw: m.raw, text: textOf(m.raw) }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 45000) { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 > ms) return v; await sleep(700); } }

// ── Fixtures ────────────────────────────────────────────────
const RUN = Date.now();
const addr = (k) => `${k}${RUN}@e2e.test`;
const STAGE_PW = 'E2e-Stage-Pass-9';
const MGR = { email: 'manager@ambrits.test', password: 'TestMgr123!' };
const AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts';
async function managerUid() {
  const post = (u) => fetch(`${AUTH}:${u}?key=x`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...MGR, returnSecureToken: false }) }).then((r) => r.json());
  return (await post('signUp')).localId || (await post('signInWithPassword')).localId;
}
const cand = (id, email, status, over = {}) => ({ name: `E2E ${id}`, email, phone: '9000000000', position: 'IELTS Trainer', jobId: 'JOB-DEMO-01', status, stage: status, source: 'Walk-in', submittedAt: new Date(), ...over });

(async () => {
  await new Promise((r) => smtp.listen(2525, '127.0.0.1', r));
  H.reseed();
  const fs = await H.db();
  const fns = getFunctions(getApp('greybox')); connectFunctionsEmulator(fns, '127.0.0.1', 5001);
  await httpsCallable(fns, 'setAtsStagePassword')({ newPassword: STAGE_PW });
  H.check('super admin sets the stage password through the real function', true);

  const uid = await managerUid();
  await setDoc(doc(fs, 'users', uid), { name: 'Hiring Manager', email: MGR.email, role: 'restricted_admin', moduleAccess: ['recruitment'], employeeId: uid.slice(0, 8).toUpperCase() });
  const stage = async (id) => (await getDoc(doc(fs, 'hrms_candidates', id))).data()?.stage;

  // ── 1. Applicant thank-you: the real trigger ─────────────
  const A = `e2e-a-${RUN}`;
  await setDoc(doc(fs, 'hrms_candidates', A), cand('A', addr('a'), 'Applied', { source: 'Careers Site' }));
  const ack = await until(() => mailsTo(addr('a'))[0]);
  H.check('applicant gets the thank-you mail from the trigger', Boolean(ack) && /Thank you for applying/.test(ack.text) && /Dear E2E A/.test(ack.text), ack ? '' : 'no mail');
  H.check('thank-you is stamped sent on the candidate', Boolean(await until(async () => (await getDoc(doc(fs, 'hrms_candidates', A))).data()?.ackMailSentAt)));
  H.check('thank-you has no PDF', Boolean(ack) && !/application\/pdf/i.test(ack.raw));

  const A2 = `e2e-a2-${RUN}`;
  await setDoc(doc(fs, 'hrms_candidates', A2), cand('A2', addr('a').toUpperCase(), 'Applied', { source: 'Careers Site' }));
  const skipped = await until(async () => (await getDoc(doc(fs, 'hrms_candidates', A2))).data()?.ackMailError);
  H.check('second application from the same address (other case) sends no second mail', /skipped/.test(skipped || '') && mailsTo(addr('a')).length === 1, String(skipped));

  const A3 = `e2e-a3-${RUN}`;
  await setDoc(doc(fs, 'hrms_candidates', A3), cand('A3', '', 'Applied', { source: 'Careers Site' }));
  H.check('application with no email: recorded, nothing sent', /no usable email/.test((await until(async () => (await getDoc(doc(fs, 'hrms_candidates', A3))).data()?.ackMailError)) || ''));

  const W = `e2e-w-${RUN}`;
  await setDoc(doc(fs, 'hrms_candidates', W), cand('W', addr('w'), 'Applied'));
  await sleep(4000);
  H.check('walk-in or imported record gets no trigger mail', mailsTo(addr('w')).length === 0);

  // ── 2. The manager, in a browser ─────────────────────────
  const B = `e2e-b-${RUN}`; const I = `e2e-i-${RUN}`; const O = `e2e-o-${RUN}`; const J = `e2e-j-${RUN}`; const I2 = `e2e-i2-${RUN}`; const JD = `e2e-jd-${RUN}`; const R = `e2e-r-${RUN}`;
  await setDoc(doc(fs, 'hrms_candidates', B), cand('B', addr('b'), 'Applied'));
  await setDoc(doc(fs, 'hrms_candidates', I), cand('I', addr('i'), 'Shortlisted'));
  await setDoc(doc(fs, 'hrms_candidates', O), cand('O', addr('o'), 'Selected'));
  await setDoc(doc(fs, 'hrms_candidates', J), cand('J', addr('j'), 'Offer'));
  await setDoc(doc(fs, 'hrms_candidates', I2), cand('I2', addr('i2'), 'Shortlisted'));
  await setDoc(doc(fs, 'hrms_candidates', JD), cand('JD', addr('jd'), 'Joined'));
  await setDoc(doc(fs, 'hrms_candidates', R), cand('R', addr('r'), 'Screening'));

  const { browser, page } = await H.openApp({ creds: MGR });
  const denied = [];
  page.on('console', (m) => { const t = m.text(); if (/permission|insufficient/i.test(t) && !/users list denied/.test(t)) denied.push(t.slice(0, 160)); });
  await H.go(page, '/hrms/recruitment', 8000);
  const card = (id) => page.locator(`[data-testid="candidate-${id}"]`);
  const advance = (id) => card(id).locator('button[title="Advance candidate to next stage"]').click();
  const pw = async (value = STAGE_PW) => {
    await page.fill('input[placeholder="Enter authorization password"]', value);
    await page.click('button:has-text("Confirm Move")');
  };

  // wrong password
  await advance(A);
  await pw('wrong-password-1');
  await page.waitForSelector('text=Incorrect authorization password', { timeout: 30000 }).catch(() => {});
  H.check('wrong password: refused by the server, popup stays, candidate not moved', /Incorrect authorization password/.test(await page.innerText('body')) && (await stage(A)) === 'Applied');

  // forward + ticked, same popup
  H.check('popup shows the email tick box, ticked', await page.locator('[data-testid="mail-send"]').isChecked());
  await pw();
  await until(async () => (await stage(A)) === 'Screening');
  const scr = await until(() => mailsTo(addr('a'))[1]);
  H.check('ticked: moved to Screening and the Screening mail arrives, no PDF', (await stage(A)) === 'Screening' && Boolean(scr) && /screening stage/.test(scr.text) && !/application\/pdf/i.test(scr.raw));

  // audit trail of a limited login
  const log = await until(async () => {
    const rows = await H.readWhere('hrms_audit_log', 'entityId', '==', A);
    return rows.find((r) => r.action === 'UPDATE_CANDIDATE_STAGE' && r.actor === MGR.email);
  }, 15000);
  H.check('audit log names the manager', Boolean(log));

  // forward + unticked
  await page.waitForTimeout(800);
  await advance(A);
  await page.locator('[data-testid="mail-send"]').uncheck();
  await pw();
  await until(async () => (await stage(A)) === 'Shortlisted');
  await sleep(3000);
  H.check('unticked: moved to Shortlisted, no mail', (await stage(A)) === 'Shortlisted' && mailsTo(addr('a')).length === 2, `mails=${mailsTo(addr('a')).length}`);

  // back move starts unticked
  await page.waitForTimeout(800);
  await card(A).locator('button[title="Move candidate to previous stage"]').click();
  H.check('stepping back starts unticked', !(await page.locator('[data-testid="mail-send"]').isChecked()));
  await pw();
  await until(async () => (await stage(A)) === 'Screening');
  await sleep(2000);
  H.check('stepping back: moved, no mail', (await stage(A)) === 'Screening' && mailsTo(addr('a')).length === 2);

  // custom wording
  await page.waitForTimeout(800);
  await advance(B);
  await page.locator('[data-testid="mail-mode-custom"]').check();
  H.check('custom mail starts from the standard wording', /Dear E2E B/.test(await page.locator('[data-testid="mail-body"]').inputValue()));
  await page.fill('[data-testid="mail-subject"]', 'A note for {{candidateName}}');
  await page.fill('[data-testid="mail-body"]', 'Special wording only for {{candidateName}}.');
  await pw();
  const cm = await until(() => mailsTo(addr('b'))[0]);
  H.check('custom mail: HR wording arrives, tokens filled', Boolean(cm) && /Special wording only for E2E B\./.test(cm.text) && /A note for E2E B/.test(cm.text), cm ? cm.text.slice(0, 200) : 'no mail');

  // rejection: the reason stays home
  await page.waitForTimeout(800);
  const SECRET = 'SECRET-REASON-budget-too-high';
  await card(A).locator('button[title="Reject candidate"]').click();
  await page.fill('#rejection-reason-input', SECRET);
  H.check('reject popup offers the polite mail, unticked', !(await page.locator('[data-testid="mail-send"]').isChecked()));
  await page.locator('[data-testid="mail-send"]').check();
  await page.click('button:has-text("Confirm Rejection")');
  await until(async () => (await stage(A)) === 'Rejected');
  const rej = await until(() => mailsTo(addr('a'))[2]);
  const docA = (await getDoc(doc(fs, 'hrms_candidates', A))).data();
  H.check('rejected: reason saved for HR', docA.stage === 'Rejected' && docA.rejectionReason === SECRET);
  H.check('rejection mail arrives and is polite', Boolean(rej) && /Thank you for the time/.test(rej.text));
  H.check('rejection mail does NOT contain the reason', Boolean(rej) && !/SECRET-REASON|budget/i.test(rej.raw + rej.text));

  // Interview through its own popup
  await page.waitForTimeout(800);
  await advance(I);
  H.check('Interview: the password popup has the tick box too, ticked', await page.locator('[data-testid="mail-send"]').isChecked());
  await page.locator('[data-testid="mail-mode-custom"]').check();
  await page.fill('[data-testid="mail-body"]', 'Custom invite for {{candidateName}} on {{interviewDate}}.');
  await pw();
  const dlg = page.locator('.hrms-modal-overlay').last();
  await dlg.locator('input[type="date"]').first().fill(new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10));
  await dlg.locator('button[type="submit"]').click();
  await until(async () => (await stage(I)) === 'Interview');
  const im = await until(() => mailsTo(addr('i'))[0]);
  H.check('manager schedules an interview: saved, moved, invitation mailed', (await stage(I)) === 'Interview' && Boolean(im) && (await H.readWhere('hrms_interviews', 'candidateId', '==', I)).length === 1, `stage=${await stage(I)} mail=${Boolean(im)}`);
  H.check('custom interview mail: HR wording, with the date filled at send time', Boolean(im) && /Custom invite for E2E I on \d\d\/\d\d\/20\d\d\./.test(im.text), im ? im.text.slice(-160) : '');

  // Unticked in the password popup: the interview popup starts unticked, nothing is mailed
  await page.waitForTimeout(800);
  await advance(I2);
  await page.locator('[data-testid="mail-send"]').uncheck();
  await pw();
  const dlg2 = page.locator('.hrms-modal-overlay').last();
  await page.waitForTimeout(800);
  H.check('unticked carries into the interview popup', !(await dlg2.locator('input[type="checkbox"]').first().isChecked()));
  await dlg2.locator('input[type="date"]').first().fill(new Date(Date.now() + 6 * 864e5).toISOString().slice(0, 10));
  await dlg2.locator('button[type="submit"]').click();
  await until(async () => (await stage(I2)) === 'Interview');
  await sleep(3000);
  H.check('interview scheduled with no mail', (await stage(I2)) === 'Interview' && mailsTo(addr('i2')).length === 0);

  // Offer: PDF, letter record, through the real letter mail
  await page.waitForTimeout(800);
  await advance(O);
  await pw();
  await page.waitForTimeout(1500);
  const odlg = page.locator('.hrms-modal-overlay').last();
  await odlg.locator('input').first().fill('30000');
  await odlg.locator('input[type="date"]').first().fill(new Date(Date.now() + 15 * 864e5).toISOString().slice(0, 10));
  await odlg.locator('button[type="submit"]').click();
  await until(async () => (await stage(O)) === 'Offer');
  const om = await until(() => mailsTo(addr('o'))[0], 60000);
  H.check('manager extends an offer: moved, mail with the letter PDF', (await stage(O)) === 'Offer' && Boolean(om) && /application\/pdf/i.test(om.raw), `stage=${await stage(O)} mail=${Boolean(om)}`);
  const letters = await until(async () => { const r = await H.readWhere('hrms_letters', 'candidateId', '==', O); return r.length ? r : null; }, 15000);
  H.check('offer letter filed as Sent by email', Boolean(letters) && letters[0].templateId === 'LT-OFF' && letters[0].status === 'Sent by email', letters ? letters[0].status : 'none');

  // Joined is admin only
  await page.waitForTimeout(800);
  await advance(J);
  await page.waitForTimeout(1500);
  H.check('manager cannot mark Joined: message, no password popup, not moved', /creates their employee record/.test(await page.innerText('body')) && (await page.locator('input[placeholder="Enter authorization password"]').count()) === 0 && (await stage(J)) === 'Offer');

  // Reject is blocked on a Joined person too: rejecting would leave the employee active
  await page.waitForTimeout(800);
  await card(JD).locator('button[title="Reject candidate"]').click();
  await page.waitForTimeout(1200);
  H.check('manager cannot reject a Joined person: no popup, not moved', (await page.locator('#rejection-reason-input').count()) === 0 && (await stage(JD)) === 'Joined');

  H.check('no refused reads or writes in the browser during all of this', denied.length === 0, denied.slice(0, 3).join(' | '));

  // Access pulled while signed in: the screen changes at once, with no reload
  await setDoc(doc(fs, 'users', uid), { moduleAccess: [] }, { merge: true });
  await page.waitForSelector('text=No modules assigned', { timeout: 15000 }).catch(() => {});
  H.check('super admin removes all access: the manager is locked out live', /No modules assigned/.test(await page.innerText('body')) && (await page.locator('.hrms-nav').count()) === 0);
  await browser.close();

  const ok = H.summary('hiring-e2e');
  smtp.close();
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error('SUITE ERROR', e); H.summary('hiring-e2e'); process.exit(2); });
