/**
 * Employee profile on phone, tablet and laptop. [grey-box][layout]
 * The close button and every header button stay inside the screen, and clicking a lifecycle step still saves. Emulator only.
 */
const H = require('./harness.cjs');
const path = require('path');

(async () => {
  H.reseed();
  const a = await H.openApp({ as: 'admin' }); const p = a.page;
  for (const [w, h] of [[390, 844], [768, 1024], [1366, 768]]) {
    await p.setViewportSize({ width: w, height: h });
    await H.go(p, '/hrms/employees', 2500);
    await p.getByText('Edit / Profile').first().click();
    await p.waitForTimeout(1200);
    const out = await p.evaluate(() => [...document.querySelectorAll('.hrms-profile-header button, .hrms-profile-header select, .hrms-life-stage')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.right > window.innerWidth + 1); })
      .map((el) => (el.textContent || el.className).trim().slice(0, 20)));
    H.check(`profile @${w}: header buttons and steps inside screen`, out.length === 0, JSON.stringify(out));
    H.check(`profile @${w}: close button visible`, await p.locator('.hrms-profile-close').isVisible());
    await p.screenshot({ path: path.join(__dirname, 'shots', `profile-${w}.png`) });
    if (w === 768) {
      await p.locator('.hrms-life-stage', { hasText: 'Confirmed' }).click();
      await p.waitForTimeout(1500);
      H.check('lifecycle click marks Confirmed current', await p.locator('.hrms-life-stage.current', { hasText: 'Confirmed' }).count() === 1);
    }
    await p.locator('.hrms-profile-close').click();
    await p.waitForTimeout(400);
    H.check(`profile @${w}: close button closes it`, (await p.locator('.hrms-profile-modal').count()) === 0);
  }
  await a.browser.close();
  process.exit(H.summary('profile-shell') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
