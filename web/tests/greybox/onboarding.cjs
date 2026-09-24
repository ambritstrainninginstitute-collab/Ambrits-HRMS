/**
 * Onboarding — grey box integration test.
 */
const H = require('./harness.cjs');

async function run() {
  H.reseed();
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });

  try {
    await H.go(page, '/hrms/onboarding', 8000);

    // 1. Start onboarding for a candidate
    const addBtn = await page.$('button:has-text("Start"), button:has-text("New"), button:has-text("Add")');
    H.check('Start onboarding button exists', !!addBtn);
    if (addBtn) await addBtn.click();
    await page.waitForTimeout(1000);

    const nameInput = page.locator('input[placeholder*="name" i]').first();
    if (await nameInput.count() > 0) {
      await nameInput.fill('New Candidate Test');
    }
    
    const roleInput = page.locator('input[placeholder*="role" i], input[placeholder*="title" i]').first();
    if (await roleInput.count() > 0) {
      await roleInput.fill('QA Engineer');
    }

    const saveBtn = page.locator('button:has-text("Save"), button:has-text("Start Onboarding")').first();
    if (await saveBtn.count() > 0) await saveBtn.click();
    
    await page.waitForTimeout(3000);

    // 2. Verify checklist items in hrms_onboarding
    let onboardings = await H.readAll('hrms_onboarding');
    let myOnb = onboardings.find(o => o.candidateName === 'New Candidate Test' || o.name === 'New Candidate Test');
    
    H.check('Onboarding created in Firestore', !!myOnb, 'Onboarding doc not found');
    H.check('Onboarding checklist has items', myOnb && Array.isArray(myOnb.checklist) && myOnb.checklist.length > 0);

    if (myOnb) {
      // 3. Mark items complete
      const candidateRow = page.locator('tr', { hasText: 'New Candidate Test' }).first();
      if (await candidateRow.count() > 0) {
        await candidateRow.click();
        await page.waitForTimeout(1000);
      }
      
      const checkBoxes = page.locator('input[type="checkbox"]');
      if (await checkBoxes.count() > 0) {
        await checkBoxes.first().check();
        await page.waitForTimeout(2000);
      }

      // Verify in Firestore
      onboardings = await H.readAll('hrms_onboarding');
      myOnb = onboardings.find(o => o.id === myOnb.id);
      const isChecked = myOnb?.checklist?.[0]?.completed === true;
      H.check('Checklist item marked complete in Firestore', isChecked);

      // 4. Verify progress calculation
      H.check('Progress calculation reflects completion', myOnb?.progress > 0, `Progress: ${myOnb?.progress}%`);
    }

    H.check('No traffic reached the client production project', leaks.length === 0, leaks.join(','));
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await browser.close();
  }
  process.exit(H.summary('ONBOARDING') ? 0 : 1);
}

run();
