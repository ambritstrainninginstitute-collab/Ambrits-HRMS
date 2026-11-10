/**
 * Settings > User access: a manager login can be created and then deleted. [grey-box]
 * Employees never get the Delete button (it would orphan their staff record). Emulator only.
 */
const H = require('./harness.cjs');

(async () => {
  H.reseed();
  const a = await H.openApp({ as: 'admin' }); const p = a.page;
  p.on('dialog', (d) => d.accept());
  await p.setViewportSize({ width: 390, height: 844 });
  await H.go(p, '/hrms/settings', 2500);
  const card = p.locator('[data-testid="user-access"]');
  const email = `mgr${Date.now()}@ambrits.test`;
  await card.getByLabel('Full name').fill('Temp Manager');
  await card.getByLabel('Login email').fill(email);
  await card.getByLabel('Password').fill('Passw0rd!x');
  await card.getByRole('button', { name: 'Create login' }).click();
  await p.waitForTimeout(3000);
  let made = (await H.readAll('users')).find((u) => u.email === email);
  H.check('login created', !!made, email);
  if (made) {
    const row = card.locator(`[data-testid="access-${made.id}"]`);
    await row.locator('summary').click();
    const box = await row.boundingBox();
    H.check('row inside a 390px screen', !!box && box.x >= 0 && box.x + box.width <= 391, JSON.stringify(box));
    await row.locator(`[data-testid="delete-login-${made.id}"]`).click();
    await p.waitForTimeout(2000);
    H.check('login record gone', !(await H.readAll('users')).some((u) => u.email === email));
    H.check('row gone', (await row.count()) === 0);
  }
  await card.locator('[data-testid="access-pick"]').selectOption({ index: 1 });
  await p.waitForTimeout(500);
  const open = card.locator('details[open]');
  H.check('an employee row is open', (await open.count()) === 1);
  H.check('no Delete button on the employee row', (await open.locator('[data-testid^="delete-login-"]').count()) === 0);
  await a.browser.close();
  process.exit(H.summary('access-delete') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
