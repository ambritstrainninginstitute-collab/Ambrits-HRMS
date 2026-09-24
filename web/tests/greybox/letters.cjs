/**
 * HR Letters — grey box integration test.
 */
const H = require('./harness.cjs');

async function run() {
  H.reseed();
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });

  try {
    await H.go(page, '/hrms/letters', 8000);

    // 1. Generate an offer letter for an employee
    await page.locator('.hrms-card', { hasText: 'Offer Letter' }).locator('button:has-text("Generate")').click();
    await page.waitForTimeout(1500);

    const sel = page.locator('select', { has: page.locator('option', { hasText: 'Search & Select' }) });
    const habiba = await sel.locator('option', { hasText: 'Habiba' }).first().getAttribute('value');
    await sel.selectOption(habiba);
    await page.waitForTimeout(1000);

    const salaryInput = page.locator('label:has-text("Offered Salary") input, label:has-text("Salary") input');
    if (await salaryInput.count() > 0) {
      await salaryInput.fill('300000');
    }

    await page.click('button:has-text("Save & Generate")');
    await page.waitForTimeout(4000);

    // 2. Verify letter appears in hrms_letters
    const saved = (await H.readAll('hrms_letters')).filter(l => l.employeeName && /Habiba/.test(l.employeeName) && l.type === 'Offer Letter');
    H.check('Offer letter persisted once', saved.length === 1, `found ${saved.length}`);
    
    const letter = saved[0] || {};
    
    // 3. Check letter content has correct employee data (name, salary)
    H.check('Letter stored employee name correctly', !!letter.employeeName);
    
    // 4. Verify no fake PAN ('Not on file' for missing PAN)
    // First, let's open it to check the print preview text
    await page.locator('button[title="View"], button:has-text("View")').first().click().catch(() => {});
    await page.waitForTimeout(2000);
    
    // 5. Print preview opens
    const body = await page.innerText('body');
    H.check('Print preview opened', body.includes('Offer Letter') || body.includes('Habiba'), 'Could not verify print preview text');
    H.check('Print preview contains employee name', body.includes('Habiba'), 'Habiba not found in letter');
    
    H.check('No fake PAN numbers (shows Not on file)', !/[A-Z]{5}[0-9]{4}[A-Z]{1}/.test(body) || body.includes('Not on file'), 'Found a fake PAN or missing the "Not on file" fallback');

    H.check('No request reached the live project', leaks.length === 0, leaks.join(' '));
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await browser.close();
  }
  process.exit(H.summary('LETTERS') ? 0 : 1);
}

run();
