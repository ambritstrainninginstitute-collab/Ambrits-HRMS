/**
 * HR Helpdesk — grey box integration test.
 * Button: "Raise Request". Categories: 'Salary Certificate', etc. (from HELPDESK_CATEGORIES).
 * Submit: "Create Ticket". Resolve: "Resolve Ticket" → textarea → "Confirm Resolution".
 */
const H = require('./harness.cjs');

async function run() {
  H.reseed();
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });

  try {
    await H.go(page, '/hrms/helpdesk', 8000);

    // 1. Open modal — real button text is "Raise Request"
    const raiseBtn = page.locator('button:has-text("Raise Request")').first();
    H.check('Raise Request button exists', await raiseBtn.count() > 0);
    if (await raiseBtn.count() === 0) {
      H.check('suite aborted: button missing', false, 'UI changed');
      return;
    }
    await raiseBtn.click();
    await page.waitForTimeout(1000);

    const modal = page.locator('.hrms-modal-overlay');
    H.check('Ticket modal opened', await modal.count() > 0);

    // 2. Pick first available employee
    const empSelect = modal.locator('select').first();
    if (await empSelect.count() > 0) {
      const opts = await empSelect.locator('option').allInnerTexts();
      const real = opts.find(o => o.trim() && o !== 'Select Employee');
      if (real) await empSelect.selectOption({ label: real });
    }

    // 3. Pick category (real values: 'Salary Certificate', 'Attendance Regularization', etc.)
    const catSelect = modal.locator('select').nth(1);
    if (await catSelect.count() > 0) {
      await catSelect.selectOption('Salary Certificate');
    }

    // 4. Fill subject and description
    const subjectInput = modal.locator('input[type="text"]').first();
    if (await subjectInput.count() > 0) {
      await subjectInput.fill('Salary certificate needed for visa');
    }
    const descTextarea = modal.locator('textarea').first();
    if (await descTextarea.count() > 0) {
      await descTextarea.fill('Need official salary certificate for UAE visa application.');
    }

    // 5. Submit
    const createBtn = modal.locator('button:has-text("Create Ticket")').first();
    H.check('Create Ticket button present', await createBtn.count() > 0);
    if (await createBtn.count() > 0) {
      await createBtn.click();
      await page.waitForTimeout(3000);
    }

    // 6. Assert Firestore received the ticket
    let tickets = await H.readAll('hrms_helpdesk');
    let myTicket = tickets.find(t => t.subject === 'Salary certificate needed for visa');
    H.check('Ticket created in hrms_helpdesk', !!myTicket, `Found ${tickets.length} tickets, none matched`);
    if (myTicket) {
      H.check('Ticket category correct', myTicket.category === 'Salary Certificate', `Got: ${myTicket.category}`);
      H.check('Ticket has Open status', myTicket.status === 'Open', `Got: ${myTicket.status}`);
    }

    // 7. Open ticket and resolve it
    if (myTicket) {
      // Click kanban card to open ticket detail modal
      const kanbanCard = page.locator('.hrms-card', { hasText: 'Salary certificate needed for visa' }).first();
      if (await kanbanCard.count() > 0) {
        await kanbanCard.click();
      } else {
        // Switch to table view and click row
        await page.locator('button[title="List View"]').click();
        await page.waitForTimeout(500);
        await page.locator('tr', { hasText: 'Salary certificate needed for visa' }).first().click();
      }
      await page.waitForTimeout(1500);

      // Status 'Open' → click "Start Processing" → 'In Progress' → then "Resolve Ticket"
      const startBtn = page.locator('button:has-text("Start Processing")').first();
      if (await startBtn.count() > 0) {
        await startBtn.click();
        await page.waitForTimeout(2000);
      }

      // "Resolve Ticket" appears in the same modal while it's In Progress
      const resolveBtn = page.locator('button:has-text("Resolve Ticket")').first();
      H.check('Resolve Ticket button present', await resolveBtn.count() > 0);
      if (await resolveBtn.count() > 0) {
        await resolveBtn.click();
        await page.waitForTimeout(500);
        // Resolution modal opens — fill textarea (last one on page to avoid the closed detail)
        const resTextarea = page.locator('.hrms-modal-overlay textarea').last();
        if (await resTextarea.count() > 0) {
          await resTextarea.fill('Certificate generated and emailed to employee.');
        }
        const confirmBtn = page.locator('button:has-text("Confirm"), button:has-text("Submit Resolution")').first();
        if (await confirmBtn.count() > 0) {
          await confirmBtn.click();
          await page.waitForTimeout(3000);
        }

        tickets = await H.readAll('hrms_helpdesk');
        myTicket = tickets.find(t => t.id === myTicket.id);
        H.check('Ticket resolved in Firestore', myTicket?.status === 'Resolved', `Status: ${myTicket?.status}`);
      }
    }

    // 8. Close any open modal then check filter controls
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    const filterSelect = page.locator('select').first();
    H.check('Category filter select exists', await filterSelect.count() > 0);

    H.check('No traffic reached production', leaks.length === 0, leaks.join(','));
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await browser.close();
  }
  process.exit(H.summary('HELPDESK') ? 0 : 1);
}

run();
