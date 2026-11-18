/** Needs the Functions emulator (see hiring-e2e.cjs). Real Mark Paid with a screenshot, paid history, then every section as a one-section login. */
const path = require('path');
const H = require('./harness.cjs');
const { doc, setDoc } = require('firebase/firestore');
const { getApp } = require('firebase/app');
const { getFunctions, connectFunctionsEmulator, httpsCallable } = require('firebase/functions');

const PW = 'Pay-Pass-E2e-9';
const SEC = { email: 'section@ambrits.test', password: 'TestSec123!' };
const SECTIONS = ['dashboard', 'hrdashboard', 'attendance', 'shifts', 'leave', 'employees', 'organization', 'payroll', 'expenses', 'recruitment', 'onboarding', 'offboarding', 'documents', 'letters', 'helpdesk', 'assets', 'reports', 'settings'];
const AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts';
const uidOf = async () => {
  const post = (u) => fetch(`${AUTH}:${u}?key=x`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...SEC, returnSecureToken: false }) }).then((r) => r.json());
  return (await post('signUp')).localId || (await post('signInWithPassword')).localId;
};

(async () => {
  H.reseed();
  const fs = await H.db();
  const fns = getFunctions(getApp('greybox')); connectFunctionsEmulator(fns, '127.0.0.1', 5001);
  await httpsCallable(fns, 'setPayrollPassword')({ newPassword: PW });
  await setDoc(doc(fs, 'hrms_payroll', 'pay-AMB-001'), { employeeId: 'AMB-001', cycle: 'Current Cycle', status: 'Approved' }, { merge: true });

  const { browser, page } = await H.openApp({ as: 'admin' });
  page.on('console', (c) => { if (/Failed to mark|storage|Storage/.test(c.text())) console.log('CON', c.text().slice(0, 400)); });
  await H.go(page, '/hrms/payroll/payment', 9000);
  await page.locator('tr', { hasText: 'Habiba' }).getByRole('button', { name: 'Mark as Paid' }).first().click({ timeout: 10000 }); // every unpaid salary is listed now, not only approved ones
  await page.locator('[data-testid="pay-mode-upi"]').check();
  await page.fill('[data-testid="pay-password"]', PW);
  await page.click('[data-testid="pay-confirm"]');
  H.check('UPI without screenshot refused', /screenshot/i.test(await page.locator('[data-testid="pay-dialog"]').innerText()));
  await page.setInputFiles('[data-testid="pay-proof"]', { name: 'gpay.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64') });
  await page.fill('[data-testid="pay-password"]', 'wrong-pass-1');
  await page.click('[data-testid="pay-confirm"]');
  await page.waitForSelector('text=Incorrect payroll password', { timeout: 30000 }).catch(() => {});
  H.check('wrong payroll password refused by the server', /Incorrect payroll password/.test(await page.locator('[data-testid="pay-dialog"]').innerText()));
  await page.fill('[data-testid="pay-password"]', PW);
  await page.click('[data-testid="pay-confirm"]');
  await page.waitForSelector('[data-testid="pay-dialog"]', { state: 'detached', timeout: 40000 }).catch(() => {});
  console.log('DIALOG', await page.locator('[role="alert"]').allInnerTexts());
  const slips = await H.readWhere('hrms_payslips', 'employeeId', '==', 'AMB-001');
  const slip = slips[0];
  H.check('payslip stored with UPI and the screenshot path', slip && slip.payMethod === 'UPI' && /^hrms_payment_proofs\//.test(slip.paymentProof?.path || ''), JSON.stringify(slip?.paymentProof || null));

  await H.go(page, '/hrms/payroll/history', 6000);
  await page.locator('[data-testid="paid-row"]').filter({ hasText: 'AMB-001' }).filter({ hasText: 'Screenshot' }).first().click(); // reseed keeps payslips from earlier suites, so the first row can be someone else's
  await page.waitForSelector('[data-testid="paid-detail"] img', { timeout: 15000 }).catch(() => {});
  const loaded = await page.locator('[data-testid="paid-detail"] img').evaluate((i) => new Promise((r) => { if (i.complete) r(i.naturalWidth > 0); else { i.onload = () => r(true); i.onerror = () => r(false); } })).catch(() => false);
  H.check('Paid History shows the real screenshot', loaded, loaded ? '' : (await page.locator('[data-testid="paid-detail"]').innerText().catch(() => 'no popup')).slice(0, 300) + ' src=' + (await page.locator('[data-testid="paid-detail"] img').getAttribute('src', { timeout: 2000 }).catch(() => 'none')) + ' rows=' + (await page.locator('[data-testid="paid-row"]').allInnerTexts()).join(' / ').slice(0, 300));
  await browser.close();

  const uid = await uidOf();
  for (const m of SECTIONS.filter((k) => !process.env.ONLY || process.env.ONLY.split(',').includes(k))) {
    await setDoc(doc(fs, 'users', uid), { name: 'Section Login', email: SEC.email, role: 'restricted_admin', moduleAccess: [m], employeeId: uid.slice(0, 8).toUpperCase() });
    const s = await H.openApp({ creds: SEC });
    const bad = [];
    s.page.on('console', (c) => { const t = c.text(); if (/permission|insufficient/i.test(t) && !/users list denied|aimsData unavailable/.test(t)) bad.push(t.slice(0, 120)); });
    s.page.on('pageerror', (e) => bad.push(`crash ${e.message.slice(0, 100)}`));
    await H.go(s.page, `/hrms/${m}`, 6000);
    // reports once counted nav=0 after the fixed settle; cause not reproduced (6/6 fine with every CPU core loaded). The wait only absorbs slowness: a sidebar that stays empty still fails, and the detail prints the screen.
    await s.page.waitForSelector('.hrms-nav button', { timeout: 30000 }).catch(() => {});
    const nav = await s.page.locator('.hrms-nav button').count();
    H.check(`${m}: opens alone, one sidebar item, nothing refused`, s.page.url().includes(`/hrms/${m}`) && nav === 1 && bad.length === 0, bad.slice(0, 2).join(' | ') || `nav=${nav}${nav === 1 ? '' : ` url=${s.page.url()} screen=${JSON.stringify((await s.page.innerText('body').catch(() => '')).slice(0, 120))}`}`);
    await s.browser.close();
  }
  process.exit(H.summary('pay-and-sections') ? 0 : 1);
})().catch((e) => { console.error('SUITE ERROR', e.message); H.summary('pay-and-sections'); process.exit(2); });
