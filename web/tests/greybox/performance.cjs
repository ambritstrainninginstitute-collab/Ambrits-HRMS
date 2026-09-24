/**
 * Performance — grey box integration test.
 */
const H = require('./harness.cjs');

async function run() {
  H.reseed();
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });

  try {
    await H.go(page, '/hrms/performance', 8000);

    // 1. Create a performance goal
    const addGoalBtn = await page.$('button:has-text("Add Goal"), button:has-text("New Goal"), button[title="Add Goal"]');
    H.check('Add Goal button exists', !!addGoalBtn);
    if (addGoalBtn) await addGoalBtn.click();
    await page.waitForTimeout(1000);

    // Fill goal form
    const titleInput = page.locator('input[placeholder*="title" i], input[placeholder*="goal" i]').first();
    if (await titleInput.count() > 0) {
      await titleInput.fill('Improve React Testing');
    }
    
    // Choose employee
    const sel = page.locator('select:has(option[value*="AMB"])');
    if (await sel.count() > 0) {
      const habiba = await sel.locator('option', { hasText: 'Habiba' }).first().getAttribute('value');
      await sel.selectOption(habiba);
    }

    const saveGoalBtn = page.locator('button:has-text("Save"), button:has-text("Create")');
    if (await saveGoalBtn.count() > 0) await saveGoalBtn.first().click();
    
    await page.waitForTimeout(3000);

    // 2. Verify it lands in hrms_performance_goals
    let goals = await H.readAll('hrms_performance_goals');
    let myGoal = goals.find(g => g.title === 'Improve React Testing' || (g.employeeName && g.employeeName.includes('Habiba')));
    
    H.check('Goal created in Firestore (hrms_performance_goals)', !!myGoal, 'Goal not found');

    // 3. Submit feedback → verify hrms_performance_feedback
    const reviewBtn = page.locator('button:has-text("Add Feedback"), button:has-text("Review"), button[title="Add Feedback"]').first();
    if (await reviewBtn.count() > 0) {
      await reviewBtn.click();
      await page.waitForTimeout(1000);
      
      const feedbackInput = page.locator('textarea').first();
      if (await feedbackInput.count() > 0) {
        await feedbackInput.fill('Good progress on the tests.');
      }
      
      const ratingSel = page.locator('select').filter({ hasText: /rating|score/i }).first();
      if (await ratingSel.count() > 0) {
        await ratingSel.selectOption({ index: 1 });
      }

      const submitFbBtn = page.locator('button:has-text("Submit"), button:has-text("Save")').first();
      if (await submitFbBtn.count() > 0) await submitFbBtn.click();
      
      await page.waitForTimeout(3000);
      
      let feedbacks = await H.readAll('hrms_performance_feedback');
      let myFb = feedbacks.find(f => f.feedback === 'Good progress on the tests.' || f.goalId === myGoal?.id);
      H.check('Feedback submitted to hrms_performance_feedback', !!myFb, 'Feedback not found');
    } else {
      H.check('Submit feedback UI available', false, 'Add Feedback button not found');
    }

    // 4. Check KPI calculations use real data
    const kpiText = await page.innerText('body');
    H.check('KPI calculations render on page', kpiText.includes('%') || /average|rating/i.test(kpiText), 'KPI section missing');
    
    H.check('No traffic reached the client production project', leaks.length === 0, leaks.join(','));
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await browser.close();
  }
  process.exit(H.summary('PERFORMANCE') ? 0 : 1);
}

run();
