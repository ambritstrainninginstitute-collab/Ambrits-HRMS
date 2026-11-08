/**
 * Salary follows the Payroll switch (Settings > User access). An HR admin given Employees but not Payroll sees the staff list
 * and profiles without any salary: no "Base Salary" column, no "Salary & Bank" section, no salary box when adding a hire.
 * The same login with Payroll switched on sees all three. Emulator only.
 */
const { doc, setDoc } = require('firebase/firestore');
const H = require('./harness.cjs');

async function signUp(creds) {
  const call = (path, body) => fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/${path}?key=x`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }).then((r) => r.json());
  const j = await call('accounts:signUp', { ...creds, returnSecureToken: true });
  if (j.localId) return j.localId;
  return (await call('accounts:signInWithPassword', { ...creds, returnSecureToken: true })).localId; // account kept from an earlier run
}

async function view(creds, modules) {
  const uid = await signUp(creds);
  await setDoc(doc(await H.db(), 'users', uid), { name: 'HR Admin', email: creds.email, role: 'restricted_admin', moduleAccess: modules });
  const { browser, page } = await H.openApp({ creds });
  try {
    await H.go(page, '/hrms/employees', 8000);
    const header = (await page.locator('thead').allInnerTexts()).join(' ');
    await page.locator('button:has-text("+ Add Employee")').first().click(); await page.waitForTimeout(800);
    const addForm = await page.locator('body').innerText();
    await page.keyboard.press('Escape'); await page.locator('button:has-text("Cancel")').first().click({ timeout: 2000 }).catch(() => {});
    await H.go(page, '/hrms/employees', 6000);
    await page.locator('tr:has-text("Habiba") button:has-text("Edit")').first().click(); await page.waitForTimeout(2000);
    const profile = await page.locator('.hrms-profile-modal').innerText().catch(() => '');
    return { listed: /Habiba/.test(await page.locator('body').innerText()), header, addForm, profile };
  } finally { await browser.close(); }
}

(async () => {
  H.reseed();
  const off = await view({ email: 'hr.nopay@ambrits.test', password: 'Hr-Test-Pass-1' }, ['employees']);
  H.check('Payroll off: the staff list still opens', off.listed);
  H.check('Payroll off: no "Base Salary" column', !/Base Salary/i.test(off.header), off.header.replace(/\s+/g, ' ').slice(0, 120));
  H.check('Payroll off: no salary box when adding a hire', !/Monthly Base Salary/i.test(off.addForm));
  H.check('Payroll off: the profile opens without "Salary & Bank"', off.profile.length > 0 && !/Salary\s*&\s*Bank|Monthly Base Salary/i.test(off.profile));

  const on = await view({ email: 'hr.withpay@ambrits.test', password: 'Hr-Test-Pass-2' }, ['employees', 'payroll']);
  H.check('Payroll on: "Base Salary" column shown', /Base Salary/i.test(on.header));
  H.check('Payroll on: salary box shown when adding a hire', /Monthly Base Salary/i.test(on.addForm));
  H.check('Payroll on: profile shows "Salary & Bank"', /Salary\s*&\s*Bank/i.test(on.profile));
  process.exit(H.summary('pay-visibility') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
