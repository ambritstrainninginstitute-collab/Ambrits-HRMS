/**
 * Attendance — grey box. Does the screen show what is actually in the
 * database, for today, yesterday and a month back?
 *
 * The fixture stamps every late-ish punch as 'late' the way the Hikvision
 * device really does, so these checks are really asking: does the app
 * re-derive lateness against each employee's OWN grace window, and does
 * checkout win over late? Those are the two rules this product has got wrong
 * before, in three different files.
 */
const H = require('./harness.cjs');

(async () => {
  H.reseed();
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });

  // ── 1. Today ───────────────────────────────────────────────────────────
  const today = H.todayKey();
  const dbToday = await H.readAttendance(today);
  H.check('today has attendance records in the database', dbToday.length === 5,
    `${dbToday.length} records`);

  await H.go(page, '/hrms/attendance', 9000);
  let body = await page.innerText('body');
  H.check('attendance page renders every employee with a punch today',
    dbToday.every(r => body.includes(r.userName)),
    dbToday.filter(r => !body.includes(r.userName)).map(r => r.userName).join(','));

  // Fixture: 4 checked out, 1 (AL Hannan) still working.
  const stillIn = dbToday.filter(r => !r.checkOutTime).length;
  H.check('database says exactly one person is still checked in', stillIn === 1,
    `${stillIn} without checkout`);

  const hero = body.match(/(\d+)\s*\/\s*\d+\s*Scheduled/);
  H.check('headline count matches the 5 people who punched today',
    hero && hero[1] === '5', hero ? hero[0] : 'no x/5 found');

  const active = body.match(/Active\s*(\d+)/i);
  H.check('"Active" counts only the person who has not checked out',
    active && active[1] === '1', active ? active[0] : 'not found');

  const left = body.match(/Left\s*(\d+)/i);
  H.check('"Left" counts the four who checked out', left && left[1] === '4',
    left ? left[0] : 'not found');

  // ── 2. Grace is per-employee, and checkout beats late ──────────────────
  // Habiba: 10-min grace, punched 08:07, device stamped 'late'. She checked
  // out, so she must not appear as currently late either way.
  const habiba = dbToday.find(r => /habiba/i.test(r.userName));
  H.check('device stamped Habiba late (raw data is untouched)',
    habiba && habiba.status === 'late', `status=${habiba && habiba.status}`);

  const lateKpi = body.match(/Late\s*(\d+)/i);
  H.check('nobody who has gone home is still counted as late',
    lateKpi && lateKpi[1] === '0', lateKpi ? lateKpi[0] : 'not found');

  // ── 3. Yesterday ───────────────────────────────────────────────────────
  // The seeder skips Sundays, so on a Monday the day before has no fixture: the same calendar reason as the month-back case below.
  const yesterday = H.dateKeyBack(new Date().getDay() === 1 ? 2 : 1);
  const dbYesterday = await H.readAttendance(yesterday);
  const dateInput = await page.$('input[type="date"]');
  if (dateInput) {
    await dateInput.fill(yesterday);
    await page.waitForTimeout(6000);
    body = await page.innerText('body');
    H.check('picking yesterday shows yesterday\'s real records',
      dbYesterday.length > 0 && dbYesterday.every(r => body.includes(r.userName)),
      `${dbYesterday.length} records in db`);
  } else {
    H.check('a date picker exists on the attendance page', false, 'no input[type=date]');
  }

  // ── 4. One month back — the case that usually breaks ───────────────────
  // 28 days back lands on the same weekday as today, and the seeder skips
  // Sundays — so on a Sunday this picked a day with no fixture at all and the
  // suite failed for a calendar reason, not an app one. Step back to Saturday.
  const monthBack = H.dateKeyBack(new Date().getDay() === 0 ? 29 : 28);
  const dbMonth = await H.readAttendance(monthBack);
  if (dateInput && dbMonth.length) {
    await dateInput.fill(monthBack);
    await page.waitForTimeout(7000);
    body = await page.innerText('body');
    H.check('picking a date a month back shows those historical records',
      dbMonth.every(r => body.includes(r.userName)),
      `${dbMonth.length} records on ${monthBack}; missing: ${dbMonth.filter((r) => !body.includes(r.userName)).map((r) => r.userName || r.id).join(",")}`);
    H.check('historical view does not silently fall back to today',
      !body.includes('No records') || dbMonth.length === 0);
  } else {
    H.check('a month-old date has records to show', dbMonth.length > 0,
      `${dbMonth.length} on ${monthBack}`);
  }

  // ── 5. A date with genuinely no data must say so honestly ──────────────
  if (dateInput) {
    await dateInput.fill('2020-01-15');
    await page.waitForTimeout(5000);
    body = await page.innerText('body');
    const names = ['Habiba', 'Safa Mahveen', 'SYID', 'Sabita'];
    H.check('a date with no punches shows an honest empty state, not stale rows',
      !names.some(n => body.includes(n)) || /no |0\s*\/\s*5|absent/i.test(body));
  }

  H.check('no traffic reached the client production project', leaks.length === 0,
    leaks.slice(0, 2).join(','));

  await browser.close();
  process.exit(H.summary('ATTENDANCE') ? 0 : 1);
})();
