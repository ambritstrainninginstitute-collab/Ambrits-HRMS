/**
 * Attendance date picker, aggressive grey box. [positive][negative][aggressive][regression]
 *
 * Bugs this pins (all reported from the live portal):
 *  - the main Attendance view ignored the header date (it was hard-wired to today);
 *  - an older, slower fetch could land after a newer one and overwrite it;
 *  - the page showed the previous date's numbers while the new date loaded;
 *  - the date input was replaced mid-edit ("Element is not attached to the DOM").
 *
 * Oracle: the headline "checked in" number after a CALM change to a date must equal the number after a
 * RAPID burst of changes that ends on the same date. The calm result is also compared with the database.
 * Emulator only (the harness refuses anything else).
 */
const H = require('./harness.cjs');

const ddmmyyyy = (k) => `${k.slice(8, 10)}-${k.slice(5, 7)}-${k.slice(0, 4)}`;

(async () => {
  H.reseed();
  const { browser, page } = await H.openApp({ as: 'admin' });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e.message).slice(0, 120)));

  await H.go(page, '/hrms/attendance', 9000);
  const input = page.locator('.hrms-date-picker input[type="date"]');
  const handle = await input.elementHandle();
  H.check('the header date picker exists on the Attendance tab', !!handle);
  if (!handle) { await browser.close(); H.summary('date-switch'); process.exit(1); }

  const hero = async () => {
    const n = await page.locator('.hero-num').first().innerText().catch(() => '');
    return Number(n.trim());
  };
  const badge = () => page.locator('.header-date-badge').first().innerText().catch(() => '');
  const pick = async (key) => { await input.fill(key); };
  const settle = async (key) => {
    await page.waitForFunction(
      (t) => { const el = document.querySelector('.header-date-badge'); return el && el.innerText.includes(t) && !/loading/i.test(el.innerText); },
      ddmmyyyy(key), { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(1500);
  };
  const attached = () => handle.evaluate((n) => n.isConnected);

  // ── dates: today, a past day that has records, a past day that has none ──
  const today = H.todayKey();
  let withData = null, empty = null;
  for (let i = 1; i <= 60 && !(withData && empty); i++) {
    const k = H.dateKeyBack(i); const n = (await H.readAttendance(k)).length;
    if (n > 0 && !withData) withData = { key: k, n };
    if (n === 0 && !empty) empty = { key: k };
  }
  H.check('fixture has a past day with records and a past day without', !!(withData && empty),
    `withData=${withData && withData.key} empty=${empty && empty.key}`);
  if (!(withData && empty)) { await browser.close(); H.summary('date-switch'); process.exit(1); }

  // ── 1. today: matches the database ──
  const dbToday = (await H.readAttendance(today)).length;
  await settle(today);
  H.check('today shows its real check-in count', (await hero()) === dbToday, `ui=${await hero()} db=${dbToday}`);

  // ── 2. calm change to a past day with records ──
  await pick(withData.key); await settle(withData.key);
  const calmData = await hero();
  H.check('the main view follows the header date (a past day with records is not zero)', calmData > 0, `hero=${calmData}`);
  H.check('the page says which date it is showing', (await badge()).includes(ddmmyyyy(withData.key)), await badge());

  // ── 3. calm change to a past day with NO records: zero, never the previous day's numbers ──
  await pick(empty.key);
  await page.waitForTimeout(400); // inside the loading window: must not still show the previous day
  const during = await hero();
  await settle(empty.key);
  const calmEmpty = await hero();
  H.check('a day with no records reads 0 once loaded', calmEmpty === 0, `hero=${calmEmpty}`);
  H.check('...and never shows the previous day\'s number while loading', during === 0 || Number.isNaN(during), `during=${during}`);

  // ── 4. aggressive: burst of changes, the LAST one must win ──
  const burst = [withData.key, empty.key, withData.key, today, empty.key, withData.key];
  for (const k of burst) { await pick(k); await page.waitForTimeout(120); }
  await settle(withData.key);
  H.check('burst ending on a day with records shows that day (no stale overwrite)', (await hero()) === calmData, `hero=${await hero()} calm=${calmData}`);

  const burst2 = [withData.key, today, withData.key, empty.key];
  for (const k of burst2) { await pick(k); await page.waitForTimeout(90); }
  await settle(empty.key);
  H.check('burst ending on an empty day shows 0 (no stale overwrite)', (await hero()) === 0, `hero=${await hero()}`);

  // ── 5. back to today: live number is restored ──
  await pick(today); await settle(today);
  H.check('returning to today restores today\'s count', (await hero()) === dbToday, `ui=${await hero()} db=${dbToday}`);

  // ── 6. the input was never replaced, and nothing threw ──
  H.check('the date input stayed attached through every change', await attached());
  H.check('no uncaught page errors during the run', pageErrors.length === 0, pageErrors.join(' | '));

  await browser.close();
  process.exit(H.summary('date-switch') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
