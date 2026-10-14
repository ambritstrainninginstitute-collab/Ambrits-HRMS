/**
 * Letter status: HR picks how a letter reached the employee, the employee sees it read-only. [grey-box][regression]
 * HR Letters > Generated History has a status picker per letter (Draft / Sent by email / Sent manually); each pick is saved on
 * hrms_letters/{id} (status, sentVia, sentAt, sentBy; Draft clears the last three). Habiba's portal shows a "My Letters" card with
 * every non-Draft letter of hers and nothing else, and she cannot change or read anyone else's letter.
 * Emulator only.
 */
const { doc, setDoc, deleteDoc, getDoc, updateDoc } = require('firebase/firestore');
const { initializeApp } = require('firebase/app');
const { getAuth, connectAuthEmulator, signInWithEmailAndPassword } = require('firebase/auth');
const { initializeFirestore, connectFirestoreEmulator } = require('firebase/firestore');
const H = require('./harness.cjs');

const MINE = 'LTR-STATUS-HABIBA', OTHER = 'LTR-STATUS-SAFA';

async function employeeDb() {
  const app = initializeApp({ projectId: 'ambrits-attendance', apiKey: 'emu', appId: '1:1:web:1' }, 'greybox-letters-status');
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const fs = initializeFirestore(app, {});
  connectFirestoreEmulator(fs, '127.0.0.1', 8080);
  await signInWithEmailAndPassword(auth, H.EMPLOYEE.email, H.EMPLOYEE.password);
  return fs;
}
const code = async (p) => p.then(() => 'ok', (e) => e.code || e.message);

(async () => {
  H.reseed();
  const fs = await H.db();
  const habiba = (await H.readWhere('users', 'email', '==', H.EMPLOYEE.email))[0];
  const safa = (await H.readWhere('users', 'email', '==', 'safa@ambrits.test'))[0];
  H.check('seed has Habiba and a second employee', !!habiba && !!safa);

  const base = { createdAt: new Date(), contentData: {}, status: 'Draft' };
  await setDoc(doc(fs, 'hrms_letters', MINE), { ...base, employeeId: habiba.id, employeeName: 'Habiba', templateId: 'LT-OFF', templateName: 'Offer Letter' });
  // Safa's letter is already sent: if the portal query ever leaks, it would show in Habiba's list.
  await setDoc(doc(fs, 'hrms_letters', OTHER), { ...base, employeeId: safa.id, employeeName: 'Safa Mahveen', templateId: 'LT-INC', templateName: 'Increment Letter', status: 'Sent manually', sentVia: 'manual', sentBy: 'admin@ambrits.test' });

  const admin = await H.openApp({ as: 'admin' });
  const emp = await H.openApp({ as: 'employee' });
  const denied = [];
  emp.page.on('console', (m) => { if (/permission|insufficient/i.test(m.text()) && !/users list denied — staff list will be empty/.test(m.text())) denied.push(m.text().slice(0, 140)); });

  try {
    // ── HR side ──
    await H.go(admin.page, '/hrms/letters', 7000);
    await admin.page.locator('button:has-text("Generated History")').click(); await admin.page.waitForTimeout(2500);
    const row = admin.page.locator('tr', { hasText: 'Habiba' }).first();
    const pick = row.locator('[data-testid="letter-status"]');
    H.check('each history row has a status picker', (await admin.page.locator('[data-testid="letter-status"]').count()) >= 2);
    H.check('picker offers Draft / Sent by email / Sent manually',
      JSON.stringify(await pick.locator('option').allInnerTexts()) === JSON.stringify(['Draft', 'Sent by email', 'Sent manually']));
    H.check('a new letter starts as Draft', (await pick.inputValue()) === 'Draft');
    H.check('the old check-mark "Mark as Sent manually" button is gone', (await admin.page.locator('[title*="Mark as Sent" i]').count()) === 0);

    const choose = async (label) => { await pick.selectOption({ label }); await admin.page.waitForTimeout(2500); return H.readDoc('hrms_letters', MINE); };

    let l = await choose('Sent manually');
    H.check('Sent manually: status + sentVia saved', l.status === 'Sent manually' && l.sentVia === 'manual', `${l.status}/${l.sentVia}`);
    H.check('Sent manually: sentBy is the admin email and sentAt is set', l.sentBy === H.ADMIN.email && !!l.sentAt?.toDate, `${l.sentBy}/${!!l.sentAt}`);

    l = await choose('Sent by email');
    H.check('Sent by email: status + sentVia saved', l.status === 'Sent by email' && l.sentVia === 'email', `${l.status}/${l.sentVia}`);
    H.check('Sent by email: sentBy + sentAt set', l.sentBy === H.ADMIN.email && !!l.sentAt?.toDate);

    l = await choose('Draft');
    H.check('Draft: status back to Draft', l.status === 'Draft', l.status);
    H.check('Draft clears sentVia / sentAt / sentBy', l.sentVia == null && l.sentAt == null && l.sentBy == null, `${l.sentVia}/${l.sentAt}/${l.sentBy}`);
    H.check('Safa\'s letter was not touched', (await H.readDoc('hrms_letters', OTHER)).status === 'Sent manually');

    // ── employee side ──
    const box = emp.page.locator('[data-testid="my-letters"]');
    const reload = async () => { await H.go(emp.page, '/hrms/portal/ess', 9000); return box.innerText().catch(() => ''); };

    let txt = await reload();
    H.check('Draft: My Letters card exists but shows "No letters sent to you yet"', (await box.count()) === 1 && /No letters sent to you yet/.test(txt));
    H.check('Draft: her letter is hidden', !/Offer Letter/.test(txt) && (await emp.page.locator('[data-testid="my-letter-status"]').count()) === 0);

    await choose('Sent manually');
    txt = await reload();
    H.check('Sent manually: letter appears in My Letters', /Offer Letter/.test(txt));
    H.check('Sent manually: badge reads "Sent manually"', (await emp.page.locator('[data-testid="my-letter-status"]').allInnerTexts()).join() === 'Sent manually');

    await choose('Sent by email');
    txt = await reload();
    H.check('Sent by email: badge reads "Sent by email"', (await emp.page.locator('[data-testid="my-letter-status"]').allInnerTexts()).join() === 'Sent by email');

    H.check('she never sees another employee\'s letter', !/Increment Letter|Safa/.test(txt) && (await emp.page.locator('[data-testid="my-letter-status"]').count()) === 1);
    H.check('negative: no select / input / button inside My Letters', (await box.locator('select, input, textarea, button').count()) === 0);
    H.check('portal made no read the rules refuse', denied.length === 0, denied.slice(0, 2).join(' | '));

    // ── rules: the employee SDK cannot change a letter or read someone else's ──
    const efs = await employeeDb();
    H.check('employee can read her own letter', (await code(getDoc(doc(efs, 'hrms_letters', MINE)))) === 'ok');
    H.check('employee cannot read another employee\'s letter', (await code(getDoc(doc(efs, 'hrms_letters', OTHER)))) === 'permission-denied');
    H.check('employee cannot change her own letter status', (await code(updateDoc(doc(efs, 'hrms_letters', MINE), { status: 'Draft', sentVia: null }))) === 'permission-denied');
    H.check('...and the letter is unchanged', (await H.readDoc('hrms_letters', MINE)).status === 'Sent by email');

    H.check('No request reached the live project', admin.leaks.length === 0 && emp.leaks.length === 0, admin.leaks.concat(emp.leaks).join(' '));
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await deleteDoc(doc(fs, 'hrms_letters', MINE)).catch(() => {});
    await deleteDoc(doc(fs, 'hrms_letters', OTHER)).catch(() => {});
    await admin.browser.close(); await emp.browser.close();
  }
  process.exit(H.summary('LETTER STATUS') ? 0 : 1);
})();
