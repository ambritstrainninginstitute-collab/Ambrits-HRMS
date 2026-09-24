/**
 * HR Helpdesk — grey box integration test.
 */
const H = require('./harness.cjs');

async function run() {
  H.reseed();
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });

  try {
    await H.go(page, '/hrms/helpdesk', 8000);

    // 1. Create a new ticket
    const newBtn = await page.$('button:has-text("New Ticket")');
    H.check('New Ticket button exists', !!newBtn);
    if (newBtn) await newBtn.click();
    await page.waitForTimeout(1000);

    // Fill form (subject, category, priority)
    await page.selectOption('select:has(option[value="Payroll Query"])', 'Payroll Query');
    await page.selectOption('select:has(option[value="High"])', 'High');
    await page.fill('input[placeholder*="summary" i]', 'Salary not credited for last month');
    await page.fill('textarea[placeholder*="details" i]', 'I checked my bank account and the salary is missing.');
    
    const createBtn = await page.$('button:has-text("Create Ticket")');
    H.check('Create Ticket button exists', !!createBtn);
    if (createBtn) await createBtn.click();
    
    await page.waitForTimeout(4000);

    // 2. Verify ticket appears in Firestore hrms_helpdesk
    let tickets = await H.readAll('hrms_helpdesk');
    let myTicket = tickets.find(t => t.subject === 'Salary not credited for last month');
    
    H.check('Ticket created in Firestore with correct data', 
      !!myTicket && myTicket.category === 'Payroll Query' && myTicket.priority === 'High' && myTicket.status === 'Open',
      myTicket ? `Status: ${myTicket.status}` : 'Not found');

    if (myTicket) {
      // 3. Change ticket status (Open → In Progress → Resolved)
      // Open modal or click inline
      const ticketRow = page.locator('tr', { hasText: 'Salary not credited' });
      const advanceBtn = ticketRow.locator('button[title="Advance Stage"], button:has-text("Advance Stage")');
      if (await advanceBtn.count() > 0) {
        await advanceBtn.first().click();
      } else {
        await ticketRow.click();
        await page.waitForTimeout(1000);
        await page.click('button:has-text("Start Processing")');
      }
      await page.waitForTimeout(3000);

      // Verify status changed
      tickets = await H.readAll('hrms_helpdesk');
      myTicket = tickets.find(t => t.id === myTicket.id);
      H.check('Ticket status advanced to In Progress', myTicket?.status === 'In Progress');

      // 4. Add resolution notes & resolve
      const resolveBtn = page.locator('button[title="Resolve"], button:has-text("Resolve")').first();
      if (await resolveBtn.count() > 0) {
        await resolveBtn.click();
      } else {
        await page.click('button:has-text("Resolve Ticket")');
      }
      await page.waitForTimeout(1000);

      await page.fill('textarea', 'We have processed it manually.');
      await page.click('button:has-text("Confirm Resolution")');
      await page.waitForTimeout(3000);

      // Verify resolved in Firestore
      tickets = await H.readAll('hrms_helpdesk');
      myTicket = tickets.find(t => t.id === myTicket.id);
      H.check('Ticket resolved with notes', 
        myTicket?.status === 'Resolved' && myTicket?.resolution === 'We have processed it manually.',
        `Status: ${myTicket?.status}, Notes: ${myTicket?.resolution}`);
        
      // 5. Verify SLA timer calculation
      H.check('Ticket SLA tracked (resolvedAt is set)', !!myTicket?.resolvedAt);
    }

    // 6. Filter by category/status
    await H.go(page, '/hrms/helpdesk', 4000);
    const filterCat = await page.$('select');
    H.check('Category/status filter exists on list view', !!filterCat);

    H.check('No traffic reached prod', leaks.length === 0, leaks.join(','));

  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await browser.close();
  }
  process.exit(H.summary('HELPDESK') ? 0 : 1);
}

run();
