/**
 * Shift rules: a saved schedule shows on the Shifts screen at once. [black-box][grey-box][regression]
 * HR opens "View/Edit Rules" on /hrms/shifts, changes Late Grace, Min Work Hours and Allow WFH, and saves.
 * Both halves must hold together (a pixel-only or a database-only check passes while the other half is broken):
 *  1. the person's login record (users/{uid}) holds the new values: the employee app and attendance read it
 *  2. the Shifts screen shows them with NO reload: the table row and the Grace Period Policy list
 *  3. a reload shows the same numbers: an old copy of the schedule in hrms_employees must not win
 *  4. Cancel changes nothing; other people's rows are untouched
 * Emulator only.
 */
const { doc, updateDoc } = require('firebase/firestore');
const H = require('./harness.cjs');

const until = async (fn, ms = 10000) => {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn();
    if (v || Date.now() > end) return v;
    await new Promise((r) => setTimeout(r, 400));
  }
};

(async () => {
  H.reseed();
  const fs = await H.db();
  const [habiba] = await H.readWhere('users', 'email', '==', H.EMPLOYEE.email);
  // The shape seen in production: hrms_employees still holds an old copy of the schedule (from an earlier assign-shift or profile edit).
  await updateDoc(doc(fs, 'hrms_employees', 'AMB-001'), {
    workSchedule: { useCustomSchedule: true, startHour: 8, startMinute: 0, endHour: 17, endMinute: 0, lateGraceMinutes: 10, minWorkHours: 8 },
  });

  const adm = await H.openApp({ as: 'admin' });
  const page = adm.page;
  const row = (name) => page.locator(`tr:has-text("${name}")`).first();
  const rowText = async (name) => ((await row(name).innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
  const policyText = async (name) => ((await page.locator(`.hrms-grace-row:has-text("${name}")`).first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
  const sched = async () => (await H.readDoc('users', habiba.id)).workSchedule || {};
  const openRules = async (name) => {
    await row(name).locator('button:has-text("View/Edit Rules")').click();
    await page.locator('[data-testid="late-grace-input"]').waitFor({ timeout: 15000 });
  };

  await H.go(page, '/hrms/shifts', 8000);
  H.check('before: Habiba\'s row shows 10m grace, Min 8h/day, WFH Revoked', /10m grace/.test(await rowText('Habiba')) && /Min 8h\/day/.test(await rowText('Habiba')) && /Revoked/.test(await rowText('Habiba')), await rowText('Habiba'));
  H.check('before: the Grace Period Policy list shows +10m for Habiba', /\+10m/.test(await policyText('Habiba')), await policyText('Habiba'));

  // ── change three things in one save ──
  await openRules('Habiba');
  await page.locator('[data-testid="late-grace-input"]').fill('25');
  await page.locator('[data-testid="min-work-hours-input"]').fill('7');
  await page.locator('[data-testid="allow-wfh-toggle"]').first().click({ force: true });
  await page.locator('[data-testid="save-btn"]').first().click();
  await page.locator('[data-testid="schedule-editor-modal"]').waitFor({ state: 'detached', timeout: 15000 }).catch(() => {});

  // 1. the database
  await until(async () => (await sched()).lateGraceMinutes === 25);
  const s = await sched();
  H.check('saved: users/{uid} holds grace 25, min hours 7 and allowWFH', s.lateGraceMinutes === 25 && s.minWorkHours === 7 && (await H.readDoc('users', habiba.id)).allowWFH === true, JSON.stringify({ g: s.lateGraceMinutes, m: s.minWorkHours }));

  // 2. the screen, no reload
  const shown = await until(async () => /25m grace/.test(await rowText('Habiba')), 8000);
  H.check('NO reload: the table row shows 25m grace', shown, await rowText('Habiba'));
  H.check('NO reload: the table row shows Min 7h/day', /Min 7h\/day/.test(await rowText('Habiba')), await rowText('Habiba'));
  H.check('NO reload: WFH Access shows Granted', /Granted/.test(await rowText('Habiba')), await rowText('Habiba'));
  H.check('NO reload: the Grace Period Policy list shows +25m for Habiba', /\+25m/.test(await policyText('Habiba')), await policyText('Habiba'));
  H.check('another person\'s row is untouched (SYID still 15m grace)', /15m grace/.test(await rowText('SYID')), await rowText('SYID'));

  // 3. a reload must agree (the old hrms_employees copy says 10)
  await H.go(page, '/hrms/shifts', 8000);
  H.check('after a reload the row still shows 25m grace', /25m grace/.test(await rowText('Habiba')), await rowText('Habiba'));
  H.check('after a reload the Grace Period Policy list still shows +25m', /\+25m/.test(await policyText('Habiba')), await policyText('Habiba'));

  // 4. Cancel changes nothing
  await openRules('Habiba');
  await page.locator('[data-testid="late-grace-input"]').fill('5');
  await page.locator('[data-testid="cancel-btn"]').first().click();
  await page.waitForTimeout(1500);
  H.check('Cancel: the row still shows 25m grace and the database still holds 25', /25m grace/.test(await rowText('Habiba')) && (await sched()).lateGraceMinutes === 25, await rowText('Habiba'));

  await adm.browser.close();

  // ── 5. same tab, after HR saved that person's PROFILE first ──
  // A profile save keeps a copy of the whole employee (old schedule included) for the rest of the tab session.
  // A later schedule save must still win on screen, with and without a reload.
  H.reseed();
  const adm2 = await H.openApp({ as: 'admin' });
  const p2 = adm2.page;
  await H.go(p2, '/hrms/employees', 8000);
  await p2.locator('tr:has-text("Habiba") button:has-text("Edit")').first().click(); await p2.waitForTimeout(2000);
  const editBtn = p2.locator('.hrms-profile-modal button:has-text("Edit")').first();
  if (await editBtn.count()) { await editBtn.click(); await p2.waitForTimeout(800); }
  await p2.locator('.hrms-profile-modal button:has-text("Save Changes")').first().click(); await p2.waitForTimeout(3500);
  await H.go(p2, '/hrms/shifts', 8000);
  const row2 = async () => ((await p2.locator('tr:has-text("Habiba")').first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
  H.check('after a profile save: the Shifts row still shows the current 10m grace', /10m grace/.test(await row2()), await row2());
  await p2.locator('tr:has-text("Habiba") button:has-text("View/Edit Rules")').first().click();
  await p2.locator('[data-testid="late-grace-input"]').waitFor({ timeout: 15000 });
  await p2.locator('[data-testid="late-grace-input"]').fill('30');
  await p2.locator('[data-testid="save-btn"]').first().click();
  await p2.locator('[data-testid="schedule-editor-modal"]').waitFor({ state: 'detached', timeout: 15000 }).catch(() => {});
  H.check('after a profile save: the new 30m grace shows with no reload', await until(async () => /30m grace/.test(await row2()), 8000), await row2());
  await H.go(p2, '/hrms/shifts', 8000);
  H.check('after a profile save: and still shows 30m after a reload (same tab)', /30m grace/.test(await row2()), await row2());
  await adm2.browser.close();

  process.exit(H.summary('shifts-schedule') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
