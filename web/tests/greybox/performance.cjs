/**
 * Performance — HR sets a goal, moves its progress, finalizes an appraisal;
 * the employee sees her goal but no buttons the rules would refuse.
 *
 * Reviews share hrms_appraisals with salary hikes, so the saved review must
 * not look like one, and it must carry no invented self-rating.
 */
const H = require('./harness.cjs');

const TITLE = `Greybox band-8 goal ${Date.now()}`;
const FEEDBACK = `Greybox review ${Date.now()} — strong speaking batches.`;

async function run() {
  H.reseed();
  const hr = await H.openApp({ as: 'admin' });
  let emp;

  try {
    const page = hr.page;
    await H.go(page, '/hrms/performance', 8000);

    // ── Goal ──────────────────────────────────────────────────────────────
    await page.click('button:has-text("Establish New Goal")');
    await page.waitForTimeout(800);
    const m = page.locator('.hrms-modal-overlay');
    const habiba = await m.locator('select').first().locator('option', { hasText: 'Habiba' }).first().getAttribute('value');
    await m.locator('select').first().selectOption(habiba);
    await m.locator('input[type="text"]').nth(0).pressSequentially(TITLE, { delay: 3 });
    await m.locator('input[type="text"]').nth(1).pressSequentially('5 students at band 8', { delay: 3 });
    await m.locator('button:has-text("Establish Goal")').click();
    await page.waitForTimeout(3500);

    let goals = (await H.readAll('hrms_performance_goals')).filter((g) => g.title === TITLE);
    H.check('goal persisted once', goals.length === 1, `found ${goals.length}`);
    const goal = goals[0] || {};
    H.check('goal assigned to Habiba', goal.employeeId === habiba, goal.employeeId);

    // ── Progress ──────────────────────────────────────────────────────────
    await page.locator('tr', { hasText: TITLE }).locator('button:has-text("Update %")').click();
    await page.waitForTimeout(800);
    await page.locator('.hrms-modal-overlay input[type="range"]').fill('75');
    await page.click('button:has-text("Save Progress")');
    await page.waitForTimeout(3000);
    const moved = await H.readDoc('hrms_performance_goals', goal.id);
    H.check('progress persisted', moved.currentProgress === 75, String(moved.currentProgress));
    H.check('status derived from progress', moved.status === 'Ahead', moved.status);

    // ── Appraisal ─────────────────────────────────────────────────────────
    await page.click('button:has-text("Appraisal")');
    await page.waitForTimeout(800);
    await page.click('button:has-text("Conduct Appraisal Review")');
    await page.waitForTimeout(800);
    const a = page.locator('.hrms-modal-overlay');
    await a.locator('select').first().selectOption(habiba);
    await a.locator('textarea').pressSequentially(FEEDBACK, { delay: 2 });
    await a.locator('button:has-text("Finalize Appraisal")').click();
    await page.waitForTimeout(3500);
    const reviews = (await H.readAll('hrms_appraisals')).filter((r) => r.feedback === FEEDBACK);
    H.check('review persisted once', reviews.length === 1, `found ${reviews.length}`);
    const r = reviews[0] || {};
    H.check('no invented self-rating', r.selfRating === null, String(r.selfRating));
    H.check('not mistaken for a salary hike', r.type !== 'SALARY_APPRAISAL');

    await H.go(page, '/hrms/performance', 7000);
    await page.click('button:has-text("Appraisal")');
    await page.waitForTimeout(1500);
    H.check('review listed after reload', (await page.innerText('body')).includes('Habiba'));

    // ── Employee view ─────────────────────────────────────────────────────
    emp = await H.openApp({ as: 'employee' });
    await H.go(emp.page, '/hrms/portal/my_performance', 9000);
    const body = await emp.page.innerText('body');
    H.check('employee sees her goal', body.includes(TITLE));
    H.check('employee gets no goal-create button (rules refuse it)', (await emp.page.locator('button:has-text("Establish New Goal")').count()) === 0);
    H.check('employee gets no progress button', (await emp.page.locator('button:has-text("Update %")').count()) === 0);

    H.check('no request reached the live project', hr.leaks.length + (emp ? emp.leaks.length : 0) === 0);
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await hr.browser.close();
    if (emp) await emp.browser.close();
  }
  process.exit(H.summary('performance') ? 0 : 1);
}

run();
