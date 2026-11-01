/**
 * Past Candidates tab: rejected + "No reply" applicants live there, can be searched/filtered, called / WhatsApped, and reopened.
 * Uses the two seeded demo applicants (APP-DEMO-01 Asha, APP-DEMO-02 Imran). Emulator only.
 */
const H = require('./harness.cjs');
const ASHA = 'APP-DEMO-01'; const IMRAN = 'APP-DEMO-02';
(async () => {
  H.reseed();
  await H.setStagePassword();
  const { browser, page } = await H.openApp({ as: 'admin' });
  const status = async (id) => (await H.readDoc('hrms_candidates', id))?.status;
  const waitStatus = async (id, want) => { for (let i = 0; i < 40; i++) { if ((await status(id)) === want) return true; await page.waitForTimeout(250); } return false; };
  try {
    await H.go(page, '/hrms/recruitment', 7000);
    await page.locator('button:has-text("Past Candidates")').click();
    H.check('empty state before anyone has left the pipeline', /No past candidates yet/.test(await page.locator('[data-testid="past-candidates"]').innerText()));
    await page.locator('button:has-text("Pipeline")').first().click(); await page.waitForTimeout(800);

    await page.locator(`[data-testid="candidate-${IMRAN}"] button[title="Reject candidate"]`).click();
    await H.confirmRejection(page);
    H.check('Imran rejected and saved', await waitStatus(IMRAN, 'Rejected'));
    await page.locator(`[data-testid="candidate-${ASHA}"] button[title^="Mark as no response"]`).click();
    await H.confirmStageMove(page);
    H.check('Asha marked No Response and saved', await waitStatus(ASHA, 'No Response'));
    H.check('both leave the board', (await page.locator(`[data-testid="candidate-${IMRAN}"], [data-testid="candidate-${ASHA}"]`).count()) === 0);
    H.check('board footer lists each under its own heading', /Rejected \(1\).*Imran/s.test(await page.locator('[data-testid="rejected-list"]').innerText())
      && /No response \(1\).*Asha/s.test(await page.locator('[data-testid="no-response-list"]').innerText()));

    await H.go(page, '/hrms/recruitment', 7000); // fresh load: still there next day
    await page.locator('button:has-text("Past Candidates")').click(); await page.waitForTimeout(600);
    const tab = page.locator('[data-testid="past-candidates"]');
    H.check('both appear in Past Candidates with the right badge', /Imran/.test(await page.locator(`[data-testid="talent-pool-${IMRAN}"]`).innerText()) && /Rejected/.test(await page.locator(`[data-testid="talent-pool-${IMRAN}"]`).innerText())
      && /No response/.test(await page.locator(`[data-testid="talent-pool-${ASHA}"]`).innerText()));
    H.check('summary counts: 1 rejected, 1 no response', /Rejected \(1\) and No response \(1\)/.test(await tab.innerText()));

    await page.selectOption('select[aria-label="Outcome"]', 'No Response'); await page.waitForTimeout(300);
    H.check('"No response only" shows Asha, hides Imran', (await page.locator(`[data-testid="talent-pool-${ASHA}"]`).count()) === 1 && (await page.locator(`[data-testid="talent-pool-${IMRAN}"]`).count()) === 0);
    await page.selectOption('select[aria-label="Outcome"]', 'Rejected'); await page.waitForTimeout(300);
    H.check('"Rejected only" shows Imran, hides Asha', (await page.locator(`[data-testid="talent-pool-${IMRAN}"]`).count()) === 1 && (await page.locator(`[data-testid="talent-pool-${ASHA}"]`).count()) === 0);
    await page.selectOption('select[aria-label="Outcome"]', '');
    await page.fill('input[aria-label="Search past candidates"]', '9876500001'); await page.waitForTimeout(300);
    H.check('search by phone finds Asha only', (await page.locator(`[data-testid="talent-pool-${ASHA}"]`).count()) === 1 && (await page.locator(`[data-testid="talent-pool-${IMRAN}"]`).count()) === 0);
    await page.fill('input[aria-label="Search past candidates"]', 'zzzz'); await page.waitForTimeout(300);
    H.check('search with no match says so', /No past candidates match/.test(await tab.innerText()));
    await page.fill('input[aria-label="Search past candidates"]', '');

    const card = page.locator(`[data-testid="talent-pool-${ASHA}"]`);
    H.check('Call and WhatsApp links use the candidate\'s number with +91', (await card.locator('a:has-text("Call")').getAttribute('href')) === 'tel:+919876500001'
      && (await card.locator('a:has-text("WhatsApp")').getAttribute('href')) === 'https://wa.me/919876500001');

    await card.locator('.hrms-ats-card-name').click(); await page.waitForTimeout(1200);
    H.check('opening a past candidate shows their application', /Asha/.test(await page.locator('[data-testid="application-modal"]').innerText()));
    await page.mouse.click(5, 5); await page.waitForTimeout(500);

    await page.locator(`[data-testid="reopen-${ASHA}"]`).click();
    await H.confirmStageMove(page);
    H.check('Reopen saves the candidate back as Applied', await waitStatus(ASHA, 'Applied'));
    H.check('Reopened candidate leaves Past Candidates', (await page.locator(`[data-testid="talent-pool-${ASHA}"]`).count()) === 0);
    await page.locator('button:has-text("Pipeline")').first().click(); await page.waitForTimeout(800);
    H.check('Reopened candidate is back in the Applied column', (await page.locator(`[data-testid="stage-Applied"] [data-testid="candidate-${ASHA}"]`).count()) === 1);
  } catch (err) { H.check('suite ran without throwing', false, err.message.split('\n')[0]); }
  finally { await browser.close(); process.exit(H.summary('past-candidates') ? 0 : 1); }
})();
