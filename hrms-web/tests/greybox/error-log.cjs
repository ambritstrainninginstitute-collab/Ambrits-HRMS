/** Real browser: errors land in clientErrors, capped and clean; the page survives; the super admin sees them in Settings. */
const H = require('./harness.cjs');
(async () => {
  H.reseed();
  const { browser, page } = await H.openApp({ as: 'admin' });
  await H.go(page, '/hrms/settings', 5000);
  await page.evaluate(() => {
    const later = (fn) => setTimeout(fn, 0);
    later(() => { throw new Error('greybox-one password=hunter2 salary=45000'); });
    later(() => { throw new Error('greybox-one password=hunter2 salary=45000'); }); // a repeat
    later(() => Promise.reject(new Error('greybox-two')));
    later(() => Promise.reject({ password: 'hunter2', email: 'a@b.com' }));
    for (const n of ['three', 'four', 'five', 'six', 'seven']) later(() => { throw new Error(`greybox-${n}`); });
  });
  await page.waitForTimeout(3000);

  const logged = await H.readAll('clientErrors');
  H.check('at most five records a page', logged.length === 5, String(logged.length));
  const text = JSON.stringify(logged);
  H.check('no password, salary figure or form content', !/hunter2|45000|a@b\.com/.test(text));
  H.check('a repeat is written once', logged.filter((r) => r.message.includes('greybox-one')).length === 1);
  H.check('route, uid, role and time present', logged.every((r) => r.route.startsWith('/hrms') && r.uid && r.role === 'admin' && r.at));
  H.check('the page is still alive', !/Something went wrong|Encountered an Issue/.test(await page.innerText('body')));

  await H.go(page, '/hrms/settings', 5000);
  const list = page.locator('[data-testid="client-error-log"]');
  H.check('super admin sees the list in Settings', (await list.locator('tbody tr').count()) === 5);
  H.check('the list is read-only', (await list.locator('button, input').count()) === 0);
  await browser.close();
  process.exit(H.summary('error-log') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
