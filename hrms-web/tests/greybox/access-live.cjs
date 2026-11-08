/**
 * Section switches act live. The super admin flips a section on for an HR admin in Settings > User access and it appears in
 * the HR admin's left menu without a reload; flipped off, it vanishes again. Two real sessions. Emulator only.
 */
const { doc, setDoc } = require('firebase/firestore');
const H = require('./harness.cjs');

const HR = { email: 'hr.live@ambrits.test', password: 'Hr-Live-Pass-1' };
async function signUp(creds) {
  const call = (path) => fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/${path}?key=x`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...creds, returnSecureToken: true }),
  }).then((r) => r.json());
  return (await call('accounts:signUp')).localId || (await call('accounts:signInWithPassword')).localId;
}

(async () => {
  H.reseed();
  const uid = await signUp(HR);
  await setDoc(doc(await H.db(), 'users', uid), { name: 'Live HR', email: HR.email, role: 'restricted_admin', moduleAccess: ['employees'] });

  const hr = await H.openApp({ creds: HR });
  const adm = await H.openApp({ as: 'admin' });
  try {
    await H.go(hr.page, '/hrms/employees', 8000);
    const menu = async () => (await hr.page.locator('nav, aside').allInnerTexts()).join(' ');
    const until = async (fn, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await hr.page.waitForTimeout(500); } return false; };
    H.check('start: HR menu has Employee Management but no Payroll or Settings', /Employee/i.test(await menu()) && !/Payroll/i.test(await menu()) && !/Policy Rules|Settings/i.test(await menu()), (await menu()).replace(/\s+/g, ' ').slice(0, 140));

    await H.go(adm.page, '/hrms/settings', 7000);
    // an HR login that already has sections is listed as its own row in Settings > User access; open it
    const row = adm.page.locator(`[data-testid="access-${uid}"]`);
    await row.locator('summary').scrollIntoViewIfNeeded(); await row.locator('summary').click();
    const sw = adm.page.locator(`[data-testid="access-${uid}"] [data-testid="toggle-payroll"]`);
    await sw.waitFor({ timeout: 10000 });
    await sw.check();
    H.check('super admin switches Payroll ON -> it appears in the HR menu without a reload', await until(async () => /Payroll/i.test(await menu())));

    await sw.uncheck();
    H.check('super admin switches Payroll OFF -> it vanishes from the HR menu without a reload', await until(async () => !/Payroll/i.test(await menu())));
    H.check('the switch is saved on the login record', !((await H.readDoc('users', uid)).moduleAccess || []).includes('payroll'));
  } finally { await hr.browser.close(); await adm.browser.close(); }
  process.exit(H.summary('access-live') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
