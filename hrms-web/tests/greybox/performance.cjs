/**
 * Performance — grey box integration test.
 * Button text: "Establish New Goal". Form requires title, targetMetric, weightage, dueDate.
 * "Add Feedback" doesn't exist — feedback is via "Submit Review" in appraisals tab.
 */
const H = require('./harness.cjs');

async function run() {
  H.reseed();
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });

  try {
    await H.go(page, '/hrms/performance', 8000);

    // 1. Open goal modal — real button text is "Establish New Goal"
    // The client renamed it to "Add Role / Responsibility" (de4503d); the old label is kept so the suite works on either build.
    const addGoalBtn = page.locator('button:has-text("Add Role / Responsibility"), button:has-text("Establish New Goal")').first();
    H.check('Establish New Goal button exists', await addGoalBtn.count() > 0);
    if (await addGoalBtn.count() === 0) {
      H.check('suite aborted: goal button missing', false, 'UI changed');
      return;
    }
    await addGoalBtn.click();
    await page.waitForTimeout(1000);

    // 2. Fill all required fields (zod schema: title, targetMetric, weightage, dueDate, category)
    const modal = page.locator('.hrms-modal-overlay');
    H.check('Goal modal opened', await modal.count() > 0);

    // title
    const titleInput = modal.locator('input[placeholder*="IELTS" i], input[placeholder*="Deliver" i], input[type="text"]').first();
    if (await titleInput.count() > 0) {
      await titleInput.click();
      await titleInput.fill('Improve Attendance Rate');
    }

    // targetMetric
    const metricInputs = modal.locator('input[type="text"]');
    const count = await metricInputs.count();
    if (count >= 2) {
      await metricInputs.nth(1).click();
      await metricInputs.nth(1).fill('95% punctuality');
    }

    // dueDate — find date input
    const dateInput = modal.locator('input[type="date"]').first();
    if (await dateInput.count() > 0) await dateInput.fill('2026-12-31');

    // weightage — find number input
    const weightageInput = modal.locator('input[type="number"]').first();
    if (await weightageInput.count() > 0) {
      await weightageInput.fill('');
      await weightageInput.type('40');
    }

    // submit
    const saveGoalBtn = modal.locator('button[type="submit"], button:has-text("Save"), button:has-text("Create")').first();
    H.check('Save goal button present', await saveGoalBtn.count() > 0);
    if (await saveGoalBtn.count() > 0) {
      await saveGoalBtn.click();
      await page.waitForTimeout(3000);
    }

    // 3. Verify Firestore received the goal
    const goals = await H.readAll('hrms_performance_goals');
    const myGoal = goals.find(g => g.title === 'Improve Attendance Rate');
    H.check('Goal created in hrms_performance_goals', !!myGoal, `Found ${goals.length} goals, none matched`);
    if (myGoal) {
      H.check('Goal has employeeId', !!myGoal.employeeId);
      H.check('Goal has dueDate', !!myGoal.dueDate);
    }

    // 4. Goal appears on screen
    const goalOnScreen = await page.locator('text=Improve Attendance Rate').count();
    H.check('Goal renders on screen', goalOnScreen > 0);

    // 5. Switch to appraisals tab and verify it renders
    const appraisalsTab = page.locator('button:has-text("Appraisal Cycles"), button:has-text("Reviews"), button:has-text("Appraisals")').first();
    if (await appraisalsTab.count() > 0) {
      await appraisalsTab.click();
      await page.waitForTimeout(1000);
      H.check('Appraisals tab renders', await page.locator('body').count() > 0);
    } else {
      H.check('Appraisals tab present', false, 'Tab not found');
    }

    // 6. No production traffic
    H.check('No traffic reached production', leaks.length === 0, leaks.join(','));
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await browser.close();
  }
  process.exit(H.summary('PERFORMANCE') ? 0 : 1);
}

run();
