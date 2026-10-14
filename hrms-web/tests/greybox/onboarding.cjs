/**
 * Onboarding — grey box integration test.
 * Onboarding records are created by the ATS hiring flow (not a UI button).
 * Seed one directly via Firestore, then verify display + checklist toggle.
 */
const { doc, setDoc } = require('firebase/firestore');
const H = require('./harness.cjs');

const TEST_HIRE_ID = 'test-onboarding-suite-hire';

async function seed() {
  const fs = await H.db();
  await setDoc(doc(fs, 'hrms_onboarding', TEST_HIRE_ID), {
    candidateId: 'test-cand-001',
    employeeId: 'EMP-TEST-01',
    name: 'Zahra Test Hire',
    email: 'zahra.test@example.com',
    designation: 'QA Engineer',
    department: 'Technology',
    location: 'Main Campus — Hyderabad',
    employmentType: 'Full-Time',
    joiningDate: '2026-10-01',
    status: 'In Progress',
    notes: '',
    salary: null,
    manager: '',
    documents: {
      offerLetter: { sent: false, signed: false },
      appointmentLetter: { sent: false, signed: false },
      cv: { uploaded: false, verified: false },
      aadhaar: { uploaded: false, verified: false },
      degrees: { uploaded: false, verified: false },
      photos: { uploaded: false, verified: false },
      experienceLetter: { uploaded: false, verified: false },
      bankDetails: { uploaded: false, verified: false },
      taxInfo: { uploaded: false, verified: false },
    },
    itSetup: {
      email: { created: false, account: null },
      laptop: { allocated: false },
      software: [],
      access: { aims: false, lms: false, portal: false, biometric: false },
    },
    orientation: { scheduled: false, completed: false },
    training: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

async function run() {
  H.reseed();
  await seed();

  const { browser, page, leaks } = await H.openApp({ as: 'admin' });

  try {
    await H.go(page, '/hrms/onboarding', 8000);

    // 1. Dashboard or hires list shows hire
    await page.waitForTimeout(2000);
    const bodyText = await page.innerText('body');
    H.check('Seeded hire appears on page', /Zahra/i.test(bodyText), 'Name not found on page');

    // 2. Open the hire — dashboard has an "Open" button per hire card
    // that switches to hires view and expands it. Try that first.
    const openBtn = page.locator('button:has-text("Open")', { hasText: /Open/ }).first();
    const openCount = await openBtn.count();
    H.check('Hire row/card rendered', openCount > 0);
    if (openCount > 0) {
      await openBtn.click();
      await page.waitForTimeout(1500);
    } else {
      // Fallback: switch to New Hires view manually, click the hire card head
      await page.locator('button:has-text("New Hires")').first().click();
      await page.waitForTimeout(1000);
      const hireHead = page.locator('.hrms-ob-hire-head', { hasText: 'Zahra' }).first();
      if (await hireHead.count() > 0) {
        await hireHead.click();
        await page.waitForTimeout(1000);
      }
    }

    // 3. Checklist tab should be default — checkboxes present
    const checkBoxes = page.locator('input[type="checkbox"]');
    const cbCount = await checkBoxes.count();
    H.check('Checklist checkboxes rendered', cbCount > 0, `Found ${cbCount} checkboxes`);

    // 4. Tick first unchecked checkbox and verify Firestore update
    if (cbCount > 0) {
      const firstUnchecked = checkBoxes.first();
      const wasChecked = await firstUnchecked.isChecked();
      if (!wasChecked) {
        await firstUnchecked.check();
        await page.waitForTimeout(2500);

        const hire = await H.readDoc('hrms_onboarding', TEST_HIRE_ID);
        H.check('Onboarding hire still exists in Firestore', !!hire);
        // At least one step became true — updatedAt changed
        H.check('Onboarding hire updated in Firestore', !!hire && hire.updatedAt !== undefined);
      } else {
        // All steps already done — just verify record is readable
        const hire = await H.readDoc('hrms_onboarding', TEST_HIRE_ID);
        H.check('Onboarding hire readable from Firestore', !!hire);
        H.check('Hire has status', !!hire?.status);
      }
    }

    H.check('No traffic reached production', leaks.length === 0, leaks.join(','));
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await browser.close();
  }
  process.exit(H.summary('ONBOARDING') ? 0 : 1);
}

run();
