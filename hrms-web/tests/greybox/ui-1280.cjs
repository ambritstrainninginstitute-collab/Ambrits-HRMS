/** At 1280 wide: the interview form's date and time show in full; the header subtitle and cycle labels say true things. */
const H = require('./harness.cjs');
(async () => {
  H.reseed();
  const { browser, page } = await H.openApp({ as: 'admin' });
  await page.setViewportSize({ width: 1280, height: 800 });
  await H.go(page, '/hrms/recruitment', 5000);
  H.check('no "Production Isolated Portal" subtitle', !/Production Isolated/.test(await page.innerText('body')));

  await page.getByText(/Interviews?/).first().click({ timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const date = page.locator('.hrms-apply-form input[type="date"]').first();
  const time = page.locator('.hrms-apply-form input[type="time"]').first();
  await date.waitFor({ timeout: 10000 });
  await date.fill('2026-12-25');
  await time.fill('11:30');
  // Width the same input takes when nothing constrains it: less than that means its value is clipped.
  const fits = (loc) => loc.evaluate((el) => {
    const probe = el.cloneNode();
    probe.value = el.value;
    probe.style.cssText = 'position:absolute;visibility:hidden;width:auto;min-width:0;max-width:none';
    document.body.append(probe);
    const need = probe.getBoundingClientRect().width;
    probe.remove();
    return { have: el.getBoundingClientRect().width, need };
  });
  const d = await fits(date); const t = await fits(time);
  H.check('date is not cut off', d.have >= d.need, JSON.stringify(d));
  H.check('time is not cut off', t.have >= t.need, JSON.stringify(t));
  await page.locator('.hrms-apply-form').first().screenshot({ path: process.env.SHOT || 'ui-1280.png' }).catch(() => {});

  await H.go(page, '/hrms/payroll', 6000);
  H.check('payroll does not call the cycle 30 days', !/30-Day/.test(await page.innerText('body')));
  await browser.close();
  process.exit(H.summary('ui-1280') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
