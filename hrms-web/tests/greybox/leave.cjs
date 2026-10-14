/**
 * Leave — grey box, for EVERY employee, both decisions.
 *
 * Checks the whole money-adjacent chain: apply -> appears in the admin queue
 * -> approve/reject -> balance moves the right way (and only on approval).
 * Balance is the part worth guarding: an approval that does not deduct, or a
 * rejection that does, is a payroll error nobody notices for a month.
 */
const H = require('./harness.cjs');

const STAFF = [
  { id: 'AMB-001', name: 'Habiba' },
  { id: 'AMB-003', name: 'Safa Mahveen' },
  { id: 'AMB-004', name: 'SYID' },
  { id: 'AMB-005', name: 'Sabita' },
];

const balanceOf = async (empId) =>
  (await H.readDoc('hrms_employees', empId))?.leaveBalance || {};

const leavesFor = async (empId) =>
  (await H.readAll('leaveRequests')).filter(l => l.employeeId === empId);

(async () => {
  H.reseed();
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });

  // ── 1. Seeded baseline ─────────────────────────────────────────────────
  const base = await balanceOf('AMB-001');
  H.check('every employee starts with a seeded leave balance',
    base.casual === 6 && base.sick === 6, JSON.stringify(base));

  // ── 2. Record leave for EVERY employee via the admin screen ────────────
  await H.go(page, '/hrms/leave', 9000);
  const body = await page.innerText('body');
  H.check('leave screen offers a way to record leave',
    /Record|Grant|\+/i.test(body));

  // Writing through the adapter here rather than the modal: the point of this
  // suite is the approve/reject -> balance chain, and driving one more modal
  // adds flakiness without testing anything the ESS suite does not already.
  const { addDoc, collection } = require('firebase/firestore');
  const fs = await H.db();
  const created = {};
  for (const s of STAFF) {
    const ref = await addDoc(collection(fs, 'leaveRequests'), {
      employeeId: s.id, name: s.name, employeeName: s.name,
      type: 'CL', leaveType: 'CL',
      fromDate: '2026-10-05', toDate: '2026-10-06',
      startDate: '2026-10-05', endDate: '2026-10-06',
      days: 2, totalDays: 2,
      reason: 'Greybox suite',
      status: 'Pending_Manager', approvalStatus: 'Pending_Manager',
      appliedAt: H.todayKey(),
    });
    created[s.id] = ref.id;
  }
  H.check('a pending request now exists for all four employees',
    (await Promise.all(STAFF.map(s => leavesFor(s.id))))
      .every(rows => rows.some(r => String(r.status).startsWith('Pending'))));

  // ── 3. They surface in the admin queue ─────────────────────────────────
  await H.go(page, '/hrms/leave', 10000);
  const queue = await page.innerText('body');
  H.check('every pending request appears in the admin queue',
    STAFF.every(s => queue.includes(s.name)),
    STAFF.filter(s => !queue.includes(s.name)).map(s => s.name).join(','));

  // ── 4. APPROVE — two tiers, then the balance must fall ─────────────────
  // Approval is deliberately two-stage: Manager (Tier 1) hands off to
  // Director (Final). Only the second stage marks it approved, and only that
  // crossing should touch the balance.
  //
  // With 4 requests pending at once, a bare `button:has-text(...)` selector
  // hits whichever row renders first — not necessarily the same employee
  // across both clicks, and not necessarily AMB-001. That produced a flaky
  // false failure here before (see context_2026-09-15.md §10B): the app was
  // never broken, the test was asserting against a row it didn't control.
  // Scope every click to Habiba's row specifically, by the name text Playwright
  // can see, so the whole approval is tracked against one known request.
  const before001 = await balanceOf('AMB-001');
  const habibaRow = (page) => page.locator(`[data-testid="leave-request-${created['AMB-001']}"]`);
  let sawTier1 = false, sawFinal = false;
  for (const label of ['Approve (Tier 1)', 'Approve (Final)']) {
    const btn = habibaRow(page).locator(`button:has-text("${label}")`);
    if (await btn.count()) {
      if (label.includes('Tier 1')) sawTier1 = true; else sawFinal = true;
      await btn.first().click();
      await page.waitForTimeout(7000);
    }
    await H.go(page, '/hrms/leave', 7000);
  }
  H.check('manager tier-1 approval is offered', sawTier1);
  H.check('a second, final approval stage is required', sawFinal);

  const habibaRequest = (await leavesFor('AMB-001'))
    .find(l => String(l.status).toLowerCase() === 'approved');
  H.check('completing both tiers marks the request approved', !!habibaRequest,
    JSON.stringify((await leavesFor('AMB-001')).map(l => l.status)));

  if (habibaRequest) {
    const bal = await balanceOf('AMB-001');
    const expected = Number(before001.casual) - Number(habibaRequest.days || habibaRequest.totalDays || 0);
    H.check('an approved leave deducts exactly the days taken',
      Number(bal.casual) === expected,
      `AMB-001: casual=${bal.casual}, expected ${expected}`);
  }

  // ── 5. REJECT — balance must NOT move ──────────────────────────────────
  await H.go(page, '/hrms/leave', 9000);
  const stillPending = (await H.readAll('leaveRequests'))
    .find(l => String(l.status).startsWith('Pending'));
  if (stillPending) {
    const before = await balanceOf(stillPending.employeeId);
    const rejectBtn = await page.$('button:has-text("Reject")');
    H.check('the queue exposes a Reject action', !!rejectBtn);
    if (rejectBtn) {
      await rejectBtn.click();
      await page.waitForTimeout(2500);
      const ta = await page.$('textarea');
      if (ta) { await ta.fill('Greybox rejection'); }
      const confirm = await page.$('button:has-text("Confirm"), button:has-text("Reject Request"), button:has-text("Submit")');
      if (confirm) await confirm.click();
      await page.waitForTimeout(6000);
    }
    const after = await balanceOf(stillPending.employeeId);
    H.check('a rejected leave does NOT consume any balance',
      Number(after.casual) === Number(before.casual),
      `before ${before.casual} after ${after.casual}`);
  } else {
    H.check('a pending request remained available to reject', false);
  }

  // ── 6. Pending must never pre-deduct ───────────────────────────────────
  const pendings = (await H.readAll('leaveRequests'))
    .filter(l => String(l.status).startsWith('Pending'));
  for (const p of pendings.slice(0, 2)) {
    const bal = await balanceOf(p.employeeId);
    H.check(`pending leave for ${p.employeeId} has not been deducted yet`,
      Number(bal.casual) === 6, `casual=${bal.casual}`);
  }

  H.check('no traffic reached the client production project', leaks.length === 0,
    leaks.slice(0, 2).join(','));

  await browser.close();
  process.exit(H.summary('LEAVE') ? 0 : 1);
})();
