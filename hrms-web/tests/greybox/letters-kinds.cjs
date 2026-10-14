/**
 * Every letter type renders its preview with the shared page layout. [black-box][regression]
 * Opens each of the 8 templates for Habiba and checks the preview: at least one page, letterhead on each page, text never below
 * the 250 mm footer limit, exactly one signature and one stamp. Also: no script errors, and the generator fits a phone screen.
 * Emulator only.
 */
const H = require('./harness.cjs');

const KINDS = ['Offer Letter', 'Appointment Letter', 'Increment Letter', 'Experience Letter', 'Relieving Letter', 'Salary Certificate', 'Code of Conduct', 'Roles & Responsibilities'];

(async () => {
  H.reseed();
  const { browser, page } = await H.openApp({ as: 'admin' });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message.slice(0, 120)));
  try {
    for (const kind of KINDS) {
      await H.go(page, '/hrms/letters', 4500);
      await page.locator('.hrms-card', { hasText: kind }).filter({ has: page.locator('button:has-text("Generate")') }).first().locator('button:has-text("Generate")').click();
      await page.waitForTimeout(1000);
      const sel = page.locator('select').first();
      await sel.selectOption({ label: (await sel.locator('option').allInnerTexts()).find((o) => /Habiba/i.test(o)) });
      await page.waitForTimeout(1200);
      const g = await page.evaluate(() => {
        const svgs = [...document.querySelectorAll('[data-testid="letter-page"]')];
        const n = (e, a) => parseFloat(e.getAttribute(a));
        return { pages: svgs.length, head: svgs.every((s) => s.querySelectorAll('image[href*="letterhead"]').length === 1),
          maxY: Math.max(0, ...svgs.flatMap((s) => [...s.querySelectorAll('text')].map((t) => n(t, 'y')))),
          sig: svgs.flatMap((s) => [...s.querySelectorAll('text')]).filter((t) => t.textContent === 'Authorized Signatory').length,
          stamp: svgs.flatMap((s) => [...s.querySelectorAll('image[href*="stamp"]')]).length,
          dear: svgs.flatMap((s) => [...s.querySelectorAll('text')]).some((t) => /Habiba/.test(t.textContent)) };
      });
      H.check(`${kind}: preview has the letterhead, one signature, one stamp, nothing below the footer limit`, g.pages >= 1 && g.head && g.sig === 1 && g.stamp === 1 && g.maxY <= 250 && g.dear, JSON.stringify(g));
    }
    H.check('no script errors while opening all 8 letters', errs.length === 0, errs.join(' | '));

    // phone: the generator and the preview fit a 390 px screen
    await page.setViewportSize({ width: 390, height: 844 });
    await H.go(page, '/hrms/letters', 4500);
    await page.locator('.hrms-card', { hasText: 'Code of Conduct' }).first().locator('button:has-text("Generate")').click(); await page.waitForTimeout(1000);
    const sel = page.locator('select').first();
    await sel.selectOption({ label: (await sel.locator('option').allInnerTexts()).find((o) => /Habiba/i.test(o)) }); await page.waitForTimeout(1500);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const svgW = await page.evaluate(() => Math.round(document.querySelector('[data-testid="letter-page"]').getBoundingClientRect().width));
    H.check('phone: the letter generator does not scroll sideways', over <= 1, `overflow=${over}px`);
    H.check('phone: the letter page is drawn at a readable width inside the screen', svgW > 200 && svgW <= 390, `width=${svgW}px`);
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await browser.close();
    process.exit(H.summary('letters-kinds') ? 0 : 1);
  }
})();
