/**
 * A long letter runs onto new pages and the signature + stamp never touch the footer. [black-box][grey-box][regression]
 * HR pastes a long body into a Code of Conduct. Checks BOTH what HR sees (live preview, then the letter in History) and
 * the downloaded PDF, which are drawn from the same layout:
 *  - more than one page, in the preview and in the PDF, and the same number of pages in both
 *  - every line of text ends above the footer limit (250 mm); one signature, one stamp, both on the LAST page, above the footer
 * Emulator only.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const H = require('./harness.cjs');

const PARA = 'You are expected to conduct yourself with professionalism, integrity and respect at all times, to keep company information confidential, to follow the working hours that apply to your role, and to report any hazard or concern to your manager without delay.';
const BODY = ['Dear Habiba,', ...Array.from({ length: 28 }, (_, i) => `${i + 1}. ${PARA}`)].join('\n\n');

(async () => {
  H.reseed();
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });
  try {
    await H.go(page, '/hrms/letters', 8000);
    await page.locator('.hrms-card', { hasText: 'Code of Conduct' }).first().locator('button:has-text("Generate")').click();
    await page.waitForTimeout(1500);
    const sel = page.locator('select').first();
    const habiba = (await sel.locator('option').allInnerTexts()).find((o) => /Habiba/i.test(o));
    await sel.selectOption({ label: habiba }); await page.waitForTimeout(800);
    await page.locator('textarea.hrms-cell-input').fill(BODY); await page.waitForTimeout(1500);

    const pages = page.locator('[data-testid="letter-page"]');
    const livePages = await pages.count();
    H.check('live preview: the long text runs onto more than one page', livePages >= 2, `pages=${livePages}`);

    await page.locator('button:has-text("Save & Generate")').first().click(); await page.waitForTimeout(4000);
    await page.locator('button:has-text("Generated History")').click(); await page.waitForTimeout(1000);
    await page.locator('button[title="View letter"]').first().click(); await page.waitForTimeout(2500);

    const geo = await page.evaluate(() => {
      const svgs = [...document.querySelectorAll('[data-testid="letter-page"]')];
      const num = (e, a) => parseFloat(e.getAttribute(a));
      const info = svgs.map((s) => ({
        maxY: Math.max(0, ...[...s.querySelectorAll('text')].map((t) => num(t, 'y'))),
        sig: [...s.querySelectorAll('text')].filter((t) => t.textContent === 'Authorized Signatory').length,
        stamp: [...s.querySelectorAll('image[href*="stamp"]')].map((i) => num(i, 'y') + num(i, 'height')),
        head: s.querySelectorAll('image[href*="letterhead"]').length,
        texts: s.querySelectorAll('text').length,
      }));
      return info;
    });
    const n = geo.length;
    H.check('letter in History: more than one page too', n >= 2, `pages=${n}`);
    H.check('every page carries the letterhead', geo.every((g) => g.head === 1));
    H.check('no text goes below the 250 mm limit (the footer band starts at about 268 mm)', geo.every((g) => g.maxY <= 250), JSON.stringify(geo.map((g) => g.maxY)));
    H.check('exactly one signature, and it is on the last page', geo.reduce((a, g) => a + g.sig, 0) === 1 && geo[n - 1].sig === 1);
    H.check('exactly one stamp, on the last page, ending above the footer', geo.reduce((a, g) => a + g.stamp.length, 0) === 1 && geo[n - 1].stamp.length === 1 && geo[n - 1].stamp[0] <= 249, JSON.stringify(geo.map((g) => g.stamp)));

    H.check('the last page is not a signature on its own (it keeps closing lines of the text)', geo[n - 1].texts > 3, `texts on last page=${geo[n - 1].texts}`);

    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.locator('button:has-text("Download PDF")').first().click()]);
    const file = path.join(os.tmpdir(), `letters-long-${Date.now()}.pdf`); await dl.saveAs(file);
    const raw = fs.readFileSync(file).toString('latin1');
    const pdfPages = (raw.match(/\/Type\s*\/Page(?![s])/g) || []).length;
    H.check('the downloaded PDF has the same number of pages as the preview', pdfPages === n, `pdf=${pdfPages} preview=${n}`);
    H.check('the PDF has the signature once', (raw.match(/\(Authorized Signatory\)/g) || []).length === 1);
    fs.unlinkSync(file);
    H.check('No request reached the live project', leaks.length === 0, leaks.join(' '));
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await browser.close();
    process.exit(H.summary('letters-long') ? 0 : 1);
  }
})();
