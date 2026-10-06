/**
 * The client's signature is on every letter, above "Authorized Signatory", in the preview AND the downloaded PDF. Emulator only.
 * Saves a screenshot of the Offer Letter's last page and of the downloaded PDF's image count for a visual check.
 */
const fs = require('fs'); const os = require('os'); const path = require('path');
const H = require('./harness.cjs');
const KINDS = ['Offer Letter', 'Appointment Letter', 'Increment Letter', 'Experience Letter', 'Relieving Letter', 'Salary Certificate', 'Code of Conduct', 'Roles & Responsibilities'];
(async () => {
  H.reseed();
  const { browser, page } = await H.openApp({ as: 'admin' });
  try {
    for (const kind of KINDS) {
      await H.go(page, '/hrms/letters', 4500);
      await page.locator('.hrms-card', { hasText: kind }).filter({ has: page.locator('button:has-text("Generate")') }).first().locator('button:has-text("Generate")').click();
      await page.waitForTimeout(900);
      const sel = page.locator('select').first();
      await sel.selectOption({ label: (await sel.locator('option').allInnerTexts()).find((o) => /Habiba/i.test(o)) });
      await page.waitForTimeout(1200);
      const g = await page.evaluate(async () => {
        const svgs = [...document.querySelectorAll('[data-testid="letter-page"]')];
        const last = svgs[svgs.length - 1];
        const sig = last.querySelector('image[href*="signature"]');
        const label = [...last.querySelectorAll('text')].find((t) => t.textContent === 'Authorized Signatory');
        const loaded = sig ? await new Promise((r) => { const i = new Image(); i.onload = () => r(i.naturalWidth); i.onerror = () => r(0); i.src = sig.getAttribute('href'); }) : 0;
        const n = (e, a) => parseFloat(e.getAttribute(a));
        return { total: svgs.reduce((a, s) => a + s.querySelectorAll('image[href*="signature"]').length, 0), loaded,
          above: sig && label ? n(sig, 'y') + n(sig, 'height') <= n(label, 'y') : false };
      });
      H.check(`${kind}: one signature image on the last page, loads, sits above "Authorized Signatory"`, g.total === 1 && g.loaded > 0 && g.above, JSON.stringify(g));
      if (kind === 'Offer Letter') {
        await page.locator('[data-testid="letter-page"]').last().screenshot({ path: path.join(os.tmpdir(), 'letter-offer-last.png') });
      }
    }
    // Downloaded PDF: Offer Letter saved, opened from History, downloaded; the PDF must carry the signature image too.
    await H.go(page, '/hrms/letters', 4500);
    await page.locator('.hrms-card', { hasText: 'Offer Letter' }).first().locator('button:has-text("Generate")').click(); await page.waitForTimeout(900);
    const sel = page.locator('select').first();
    await sel.selectOption({ label: (await sel.locator('option').allInnerTexts()).find((o) => /Habiba/i.test(o)) }); await page.waitForTimeout(1000);
    await page.locator('button:has-text("Save & Generate")').first().click(); await page.waitForTimeout(4000);
    await page.locator('button:has-text("Generated History")').click(); await page.waitForTimeout(1000);
    await page.locator('button[title="View letter"]').first().click(); await page.waitForTimeout(2500);
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.locator('button:has-text("Download PDF")').first().click()]);
    const file = path.join(os.tmpdir(), 'letter-offer-sig.pdf'); await dl.saveAs(file);
    const raw = fs.readFileSync(file, 'latin1');
    const imgs = (raw.match(/\/Subtype\s*\/Image/g) || []).length;
    H.check('downloaded PDF holds the letterhead, the signature and the stamp (3 images)', imgs >= 3, `images=${imgs} file=${file}`);
  } catch (err) { H.check('suite ran without throwing', false, err.message); }
  finally { await browser.close(); process.exit(H.summary('letters-signature') ? 0 : 1); }
})();
