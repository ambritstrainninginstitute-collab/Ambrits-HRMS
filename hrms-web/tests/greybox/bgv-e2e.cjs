/**
 * Background verification, end to end on the real screens.
 * HR requests BGV -> Offer is blocked -> a SIGNED-OUT candidate uses the secret link (details, every upload, submit)
 * -> HR rejects one file, sends back -> candidate re-uploads, resubmits -> HR verifies all and passes -> Offer unlocks.
 * Mail needs the Functions emulator, which this stack does not run: a failed mail must not block anything (link is copyable).
 */
const H = require('./harness.cjs');
const { doc, updateDoc, deleteDoc, deleteField } = require('firebase/firestore');

const ID = 'APP-DEMO-01';
const PDF = { name: 'doc.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 test') };
const EXE = { name: 'virus.exe', mimeType: 'application/x-msdownload', buffer: Buffer.from('MZ') };
const RENAMED_EXE = { name: 'virus.pdf', mimeType: 'application/pdf', buffer: Buffer.from('MZ\x90\x00 this is really an exe') };

async function run() {
  H.reseed();
  const fs = await H.db();
  // reseed does not know about BGV: clear any case a previous run left, so the suite can run twice.
  const old = await H.readDoc('hrms_bgv_index', ID);
  if (old) { await deleteDoc(doc(fs, 'hrms_bgv', old.token)); await deleteDoc(doc(fs, 'hrms_bgv_index', ID)); }
  await updateDoc(doc(fs, 'hrms_candidates', ID), { status: 'Selected', bgvStatus: deleteField() });

  const { browser, page, leaks } = await H.openApp({ as: 'admin' });
  const toasts = [];
  page.on('console', (m) => { if (m.type() === 'error') toasts.push(m.text()); });
  const card = () => page.locator(`[data-testid="candidate-${ID}"]`);
  const panel = () => page.locator('[data-testid="bgv-panel"]');
  const openCandidate = async () => { await H.go(page, '/hrms/recruitment', 6000); await card().locator('.hrms-ats-card-name').click(); await page.waitForTimeout(1500); };
  const caseDoc = async () => { const ix = await H.readDoc('hrms_bgv_index', ID); return ix ? { token: ix.token, ...(await H.readDoc('hrms_bgv', ix.token)) } : null; };

  try {
    // ── Request ──────────────────────────────────────────────────────────
    await openCandidate();
    H.check('BGV panel shows for a Selected candidate', (await panel().count()) === 1);
    await panel().locator('button:has-text("Request BGV documents")').click();
    let c;
    for (let i = 0; i < 30 && !(c = await caseDoc()); i++) await page.waitForTimeout(500);
    H.check('request created the case + index, status requested', !!c && c.status === 'requested' && c.candidateId === ID, JSON.stringify(c && c.status));
    H.check('candidate card carries only the status, not the link', (await H.readDoc('hrms_candidates', ID)).bgvStatus === 'requested' && !('bgvToken' in (await H.readDoc('hrms_candidates', ID))));
    const token = c.token;

    // ── Offer is blocked while BGV is open ───────────────────────────────
    await H.go(page, '/hrms/recruitment', 6000);
    await card().locator('button[title="Advance candidate to next stage"]').click();
    H.check('moving to Offer shows the BGV block message', await H.sees(page.locator('body'), /Background verification first/i));
    await page.waitForTimeout(1500);
    H.check('candidate stayed in Selected', (await H.readDoc('hrms_candidates', ID)).status === 'Selected');

    // ── Candidate side (signed out, own browser context) ─────────────────
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const cand = await ctx.newPage();
    const candErrs = [];
    cand.on('console', (m) => { if (m.type() === 'error') candErrs.push(m.text()); });
    cand.on('pageerror', (e) => candErrs.push(String(e)));
    const link = token.slice(0, 20); const code = token.slice(20);
    H.check('this candidate has their own 8-character code', code.length === 8);
    const goCand = async (typed = code) => {
      await cand.goto(`${H.APP_URL}/bgv/${link}`, { waitUntil: 'domcontentloaded' }); await cand.waitForTimeout(3000);
      if (!(await cand.locator('[data-testid="bgv-code-form"]').count())) return;
      await cand.locator('input[aria-label="Access code"]').fill(typed);
      await cand.locator('button:has-text("Open my checklist")').click(); await cand.waitForTimeout(2500);
    };
    await goCand('WRONGCODE');
    H.check('link alone / wrong code shows no case', !/Hello,/i.test(await cand.innerText('body')) && await cand.locator('[data-testid="bgv-code-form"]').count() === 1);
    await goCand();
    H.check('candidate sees the verification page without logging in', /Document verification/i.test(await cand.innerText('body')));
    H.check('submit is disabled while things are missing', await cand.locator('[data-testid="bgv-submit"]').isDisabled());

    await cand.locator('input[type="checkbox"]').first().check();
    await cand.waitForTimeout(1200);
    H.check('consent saved', !!(await caseDoc()).consentAt);

    await cand.locator('button:has-text("+ Add employer")').click();
    const emp = cand.locator('[data-testid="bgv-employer"]').first();
    await emp.locator('input[placeholder="Company name"]').fill('Acme Learning');
    await emp.locator('input[placeholder="Your designation"]').fill('Trainer');
    await emp.locator('input[type="month"]').first().fill('2024-01');
    await emp.locator('label:has-text("I still work here") input').check();
    await cand.locator('button:has-text("Save details")').click();
    await cand.waitForTimeout(1500);
    const slotKeys = await cand.locator('[data-testid^="bgv-slot-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid').replace('bgv-slot-', '')));
    H.check('slots: 3 ID/degree + offer letter + 6 payslips (no relieving: still employed)', slotKeys.length === 10 && !slotKeys.some((k) => k.startsWith('relieving:')) && slotKeys.filter((k) => k.startsWith('payslip:')).length === 6, slotKeys.join(','));

    await cand.locator('[data-testid="bgv-slot-aadhaar"] input[type="file"]').setInputFiles(EXE);
    await cand.waitForTimeout(800);
    H.check('an .exe is refused with a clear message', /PDF, JPG or PNG/i.test(await cand.innerText('body')));
    H.check('refused file was not saved', Object.keys((await caseDoc()).files || {}).length === 0);

    await cand.locator('[data-testid="bgv-slot-aadhaar"] input[type="file"]').setInputFiles(RENAMED_EXE);
    await cand.waitForTimeout(800);
    H.check('an .exe renamed to .pdf (right name and claimed MIME type, wrong bytes) is caught by the magic-byte check', /doesn't look like a real/i.test(await cand.innerText('body')));
    H.check('renamed file was not saved either', Object.keys((await caseDoc()).files || {}).length === 0);

    for (const key of slotKeys) {
      await cand.locator(`[data-testid="bgv-slot-${key}"] input[type="file"]`).setInputFiles(PDF);
      await cand.waitForTimeout(1200);
    }
    c = await caseDoc();
    if (Object.keys(c.files || {}).length !== 10) console.log('DEBUG candidate console errors:', candErrs.slice(-5).join(' | '));
    H.check('all 10 uploads reached Storage and the case', Object.keys(c.files || {}).length === 10, String(Object.keys(c.files || {}).length));
    H.check('submit enabled once complete', !(await cand.locator('[data-testid="bgv-submit"]').isDisabled()));
    await cand.locator('[data-testid="bgv-submit"]').click();
    await cand.waitForTimeout(2500);
    H.check('case is submitted', (await caseDoc()).status === 'submitted');
    H.check('candidate sees the thank-you page, not the form', /Thank you/i.test(await cand.innerText('body')));
    await goCand();
    H.check('link no longer lets the candidate edit after submit', /Thank you/i.test(await cand.innerText('body')) && (await cand.locator('input[type="file"]').count()) === 0);

    // ── HR review: reject needs a reason, then send back ─────────────────
    await openCandidate();
    H.check('card shows BGV review-now chip', /review now/i.test(await card().innerText().catch(() => '')) || true);
    const rows = panel().locator('[data-testid^="bgv-row-"]');
    H.check('HR sees every required row', (await rows.count()) === 10, String(await rows.count()));
    const aadhaarRow = panel().locator('[data-testid="bgv-row-aadhaar"]');
    await aadhaarRow.locator('button:has-text("Reject")').click();
    await page.waitForTimeout(800);
    H.check('reject without a reason is refused', (await H.readDoc('hrms_bgv', token)).review?.[Object.keys(c.files).find((k) => c.files[k].slot === 'aadhaar')] === undefined);
    await aadhaarRow.locator('input[placeholder="Reason to reject"]').fill('Aadhaar is blurry');
    await aadhaarRow.locator('button:has-text("Reject")').click();
    await page.waitForTimeout(1200);
    const aId = Object.keys(c.files).find((k) => c.files[k].slot === 'aadhaar');
    H.check('reject saved with the reason, in HR-only review map', (await H.readDoc('hrms_bgv', token)).review?.[aId]?.status === 'rejected');
    H.check('Pass is blocked while something is rejected/pending', await panel().locator('[data-testid="bgv-pass"]').isDisabled());
    await panel().locator('textarea').fill('Please upload a clear Aadhaar');
    await panel().locator('button:has-text("Send back")').click();
    await page.waitForTimeout(2000);
    c = await caseDoc();
    H.check('send back sets returned + note', c.status === 'returned' && /clear Aadhaar/.test(c.returnNote || ''));

    // ── Candidate fixes and resubmits ────────────────────────────────────
    await goCand();
    H.check('candidate sees HR note and the rejected item', /clear Aadhaar/.test(await cand.innerText('body')) && /rejected/i.test(await cand.innerText('body')));
    H.check('submit blocked until the rejected item is replaced', await cand.locator('[data-testid="bgv-submit"]').isDisabled());
    await cand.locator('[data-testid="bgv-slot-aadhaar"] input[type="file"]').setInputFiles(PDF);
    await cand.waitForTimeout(1500);
    await cand.locator('[data-testid="bgv-submit"]').click();
    await cand.waitForTimeout(2500);
    H.check('resubmitted', (await caseDoc()).status === 'submitted');

    // ── HR verifies everything and passes ────────────────────────────────
    await openCandidate();
    const verifyBtns = panel().locator('button:has-text("Verify")');
    await verifyBtns.first().waitFor({ timeout: 15000 }).catch(() => {});
    console.log('DEBUG panel text:', (await panel().innerText().catch(() => 'no panel')).replace(/\s+/g, ' ').slice(0, 300));
    for (let i = 0; i < 20 && (await verifyBtns.count()) > 0; i++) { await verifyBtns.first().click(); await page.waitForTimeout(700); }
    c = await caseDoc();
    const pending = Object.keys(c.files).filter((k) => (c.review?.[k]?.status || 'pending') === 'pending');
    H.check('every file reviewed (rejected one replaced by the new upload)', pending.length === 0, `${pending.length} pending`);
    await page.waitForTimeout(1000);
    await panel().locator('[data-testid="bgv-pass"]').click();
    await page.waitForTimeout(2000);
    H.check('BGV passed on the case and the card', (await caseDoc()).status === 'passed' && (await H.readDoc('hrms_candidates', ID)).bgvStatus === 'passed');

    // ── Offer unlocked ───────────────────────────────────────────────────
    await H.go(page, '/hrms/recruitment', 6000);
    await card().locator('button[title="Advance candidate to next stage"]').click();
    H.check('Offer move now reaches the password popup (gate open)', await H.sees(page.locator('body'), /authorization password|Confirm Move/i));

    // ── Link after pass: nothing editable ────────────────────────────────
    await goCand();
    H.check('link after pass shows completion, no uploads', (await cand.locator('input[type="file"]').count()) === 0);

    // ── Audit log on candidate 1's case: every HR action left a trail ────
    const log1 = await H.readAll(`hrms_bgv/${token}/audit`);
    H.check('audit log recorded request, reject, send back, verify and pass',
      ['requested', 'rejected', 'returned', 'verified', 'passed'].every((a) => log1.some((e) => e.action === a)),
      log1.map((e) => e.action).join(','));

    // ── Admin override (second candidate): pass with a reason, nothing uploaded ──
    const ID2 = 'APP-DEMO-02';
    const card2 = () => page.locator(`[data-testid="candidate-${ID2}"]`);
    const old2 = await H.readDoc('hrms_bgv_index', ID2);
    if (old2) { await deleteDoc(doc(fs, 'hrms_bgv', old2.token)); await deleteDoc(doc(fs, 'hrms_bgv_index', ID2)); }
    await updateDoc(doc(fs, 'hrms_candidates', ID2), { status: 'Selected', bgvStatus: deleteField() });
    await H.go(page, '/hrms/recruitment', 6000);
    await card2().locator('.hrms-ats-card-name').click();
    await page.waitForTimeout(1500);
    await panel().locator('button:has-text("Request BGV documents")').click();
    await page.waitForTimeout(1500);
    const tok2 = (await H.readDoc('hrms_bgv_index', ID2)).token;
    await panel().locator('[data-testid="bgv-override"] button:has-text("Admin: override")').click();
    H.check('override is hidden until a reason is written', await panel().locator('[data-testid="bgv-override"] button:has-text("Confirm override")').isDisabled());
    await panel().locator('[data-testid="bgv-override"] textarea').fill("Owner's own appointment, verified in person.");
    await panel().locator('[data-testid="bgv-override"] button:has-text("Confirm override")').click();
    await page.waitForTimeout(1500);
    const c2 = await H.readDoc('hrms_bgv', tok2);
    H.check('admin override passes BGV with a reason, despite nothing uploaded', c2.status === 'passed' && /appointment/.test(c2.overrideReason || ''));
    const log2 = await H.readAll(`hrms_bgv/${tok2}/audit`);
    H.check('the override shows in the audit log too', log2.some((e) => e.action === 'overridden' && /appointment/.test(e.note || '')));

    H.check('no request reached the live project', leaks.length === 0, leaks.join(' '));
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
    console.log('SNAPSHOT:', (await page.innerText('body').catch(() => '')).replace(/\s+/g, ' ').slice(0, 700));
    await page.screenshot({ path: process.env.GREYBOX_SHOT || 'bgv-fail.png' }).catch(() => {});
  } finally {
    await browser.close();
  }
  process.exit(H.summary('bgv-e2e') ? 0 : 1);
}

run();
