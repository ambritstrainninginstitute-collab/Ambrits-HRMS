/**
 * HR Letters — grey box integration test.
 * Gallery cards are .hrms-card. Generator is a full-panel (not a modal overlay).
 * Employee select uses emp.id (Firestore doc id), not employeeId field.
 * "Save & Generate" button is disabled until an employee is selected.
 */
const H = require('./harness.cjs');

async function run() {
  H.reseed();
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });

  try {
    await H.go(page, '/hrms/letters', 8000);

    // 1. Click Generate on the Offer Letter card in the gallery
    const offerCard = page.locator('.hrms-card', { hasText: 'Offer Letter' }).first();
    H.check('Offer Letter card exists in gallery', await offerCard.count() > 0);
    if (await offerCard.count() === 0) {
      H.check('suite aborted: gallery card missing', false);
      return;
    }
    await offerCard.locator('button:has-text("Generate")').click();
    await page.waitForTimeout(1500);

    // 2. Select employee — find Habiba in the select
    const empSelect = page.locator('select').first();
    H.check('Employee select present', await empSelect.count() > 0);
    if (await empSelect.count() > 0) {
      const opts = await empSelect.locator('option').allInnerTexts();
      const habibaOpt = opts.find(o => /Habiba/i.test(o));
      H.check('Habiba option exists in employee select', !!habibaOpt, `Options: ${opts.slice(0, 4).join(', ')}`);
      if (habibaOpt) {
        await empSelect.selectOption({ label: habibaOpt });
        await page.waitForTimeout(800);
      }
    }

    // 3. Save & Generate — button text has HTML entity &amp; so Playwright sees "Save & Generate"
    const saveBtn = page.locator('button:has-text("Save & Generate"), button:has-text("Save &amp; Generate")').first();
    H.check('Save & Generate button enabled', await saveBtn.count() > 0 && !(await saveBtn.isDisabled()));
    if (await saveBtn.count() > 0) {
      await saveBtn.click();
      await page.waitForTimeout(4000);
    }

    // 4. Verify letter landed in hrms_letters (HRLetters.jsx writes directly to firestore, not via adapter)
    const allLetters = await H.readAll('hrms_letters');
    const saved = allLetters.filter(l => l.employeeName && /Habiba/i.test(l.employeeName));
    H.check('Offer letter persisted in hrms_letters', saved.length >= 1, `found ${allLetters.length} total, ${saved.length} for Habiba`);
    H.check('Letter has employeeName', !!(saved[0]?.employeeName));
    H.check('Letter type is Offer Letter', saved[0]?.templateName === 'Offer Letter' || saved[0]?.type === 'Offer Letter', `Got: ${saved[0]?.templateName}`);

    // 5. No fake PAN — check Firestore doc
    const letter = saved[0] || {};
    const hasFakePan = /[A-Z]{5}[0-9]{4}[A-Z]{1}/.test(JSON.stringify(letter)) && !JSON.stringify(letter).includes('Not on file');
    H.check('No fake PAN in saved letter', !hasFakePan);

    // 6. History tab shows the letter
    await page.locator('button:has-text("Generated History")').click();
    await page.waitForTimeout(1000);
    const historyText = await page.innerText('body');
    H.check('Letter appears in history tab', /Habiba|Offer Letter/i.test(historyText));

    H.check('No request reached the live project', leaks.length === 0, leaks.join(' '));
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await browser.close();
  }
  process.exit(H.summary('LETTERS') ? 0 : 1);
}

run();
