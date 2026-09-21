/**
 * HR letters — generate a salary certificate for a real employee and check the
 * numbers on it. These are legal documents: the old code printed ₹0 CTC (read
 * a field that never existed), a fake letterhead address, and an invented
 * 50/20/30 salary split.
 */
const H = require('./harness.cjs');

async function run() {
  H.reseed();
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });

  try {
    await H.go(page, '/hrms/letters', 8000);
    await page.locator('.hrms-card', { hasText: 'Salary Certificate' }).locator('button:has-text("Generate")').click();
    await page.waitForTimeout(1200);
    const sel = page.locator('select', { has: page.locator('option', { hasText: 'Search & Select' }) });
    const habiba = await sel.locator('option', { hasText: 'Habiba' }).first().getAttribute('value');
    await sel.selectOption(habiba);
    await page.waitForTimeout(800);

    // Habiba's seeded baseSalary is 18,000/month → 2,16,000 annual.
    const ctc = await page.locator('label:has-text("Annual CTC") input').inputValue();
    H.check('annual CTC prefilled from monthly base × 12', ctc === '216000', `ctc=${ctc}`);

    await page.click('button:has-text("Save & Generate")');
    await page.waitForTimeout(3500);
    const saved = (await H.readAll('hrms_letters')).filter((l) => l.employeeName && /Habiba/.test(l.employeeName));
    H.check('letter persisted once', saved.length === 1, `found ${saved.length}`);
    const letter = saved[0] || {};
    H.check('letter stores the real CTC', letter.contentData?.salary === 216000, String(letter.contentData?.salary));
    H.check('generatedBy is the signed-in user', letter.generatedBy === 'admin@ambrits.test', letter.generatedBy);
    H.check('starts as Draft', letter.status === 'Draft');

    // Open it from history and read the printed text.
    await page.locator('button[title="View"], button:has-text("View")').first().click().catch(() => {});
    await page.waitForTimeout(1500);
    const body = await page.innerText('body');
    H.check('certificate shows ₹2,16,000', body.includes('2,16,000'), 'CTC text missing');
    H.check('no fake letterhead address', !/Knowledge City|ambrits\.edu/.test(body));
    H.check('no invented salary split', !/HRA \(20%\)|Basic Salary \(50%\)/.test(body));
    H.check('no Invalid Date on the letter', !/Invalid Date/.test(body));

    H.check('no request reached the live project', leaks.length === 0, leaks.join(' '));
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await browser.close();
  }
  process.exit(H.summary('letters') ? 0 : 1);
}

run();
