/**
 * A new hire scanned on the biometric machine. [black-box][grey-box][regression]
 * The cloud function creates the person (users doc with an AMB id, hikvisionId, autoProvisionedFromHikvision) and today's
 * punch the first time an unknown face scans. This writes exactly those documents, then checks what HR sees:
 *  - the new person is in the employee list and in today's attendance, and the headline counts include them
 *  - HR can open their calendar, correct the punch times, and the times are saved as LOCAL (India) times
 *  - saving an unchanged record does not move it (the editor used to save the typed time as UTC, +5:30 every save)
 * Emulator only.
 */
const { doc, setDoc, deleteDoc } = require('firebase/firestore');
const H = require('./harness.cjs');

(async () => {
  H.reseed();
  const fs = await H.db();
  const today = H.todayKey();
  const uid = 'uid-new-hire-zainab';
  const inAt = new Date(); inAt.setHours(10, 20, 0, 0); // 10:20 punch
  await setDoc(doc(fs, 'users', uid), {
    name: 'Zainab Qureshi', employeeId: 'AMB-006', hikvisionId: '9', email: 'zainabqureshi@ambrits.local', role: 'employee',
    status: 'active', branchId: 'main', allowWFH: true, autoProvisionedFromHikvision: true, createdAt: new Date(),
  });
  await setDoc(doc(fs, 'attendance', today, 'records', uid), {
    userId: uid, employeeId: 'AMB-006', hikvisionId: '9', employeeName: 'Zainab Qureshi', date: today,
    checkInTime: inAt.toISOString(), checkInTimeMs: inAt.getTime(), checkOutTime: null, checkOutTimeMs: null,
    status: 'late', workStatus: 'working', platform: 'biometric', isVirtual: false, devicePunch: true, deviceSerial: 'TEST', verifyMode: 'face', branchId: 'main',
  });

  const { browser, page, leaks } = await H.openApp({ as: 'admin' });

  // ── employee list ──
  await H.go(page, '/hrms/employees', 8000);
  let body = await page.innerText('body');
  H.check('new hire appears in the HRMS employee list', /Zainab Qureshi/.test(body));
  H.check('and has an Edit / Profile (or Complete Profile) button so HR can fill in their details',
    (await page.locator('tr:has-text("Zainab Qureshi") button:has-text("Profile"), tr:has-text("Zainab Qureshi") button:has-text("Edit")').count()) > 0);

  // the yellow banner HR uses to finish a machine-added person's profile, with the shared-password button
  await H.go(page, '/hrms/dashboard', 7000);
  body = await page.innerText('body');
  H.check('the New Hardware Joiner banner lists the new hire', /New Hardware Joiner/i.test(body) && /Zainab Qureshi/.test(body));
  H.check('and offers Complete Profile and Set password', (await page.locator('.hrms-hardware-joiner-chip:has-text("Zainab") button:has-text("Complete Profile")').count()) > 0 && (await page.locator('.hrms-hardware-joiner-chip:has-text("Zainab") button:has-text("Set password")').count()) > 0);

  // ── today's attendance ──
  await H.go(page, '/hrms/attendance', 9000);
  body = await page.innerText('body');
  H.check('new hire\'s biometric punch shows in today\'s attendance', /Zainab Qureshi/.test(body));
  // 5 seeded staff + the owner (kept in the Attendance roster on purpose, see isExcludedAccount) + the new hire
  H.check('headline now counts 7 staff', /\/\s*7(?!\d)/.test(body), (body.match(/(\d+)\s*\/\s*(\d+)/) || [''])[0].replace(/\s+/g, ' '));

  // ── open their calendar and correct the punch ──
  await page.locator('.org-section-tab', { hasText: 'Staff Directory' }).first().click(); await page.waitForTimeout(2500);
  await page.locator('input[placeholder*="Search staff"]').first().fill('Zainab').catch(() => {});
  await page.waitForTimeout(1500);
  // the directory is a grid of person cards: take the "History" button of the card whose heading is the new hire
  const historyBtn = page.locator('xpath=//h4[contains(.,"Zainab")]/ancestor::div[.//button[contains(.,"History")]][1]//button[contains(.,"History")]').first();
  H.check('new hire is in the attendance directory', (await historyBtn.count()) > 0);
  await historyBtn.click(); await page.waitForTimeout(6000);
  const dayNum = String(new Date().getDate());
  const cell = page.locator('.hrms-cal-modal .calendar-day-cell:not(.cell-other-month)', { has: page.locator(`.day-number:text-is("${dayNum}")`) }).first();
  H.check('today shows on their calendar', (await cell.count()) > 0);
  await cell.click(); await page.waitForTimeout(800);
  const correct = page.locator('[data-testid="correct-btn"]');
  H.check('HR sees a Correct button for the day', (await correct.count()) > 0);
  H.check('only Correct is offered (no Force Checkout / Verify / Convert)', (await page.locator('[data-testid="force-checkout-btn"], [data-testid="verify-missed-checkout-btn"], [data-testid="convert-to-leave-btn"]').count()) === 0);

  await correct.first().click(); await page.waitForTimeout(800);
  const times = page.locator('input[type="time"]');
  H.check('the editor opens with the punch time prefilled in local time', (await times.first().inputValue()) === '10:20', await times.first().inputValue());
  await times.nth(0).fill('09:30'); await times.nth(1).fill('18:00');
  await page.locator('textarea').first().fill('Machine missed the real arrival; verified on CCTV');
  await page.locator('button[type="submit"]').first().click(); await page.waitForTimeout(4000);

  let rec = (await H.readAttendance(today)).find((r) => r.id === uid) || {};
  const at = (ms) => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  H.check('check-in saved as 09:30 local time', rec.checkInTimeMs && at(rec.checkInTimeMs) === '09:30', rec.checkInTimeMs && at(rec.checkInTimeMs));
  H.check('check-out saved as 18:00 local time', rec.checkOutTimeMs && at(rec.checkOutTimeMs) === '18:00', rec.checkOutTimeMs && at(rec.checkOutTimeMs));
  H.check('hours worked recomputed (8.5)', Number(rec.totalHours) === 8.5, `totalHours=${rec.totalHours}`);
  H.check('the record is marked as edited by admin, with the note', rec.editedByAdmin === true && /CCTV/.test(rec.adminEditNote || ''));

  // ── saving again without changing anything must not move the time ──
  await page.waitForTimeout(1500);
  await page.locator('.hrms-cal-modal .calendar-day-cell:not(.cell-other-month)', { has: page.locator(`.day-number:text-is("${dayNum}")`) }).first().click();
  await page.locator('[data-testid="correct-btn"]').first().click(); await page.waitForTimeout(800);
  H.check('re-opening shows the saved 09:30 (not shifted)', (await page.locator('input[type="time"]').first().inputValue()) === '09:30', await page.locator('input[type="time"]').first().inputValue());
  await page.locator('button[type="submit"]').first().click(); await page.waitForTimeout(3500);
  rec = (await H.readAttendance(today)).find((r) => r.id === uid) || {};
  H.check('an unchanged re-save leaves the times exactly where they were', at(rec.checkInTimeMs) === '09:30' && at(rec.checkOutTimeMs) === '18:00', `${at(rec.checkInTimeMs)} / ${at(rec.checkOutTimeMs)}`);
  H.check('no request reached the live project', leaks.length === 0, leaks.slice(0, 2).join(' | '));

  // the seeder does not remove extra documents, so leave nothing behind for the next suite
  await deleteDoc(doc(fs, 'attendance', today, 'records', uid)); await deleteDoc(doc(fs, 'users', uid));
  await browser.close();
  process.exit(H.summary('new-joiner') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
