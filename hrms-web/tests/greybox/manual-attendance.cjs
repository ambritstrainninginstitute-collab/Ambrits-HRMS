/**
 * Admin sets attendance by hand. [black-box][grey-box][regression]
 * The case that started it: an employee came to work but forgot to punch, the client saw her and gave the times, and HR
 * could not turn the Absent day into Present because an Absent day has no record to edit.
 *  - an Absent day can be filled in: it becomes Present with the typed times, as ONE record under the employee's id
 *  - a reason is required for a new entry; check-out must be after check-in
 *  - a check-in after the grace time is saved as Late, an on-time one as Present (also when re-edited, so a stale Late goes)
 *  - an existing record's times can be corrected and the hours follow
 *  - an approved-leave day is refused with a clear message
 *  - the employee is told, the calendar and the Present Days count follow
 * Emulator only (the late alert and push live in cloud functions, which the emulator does not run).
 */
const { doc, setDoc, deleteDoc, collection, getDocs, query, where } = require('firebase/firestore');
const H = require('./harness.cjs');

const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hhmm = (ms) => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

(async () => {
  H.reseed();
  const fs = await H.db();
  const uid = 'uid-manual-nadia';
  const days = [];
  for (let i = 2; days.length < 4; i++) { // the last four weekdays, two or more days back
    const d = new Date(); d.setDate(d.getDate() - i);
    if (d.getDay() >= 1 && d.getDay() <= 5) days.push(d);
  }
  const [D1, D2, D3, D4] = days.map(key); // D1 absent -> present, D2 absent -> late, D3 refused, D4 approved leave
  const created = new Date(); created.setDate(created.getDate() - 60);

  await setDoc(doc(fs, 'users', uid), {
    name: 'Nadia Farooq', employeeId: 'AMB-007', hikvisionId: '10', email: 'nadiafarooq@ambrits.local', role: 'employee',
    status: 'active', branchId: 'main', createdAt: created,
  });
  await setDoc(doc(fs, 'attendance', D4, 'records', uid), {
    userId: uid, employeeId: 'AMB-007', employeeName: 'Nadia Farooq', date: D4, status: 'leave', workStatus: 'on_leave',
    checkInTime: null, checkOutTime: null,
  });

  const { browser, page, leaks } = await H.openApp({ as: 'admin' });
  const recOf = async (dk) => (await H.readAttendance(dk)).filter((r) => r.employeeId === 'AMB-007' || r.userId === uid);
  const cellOf = (dk) => page.locator('.hrms-cal-modal .calendar-day-cell:not(.cell-other-month)', { has: page.locator(`.day-number:text-is("${Number(dk.slice(8))}")`) }).first();
  const openCorrect = async (dk) => { await cellOf(dk).click(); await page.waitForTimeout(600); await page.locator('[data-testid="correct-btn"]').first().click(); await page.waitForTimeout(800); };
  const save = async () => { await page.locator('button[type="submit"]').first().click(); await page.waitForTimeout(4000); };
  const presentCount = async () => parseInt((await page.locator('.hrms-cal-modal .hrms-cal-stats > div').first().innerText()).split('\n')[0], 10);

  try {
    await H.go(page, '/hrms/attendance', 9000);
    await page.locator('.org-section-tab', { hasText: 'Staff Directory' }).first().click(); await page.waitForTimeout(2500);
    await page.locator('input[placeholder*="Search staff"]').first().fill('Nadia').catch(() => {});
    await page.waitForTimeout(1500);
    const historyBtn = page.locator('xpath=//h4[contains(.,"Nadia")]/ancestor::div[.//button[contains(.,"History")]][1]//button[contains(.,"History")]').first();
    H.check('the employee is in the attendance directory', (await historyBtn.count()) > 0);
    await historyBtn.click(); await page.waitForTimeout(6000);

    // ── the 18th: an Absent day with no record ──
    H.check('the day with no punch shows as Absent', /cell-absent/.test(await cellOf(D1).getAttribute('class')));
    const before = await presentCount();
    await openCorrect(D1);
    H.check('the editor opens as "Add Attendance" for that day', /Add Attendance/.test(await page.innerText('body')));
    H.check('and explains that saving marks the day Present', (await page.locator('[data-testid="manual-attendance-note"]').count()) === 1);
    const times = page.locator('input[type="time"]');
    await times.nth(0).fill('09:10'); await times.nth(1).fill('17:40'); // 09:10 is inside shift start 09:00 + 15 min grace

    await page.locator('button[type="submit"]').first().click(); await page.waitForTimeout(1200);
    H.check('a reason is required: nothing is saved without it', (await recOf(D1)).length === 0);

    await page.locator('[data-testid="admin-note"]').fill('Forgot to punch; client saw her in office');
    await save();
    let r = (await recOf(D1))[0] || {};
    H.check('ONE record now exists for that day, under the employee id', (await recOf(D1)).length === 1 && r.id === uid, `id=${r.id}`);
    H.check('it is Present, not Late', r.status === 'present', `status=${r.status}`);
    H.check('check-in 09:10 and check-out 17:40 saved as local times', r.checkInTimeMs && hhmm(r.checkInTimeMs) === '09:10' && r.checkOutTimeMs && hhmm(r.checkOutTimeMs) === '17:40', `${r.checkInTimeMs && hhmm(r.checkInTimeMs)} / ${r.checkOutTimeMs && hhmm(r.checkOutTimeMs)}`);
    H.check('hours worked are 8.5', Number(r.totalHours) === 8.5 && r.sessions && r.sessions.length === 1, `totalHours=${r.totalHours}`);
    H.check('it carries the employee identity payroll and reports match on', r.userId === uid && r.employeeId === 'AMB-007' && r.employeeName === 'Nadia Farooq');
    H.check('it is marked manual, edited by admin, with the reason', r.manualEntry === true && r.editedByAdmin === true && r.source === 'Manual (Admin)' && /client saw her/.test(r.adminEditNote || ''));
    H.check('the calendar turns the day Present', /cell-present/.test(await cellOf(D1).getAttribute('class')), await cellOf(D1).getAttribute('class'));
    H.check('the Present Days count goes up', (await presentCount()) === before + 1, `${before} -> ${await presentCount()}`);
    const notes = (await getDocs(query(collection(fs, 'notifications'), where('userId', '==', uid)))).docs.map((d) => d.data());
    H.check('the employee is notified of the entry', notes.some((n) => n.type === 'time_adjusted' && n.date === D1), JSON.stringify(notes.map((n) => n.title)));

    // ── a late entry is saved as Late, and does not double up ──
    await openCorrect(D2);
    await page.locator('input[type="time"]').nth(0).fill('11:30'); await page.locator('input[type="time"]').nth(1).fill('18:30');
    await page.locator('[data-testid="admin-note"]').fill('Came after a bank visit; client confirmed');
    await save();
    r = (await recOf(D2))[0] || {};
    H.check('a check-in after the grace time is saved as Late', (await recOf(D2)).length === 1 && r.status === 'late', `status=${r.status}`);
    H.check('Late still counts as attended', (await presentCount()) === before + 2, `${before} -> ${await presentCount()}`);

    // ── re-edit: a stale Late goes when the time is corrected to on time ──
    await openCorrect(D2);
    H.check('re-opening an existing record says "Adjust", not "Add"', /Adjust Attendance Time/.test(await page.innerText('body')));
    await page.locator('input[type="time"]').nth(0).fill('09:00'); await page.locator('input[type="time"]').nth(1).fill('17:30');
    await save();
    r = (await recOf(D2))[0] || {};
    H.check('correcting it to on time turns Late into Present, on the same record', (await recOf(D2)).length === 1 && r.status === 'present' && hhmm(r.checkInTimeMs) === '09:00', `status=${r.status}`);
    H.check('hours follow the new times (8.5)', Number(r.totalHours) === 8.5, `totalHours=${r.totalHours}`);

    // ── negative: check-out before check-in ──
    await openCorrect(D3);
    await page.locator('input[type="time"]').nth(0).fill('18:00'); await page.locator('input[type="time"]').nth(1).fill('09:00');
    await page.locator('[data-testid="admin-note"]').fill('Typed the times the wrong way round');
    await save();
    H.check('check-out before check-in is refused with a message', /after check-in/i.test(await page.innerText('body')));
    H.check('and nothing was saved', (await recOf(D3)).length === 0);
    await page.locator('button:has-text("Cancel")').first().click(); await page.waitForTimeout(500);

    // ── approved leave is not overwritten ──
    await openCorrect(D4);
    await page.locator('input[type="time"]').nth(0).fill('09:30'); await page.locator('input[type="time"]').nth(1).fill('18:00');
    await save();
    r = (await recOf(D4))[0] || {};
    H.check('an approved-leave day is refused with a clear message', /approved leave/i.test(await page.innerText('body')));
    H.check('and stays leave with no times', r.status === 'leave' && !r.checkInTimeMs, `status=${r.status}`);

    H.check('no request reached the live project', leaks.length === 0, leaks.slice(0, 2).join(' | '));
  } catch (e) {
    H.check('suite ran without throwing', false, e.message);
  } finally {
    // the seeder does not remove extra documents, so leave nothing behind for the next suite
    for (const dk of days.map(key)) await deleteDoc(doc(fs, 'attendance', dk, 'records', uid)).catch(() => {});
    const mine = await getDocs(query(collection(fs, 'notifications'), where('userId', '==', uid)));
    for (const d of mine.docs) await deleteDoc(d.ref).catch(() => {});
    await deleteDoc(doc(fs, 'users', uid)).catch(() => {});
    await browser.close();
  }
  process.exit(H.summary('manual-attendance') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
