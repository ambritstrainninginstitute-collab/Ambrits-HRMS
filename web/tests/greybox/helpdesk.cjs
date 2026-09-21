/**
 * Helpdesk — employee raises a ticket in ESS, HR works it to Resolved, and the
 * employee's open page shows the resolution WITHOUT a reload.
 *
 * Two real sessions. The live-update check is the point: ESS used to fetch
 * tickets once, so an HR resolution never reached the employee until reload.
 */
const H = require('./harness.cjs');

const SUBJECT = `Greybox salary certificate ${Date.now()}`;
const NOTE = 'Certificate emailed to you.';

async function run() {
  H.reseed();
  const emp = await H.openApp({ as: 'employee' });
  const hr = await H.openApp({ as: 'admin' });

  try {
    // ── Employee raises it ────────────────────────────────────────────────
    await H.go(emp.page, '/hrms/portal/ess', 9000);
    const form = emp.page.locator('form.hrms-apply-form', { has: emp.page.locator('button:has-text("Submit Request")') });
    await form.locator('label:has-text("Subject") input').pressSequentially(SUBJECT, { delay: 5 });
    await form.locator('label:has-text("Details") input').pressSequentially('Need it for a bank loan', { delay: 5 });
    await form.locator('button:has-text("Submit Request")').click();
    await emp.page.waitForTimeout(4000);

    const saved = (await H.readAll('hrms_helpdesk')).filter((t) => t.subject === SUBJECT);
    H.check('ticket persisted once', saved.length === 1, `found ${saved.length}`);
    const t = saved[0] || {};
    H.check('ticket filed under the employee\'s own id', t.employeeId === 'AMB-001', t.employeeId);
    H.check('ticket starts Open', t.status === 'Open', t.status);
    const row = emp.page.locator(`[data-testid="ticket-${t.id}"]`);
    H.check('ticket listed once in ESS', (await row.count()) === 1, `rows=${await row.count()}`);
    // Admin may read only the HR inbox (rules), so query it, never the whole collection.
    const hrBell = (await H.readWhere('hrms_notifications', 'employeeId', '==', 'HR')).filter((n) => n.type === 'helpdesk');
    H.check('HR notified of the new ticket', hrBell.length >= 1);

    // ── HR works it ───────────────────────────────────────────────────────
    await H.go(hr.page, '/hrms/helpdesk', 8000);
    await hr.page.click('button[title="List View"]');
    await hr.page.waitForTimeout(800);
    const hrRow = hr.page.locator('tr', { hasText: SUBJECT });
    await hrRow.locator('button[title="Advance Stage"]').click();
    await hr.page.waitForTimeout(3000);
    H.check('advance persisted as In Progress', (await H.readDoc('hrms_helpdesk', t.id)).status === 'In Progress');

    await hrRow.locator('button[title="Resolve"]').click();
    await hr.page.waitForTimeout(800);
    await hr.page.locator('.hrms-modal-overlay textarea').fill(NOTE);
    await hr.page.click('button:has-text("Confirm Resolution")');
    await hr.page.waitForTimeout(3000);
    const done = await H.readDoc('hrms_helpdesk', t.id);
    H.check('resolution persisted', done.status === 'Resolved' && done.resolution === NOTE, `${done.status} / ${done.resolution}`);

    // Open the ticket detail and click around — the old listener re-subscribed
    // on every snapshot while a ticket was open. The modal must still render.
    await hrRow.click();
    await hr.page.waitForTimeout(2000);
    H.check('ticket detail shows the resolution', (await hr.page.locator('.hrms-modal-content').innerText()).includes(NOTE));

    // ── Employee sees it live, no reload ──────────────────────────────────
    await emp.page.waitForTimeout(2000);
    const live = await row.innerText();
    H.check('employee sees Resolved without reload', /resolved/i.test(live), live);
    H.check('employee sees HR\'s note', live.includes(NOTE), live);

    H.check('no request reached the live project', emp.leaks.length + hr.leaks.length === 0, [...emp.leaks, ...hr.leaks].join(' '));
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await emp.browser.close();
    await hr.browser.close();
  }
  process.exit(H.summary('helpdesk') ? 0 : 1);
}

run();
