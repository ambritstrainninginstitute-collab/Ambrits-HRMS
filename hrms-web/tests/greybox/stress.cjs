/**
 * Stress — the things real use does and a careful tester never does:
 * two HR approving the same leave at the same instant, an impatient
 * double-click on the final approval, and a double-click on a create button.
 *
 * Every check reads Firestore: the invariant is "one action, one effect",
 * measured on the leave balance and on document counts.
 */
const H = require('./harness.cjs');
const { addDoc, collection } = require('firebase/firestore');

const balance = async (id) => Number(((await H.readDoc('hrms_employees', id)) || {}).leaveBalance?.casual);

async function seedLeave(employeeId, name) {
  const ref = await addDoc(collection(await H.db(), 'leaveRequests'), {
    employeeId, name, employeeName: name, type: 'CL', leaveType: 'CL',
    fromDate: '2026-11-02', toDate: '2026-11-03', startDate: '2026-11-02', endDate: '2026-11-03',
    days: 2, totalDays: 2, reason: 'Stress suite',
    status: 'Pending_Manager', approvalStatus: 'Pending_Manager', appliedAt: H.todayKey(),
  });
  return ref.id;
}

const row = (page, id) => page.locator(`[data-testid="leave-request-${id}"]`);

async function tier1(page, id) {
  await H.go(page, '/hrms/leave', 9000);
  await row(page, id).locator('button:has-text("Approve (Tier 1)")').first().click();
  await page.waitForTimeout(5000);
}

async function run() {
  H.reseed();
  const a = await H.openApp({ as: 'admin' });
  const b = await H.openApp({ as: 'admin' });

  try {
    // ── 1. Two HR, same request, same instant ────────────────────────────
    const safa = await seedLeave('AMB-003', 'Safa Mahveen');
    const before = await balance('AMB-003');
    await tier1(a.page, safa);
    await H.go(a.page, '/hrms/leave', 9000);
    await H.go(b.page, '/hrms/leave', 9000);
    const finalA = row(a.page, safa).locator('button:has-text("Approve (Final)")').first();
    const finalB = row(b.page, safa).locator('button:has-text("Approve (Final)")').first();
    H.check('both HR sessions see the final approval', (await finalA.count()) === 1 && (await finalB.count()) === 1);
    await Promise.all([finalA.click(), finalB.click()]);
    await a.page.waitForTimeout(8000);
    const after = await balance('AMB-003');
    H.check('concurrent approval deducts once', after === before - 2, `before ${before}, after ${after}`);

    // ── 2. Double-click on the final approval ────────────────────────────
    const sabita = await seedLeave('AMB-005', 'Sabita');
    const beforeS = await balance('AMB-005');
    await tier1(a.page, sabita);
    await H.go(a.page, '/hrms/leave', 9000);
    await row(a.page, sabita).locator('button:has-text("Approve (Final)")').first().dblclick();
    await a.page.waitForTimeout(8000);
    const afterS = await balance('AMB-005');
    H.check('double-click approval deducts once', afterS === beforeS - 2, `before ${beforeS}, after ${afterS}`);

    // ── 3. Double-click on a create button ───────────────────────────────
    await H.go(a.page, '/hrms/letters', 8000);
    await a.page.locator('.hrms-card', { hasText: 'Experience Letter' }).locator('button:has-text("Generate")').click();
    await a.page.waitForTimeout(1000);
    const sel = a.page.locator('select', { has: a.page.locator('option', { hasText: 'Search & Select' }) });
    await sel.selectOption(await sel.locator('option', { hasText: 'AL Hannan' }).first().getAttribute('value'));
    await a.page.waitForTimeout(800);
    await a.page.locator('button:has-text("Save & Generate")').dblclick();
    await a.page.waitForTimeout(4000);
    const letters = (await H.readAll('hrms_letters')).filter((l) => /Hannan/.test(l.employeeName || ''));
    H.check('double-click creates one letter', letters.length === 1, `found ${letters.length}`);

    H.check('no request reached the live project', a.leaks.length + b.leaks.length === 0);
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await a.browser.close();
    await b.browser.close();
  }
  process.exit(H.summary('stress') ? 0 : 1);
}

run();
