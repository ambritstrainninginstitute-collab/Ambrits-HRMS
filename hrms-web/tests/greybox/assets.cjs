/**
 * Assets — register, change condition, transfer custodian. Every action is
 * read back from hrms_assets, including the history trail, because the
 * offboarding asset-return step trusts `assignedTo` from this register.
 */
const H = require('./harness.cjs');

const NAME = `Greybox Laptop ${Date.now()}`;
const byName = async () => (await H.readAll('hrms_assets')).filter((a) => a.name === NAME);

async function run() {
  H.reseed();
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });

  try {
    await H.go(page, '/hrms/assets', 8000);
    await page.click('button:has-text("Register")');
    await page.waitForTimeout(1000);
    const form = page.locator('form', { has: page.locator('button:has-text("Register Asset")') });
    await form.locator('input[name="name"]').fill(NAME);
    await form.locator('input[name="serialNumber"]').fill('SN-GB-1');
    await form.locator('input[name="purchaseDate"]').fill('2026-09-01');
    await form.locator('input[name="purchaseValue"]').fill('55000');
    await form.locator('input[name="location"]').fill('Main Campus');
    await form.locator('select[name="assignedTo"]').selectOption({ label: 'Habiba' }).catch(async () => {
      const opt = await form.locator('select[name="assignedTo"] option', { hasText: 'Habiba' }).first().getAttribute('value');
      await form.locator('select[name="assignedTo"]').selectOption(opt);
    });
    await form.locator('button:has-text("Register Asset")').click();
    await page.waitForTimeout(4000);

    let rows = await byName();
    H.check('asset persisted once', rows.length === 1, `found ${rows.length}`);
    const a = rows[0] || {};
    H.check('value stored as a number', a.purchaseValue === 55000, String(a.purchaseValue));
    H.check('custodian stored', !!a.assignedTo, String(a.assignedTo));
    H.check('registration logged in history', (a.history || [])[0]?.action === 'Registered');

    // ── Condition ─────────────────────────────────────────────────────────
    const row = page.locator('tr', { hasText: NAME });
    await row.locator('select').selectOption('Under Maintenance');
    await page.waitForTimeout(3000);
    let now = (await byName())[0] || {};
    H.check('condition change persisted', now.condition === 'Under Maintenance', now.condition);
    H.check('condition change logged', (now.history || []).some((h) => h.action === 'Condition Changed'));

    // ── Transfer ──────────────────────────────────────────────────────────
    await row.locator('button[title="Transfer Custodian"]').click();
    await page.waitForTimeout(1000);
    const tForm = page.locator('form', { has: page.locator('button:has-text("Transfer Asset")') });
    const target = await tForm.locator('select option', { hasText: 'Safa' }).first().getAttribute('value');
    await tForm.locator('select').selectOption(target);
    await tForm.locator('textarea').fill('Moved to trainer room');
    await tForm.locator('button:has-text("Transfer Asset")').click();
    await page.waitForTimeout(3000);
    now = (await byName())[0] || {};
    H.check('transfer persisted', now.assignedTo === target && target !== a.assignedTo, `${a.assignedTo} → ${now.assignedTo}`);
    H.check('transfer logged', (now.history || []).some((h) => h.action === 'Transferred' && /Safa/.test(h.details)));

    // ── Survives reload on screen ─────────────────────────────────────────
    await H.go(page, '/hrms/assets', 7000);
    const text = await page.locator('tr', { hasText: NAME }).innerText();
    H.check('custodian shown after reload', /Safa/.test(text), text);
    H.check('no placeholder features shown', !(await page.innerText('body')).includes('Placeholder'));

    // ── Offboarding picks it up, return frees it ──────────────────────────
    await H.go(page, '/hrms/offboarding', 6000);
    await page.click('button:has-text("Start Exit")');
    await page.waitForTimeout(1000);
    const ex = page.locator('.hrms-modal-overlay');
    const safa = await ex.locator('label:has-text("Employee") option', { hasText: 'Safa' }).first().getAttribute('value');
    await ex.locator('label:has-text("Employee") select').selectOption(safa);
    await ex.locator('button:has-text("Start exit")').click();
    await page.waitForTimeout(4000);
    const exit = (await H.readAll('hrms_offboarding')).find((c) => /Safa/.test(c.employeeName)) || {};
    H.check('exit case lists the leaver\'s asset', (exit.assets || []).some((x) => x.item === NAME), JSON.stringify(exit.assets));

    await page.locator('tr', { hasText: NAME }).locator('button:has-text("Mark Returned")').click();
    await page.waitForTimeout(3500);
    now = (await byName())[0] || {};
    H.check('returned asset freed in the register', !now.assignedTo, String(now.assignedTo));

    H.check('no request reached the live project', leaks.length === 0, leaks.join(' '));
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await browser.close();
  }
  process.exit(H.summary('assets') ? 0 : 1);
}

run();
