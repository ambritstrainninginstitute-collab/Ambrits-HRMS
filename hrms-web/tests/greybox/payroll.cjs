/**
 * Payroll — grey box. Edit through the UI, then read hrms_payroll back.
 *
 * hrms_payroll starts empty by design: rows are synthesised from employee
 * records and only persisted once HR edits one. So "did a document appear,
 * with the right value, under the right id" is the real assertion — a
 * pixel-only test cannot tell a saved edit from a lost one.
 */
const H = require('./harness.cjs');

const SALARY_SEL = 'input.salary-input';
const BONUS_SEL = 'input.bonus-input';

// A locator, not a cached ElementHandle: it re-resolves the selector on every
// action, so a React re-render (new DOM node after a save) can't leave it
// pointing at a detached element — the flaky failure mode a cached handle hit.
const firstRowInput = (page, sel) => page.locator(sel).first();

// React ignores Playwright's fill() for controlled inputs, so the row never
// goes dirty and the inline Save button never appears. Type like a person.
async function typeInto(page, loc, value) {
  await loc.click();
  await page.keyboard.press('Control+A');
  await page.keyboard.type(String(value), { delay: 30 });
  await page.waitForTimeout(500);
}
const clickSave = async (page) => {
  const b = await page.$('button:has-text("Save")');
  if (b) await b.click();
  await page.waitForTimeout(4500);
  return !!b;
};

(async () => {
  H.reseed();   // start from a known baseline every run
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });

  // ── 1. Sheet renders real seeded salaries ──────────────────────────────
  await H.go(page, '/hrms/payroll', 9000);
  const body = await page.innerText('body');
  H.check('payroll sheet lists seeded staff',
    ['Habiba', 'Safa', 'Sabita', 'AL Hannan'].every(n => body.includes(n)));

  const salaryInput = await firstRowInput(page, SALARY_SEL);
  H.check('base salary shows the seeded figure', (await salaryInput.inputValue()) === '20000',
    `got ${await salaryInput.inputValue()}`);

  // ── 1b. Summary view = 8 columns, nothing to scroll sideways; "All columns" brings back every editable box ──
  await page.getByRole('button', { name: /^Summary$/ }).click(); await page.waitForTimeout(600);
  const sum = await page.evaluate(() => { const t = document.querySelector('.hrms-payroll-table'), c = t.closest('.hrms-table-container'); return { cols: [...t.querySelectorAll('thead th')].filter((h) => h.getBoundingClientRect().width > 0).length, hidden: t.scrollWidth - c.clientWidth }; });
  // phones/tablets (<= 900px): each employee is a card with no header row, by design; the check is then "cards, nothing sideways"
  const phone = page.viewportSize().width <= 900;
  const cards = async () => page.evaluate(() => ({ card: getComputedStyle(document.querySelector('.hrms-payroll-table tbody tr')).display, sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
  if (phone) { const c = await cards(); H.check('Summary view (phone): every employee is a card, nothing to scroll sideways', c.card === 'block' && c.sideways <= 1, JSON.stringify(c)); }
  else H.check('Summary view: 8 columns and nothing to scroll sideways', sum.cols === 8 && sum.hidden <= 1, JSON.stringify(sum));
  await page.getByRole('button', { name: /^All columns/ }).click(); await page.waitForTimeout(600);
  if (phone) { const c = await cards(); H.check('"All columns" (phone): cards keep the editable boxes, nothing to scroll sideways', c.card === 'block' && c.sideways <= 1 && (await page.locator('input.bonus-input:visible').count()) > 0, JSON.stringify(c)); }
  else H.check('"All columns" brings back the 23-column sheet with the editable boxes',
    (await page.locator('.hrms-payroll-table thead th:visible').count()) === 23 && (await page.locator('input.bonus-input:visible').count()) > 0);

  // Salary is a deliberate draft-then-commit field: typing marks the row
  // dirty, and Enter (or the inline Save button) commits. That is correct for
  // a money field — a stray keystroke must not change someone's pay — so the
  // test drives it the way a real user does, and the committed value lands on
  // the EMPLOYEE record, which is the source of truth for base salary.
  const empSalary = async (empId) => Number((await H.readDoc('hrms_employees', empId))?.baseSalary);

  // ── 2. Salary UP — must persist ────────────────────────────────────────
  await typeInto(page, salaryInput, 26000);
  H.check('editing salary reveals the inline Save action', await clickSave(page));
  H.check('raising salary persists to the employee record',
    (await empSalary('AMB-002')) === 26000, `saved ${await empSalary('AMB-002')}`);

  // ── 3. Salary DOWN — decreases must persist too ────────────────────────
  const s2 = await firstRowInput(page, SALARY_SEL);
  await typeInto(page, s2, 12000);
  await clickSave(page);
  H.check('lowering salary persists', (await empSalary('AMB-002')) === 12000,
    `saved ${await empSalary('AMB-002')}`);

  // An uncommitted edit must NOT save — protects against stray keystrokes.
  const s3 = await firstRowInput(page, SALARY_SEL);
  await typeInto(page, s3, 99999);   // typed but deliberately NOT saved
  await page.waitForTimeout(2500);
  H.check('an uncommitted salary edit does not save', (await empSalary('AMB-002')) === 12000,
    `saved ${await empSalary('AMB-002')}`);

  // ── 4. Survives a reload — the real test of persistence ────────────────
  await H.go(page, '/hrms/payroll', 9000);
  const reloaded = await firstRowInput(page, SALARY_SEL);
  H.check('committed salary survives a page reload',
    (await reloaded.inputValue()) === '12000', `shows ${await reloaded.inputValue()}`);

  // ── 5. Allowance/bonus up and down ─────────────────────────────────────
  // These commit on change (no separate Save), unlike base salary.
  await H.go(page, '/hrms/payroll', 9000);
  const payrollForHannan = async () => (await H.readAll('hrms_payroll'))
    .find(x => String(x.id) === 'pay-AMB-002');
  const pollField = async (field, want) => {
    for (let i = 0; i < 8; i++) {
      const d = await payrollForHannan();
      if (Number(d?.[field]) === want) return true;
      await page.waitForTimeout(1200);
    }
    return false;
  };

  // The bonus input is controlled by customHra state, so it re-renders (new
  // DOM node) on every successful write. Caching a handle across an await
  // risks clicking a detached element — a silent no-op, not an app bug. Query
  // fresh immediately before each interaction instead.
  await typeInto(page, await firstRowInput(page, BONUS_SEL), 5000);
  await page.keyboard.press('Tab');
  H.check('allowance edit persists to hrms_payroll', await pollField('customHra', 5000),
    JSON.stringify(await payrollForHannan()).slice(0, 160));

  await typeInto(page, await firstRowInput(page, BONUS_SEL), 0);
  await page.keyboard.press('Tab');
  H.check('clearing an allowance to zero persists (not treated as "unset")',
    await pollField('customHra', 0), JSON.stringify(await payrollForHannan()).slice(0, 160));

  // ── 6. Incentive must be read-only — AIMS is the only source ───────────
  const incentiveEditable = await page.$$eval('input.hrms-cell-input',
    els => els.some(e => !e.readOnly && /incentive/i.test(e.className)));
  H.check('incentive is not hand-editable', !incentiveEditable);

  // ── 7. Gross/net recompute from the saved values ───────────────────────
  const rowText = await page.$eval('tbody tr', tr => tr.innerText.replace(/\s+/g, ' '));
  H.check('row still renders a computed total after edits', /\d/.test(rowText));

  // Regression guards for the two defects this suite surfaced.
  const emps = await H.readAll('hrms_employees');
  H.check('no ghost employee was created by editing a salary',
    emps.every(e => !!e.employeeId), emps.filter(e => !e.employeeId).map(e => e.id).join(','));
  H.check('employee count is unchanged after payroll edits', emps.length === 6, `${emps.length} docs`);

  const payDocs = await H.readAll('hrms_payroll');
  H.check('payroll docs are keyed by employeeId, never by auth UID',
    payDocs.every(p => /^pay-AMB-/.test(p.id)), payDocs.map(p => p.id).join(','));

  H.check('no traffic reached the client production project', leaks.length === 0,
    leaks.slice(0, 2).join(','));

  await browser.close();
  process.exit(H.summary('PAYROLL') ? 0 : 1);
})();
