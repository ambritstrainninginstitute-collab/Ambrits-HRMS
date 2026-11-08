/**
 * Phone usability, measured not eyeballed. [black-box][regression]
 * The plain "page does not scroll sideways" check passes even when a wide table scrolls inside its own box and shows one
 * name at a time. These assert what the client actually complained about at 390px:
 *  - incentive list: a real list (several students visible at once, nothing cut off at the right edge)
 *  - 90-day calendar: full screen, all seven weekday columns inside the screen, equal width, summary cards not clipped
 *  - section tabs: one swipeable row, not a tall stack
 * Emulator only.
 */
const { chromium } = require('playwright');
const H = require('./harness.cjs');

(async () => {
  H.reseed();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.goto(H.APP_URL + '/', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(3500);
  if (/Sign In|Email or Employee/i.test(await page.innerText('body'))) {
    await page.fill('input[placeholder*="mail" i], input[type="text"]', H.ADMIN.email);
    await page.fill('input[type="password"]', H.ADMIN.password);
    await page.click('button[type="submit"]'); await page.waitForTimeout(9000);
  }
  const VW = 390, VH = 844;

  // ── 1. Attendance section tabs ──
  await page.goto(H.APP_URL + '/hrms/attendance', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(7000);
  const tabs = await page.evaluate(() => {
    const t = [...document.querySelectorAll('.org-section-tab')].map((e) => e.getBoundingClientRect());
    const tops = new Set(t.map((r) => Math.round(r.top)));
    return { n: t.length, rows: tops.size };
  });
  H.check('attendance section tabs sit in ONE row (swipeable), not a tall stack', tabs.n >= 5 && tabs.rows === 1, `tabs=${tabs.n} rows=${tabs.rows}`);

  // ── 2. 90-day calendar ──
  await page.locator('.org-section-tab', { hasText: 'Staff Directory' }).first().click(); await page.waitForTimeout(3000);
  await page.locator('button:has-text("History & Cal")').first().click(); await page.waitForTimeout(7000);
  const cal = await page.evaluate(() => {
    const m = document.querySelector('.hrms-cal-modal'); if (!m) return null;
    const r = m.getBoundingClientRect();
    const wk = [...m.querySelectorAll('.weekday-header')].map((e) => e.getBoundingClientRect());
    const stats = [...m.querySelectorAll('.hrms-cal-stats > *')].map((e) => e.getBoundingClientRect());
    const widths = wk.map((x) => Math.round(x.width));
    return { modal: { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top) }, weekdays: wk.length, maxRight: Math.round(Math.max(...wk.map((x) => x.right))), widthSpread: Math.max(...widths) - Math.min(...widths), statRight: Math.round(Math.max(...stats.map((x) => x.right))), statCount: stats.length };
  });
  H.check('the 90-day calendar opens', !!cal);
  if (cal) {
    H.check('calendar modal fills the phone screen (not floating off screen)', cal.modal.w >= VW - 2 && cal.modal.h >= VH - 2 && cal.modal.top <= 1, JSON.stringify(cal.modal));
    H.check('all seven weekday columns are inside the screen', cal.weekdays === 7 && cal.maxRight <= VW, `columns=${cal.weekdays} rightmost edge=${cal.maxRight}px`);
    H.check('weekday columns are equal width', cal.widthSpread <= 2, `spread=${cal.widthSpread}px`);
    H.check('the six summary cards are not clipped at the right edge', cal.statCount === 6 && cal.statRight <= VW, `cards=${cal.statCount} rightmost=${cal.statRight}px`);
    // The client could only see one row (6-7 days) of the calendar on a phone. Guard the real symptom: every day of the range is shown and can be scrolled to.
    const days = await page.evaluate(() => {
      const m = document.querySelector('.hrms-cal-modal'); const head = m.querySelector('.hrms-cal-head'); const hh = head ? head.getBoundingClientRect().bottom : 0;
      const cells = [...m.querySelectorAll('.calendar-day-cell:not(.cell-other-month)')]; let ok = 0;
      const atOpen = cells.filter((c) => { const r = c.getBoundingClientRect(); return r.height > 0 && r.top >= hh - 1 && r.bottom <= innerHeight + 1; }).length; // days on screen the moment the popup opens
      for (const c of cells) { c.scrollIntoView({ block: 'nearest', behavior: 'instant' }); const mr = m.getBoundingClientRect(), r = c.getBoundingClientRect(); if (r.height > 0 && r.top >= Math.max(mr.top, 0, hh) - 1 && r.bottom <= Math.min(mr.bottom, innerHeight) + 1) ok++; }
      const title = (m.querySelector('[data-testid="calendar-month-title"]') || {}).innerText || '';
      return { cells: cells.length, reachable: ok, atOpen, title };
    });
    H.check('"Last 30 Days" shows exactly its 30 days (not just one month)', days.cells === 30, `days=${days.cells} title="${days.title}"`);
    H.check('every one of those days can be scrolled into view on the phone', days.reachable === days.cells, `reachable=${days.reachable}/${days.cells}`);
    H.check('at least two weeks of the calendar are on screen when the popup opens (not one row)', days.atOpen >= 14, `days on screen at open=${days.atOpen}`);
  }
  await page.keyboard.press('Escape'); await page.goto(H.APP_URL + '/hrms/payroll', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(9000);

  // ── 3. Incentive list ──
  const btn = page.locator('table button', { hasText: /in AIMS/i }).first();
  if (await btn.count()) {
    await btn.click(); await page.waitForTimeout(3000);
    const inc = await page.evaluate(() => {
      const body = document.querySelector('.hrms-inc-students'); if (!body) return null;
      // The emulator has no AIMS students, so the table holds only its one-line empty message. Fill it with 8 rows built like the app's own
      // (number, avatar + name + email, course, date, amount) so the real phone CSS is what gets measured.
      let fixture = false;
      if (body.querySelector('tbody td[colspan]')) {
        fixture = true;
        body.querySelector('tbody').innerHTML = Array.from({ length: 8 }, (_, i) => `<tr><td>${i + 1}</td><td><div style="display:flex;align-items:center;gap:10px"><div style="width:28px;height:28px;border-radius:50%;flex-shrink:0">S</div><div><strong style="display:block">Student ${i + 1}</strong><small>student${i}@example.com</small></div></div></td><td>IELTS Academic · Regular</td><td>12/10/2026</td><td>Rs 200</td></tr>`).join('');
      }
      const rows = [...body.querySelectorAll('tbody tr')].map((r) => r.getBoundingClientRect()).filter((r) => r.height > 0);
      const visible = rows.filter((r) => r.top >= 0 && r.bottom <= innerHeight);
      const m = document.querySelector('.hrms-inc-modal').getBoundingClientRect();
      return { fixture, total: rows.length, visible: visible.length, maxRight: Math.round(Math.max(...rows.map((r) => r.right))), rowH: Math.round(rows[0] ? rows[0].height : 0), modalH: Math.round(m.height) };
    });
    if (inc && inc.total > 0) {
      if (inc.fixture) console.log('NOTE  incentive rows: AIMS has no students in the emulator, so 8 rows built like the real ones were measured against the real phone CSS');
      H.check('incentive list shows several students at once (a list, not one name)', inc.visible >= 5, `visible=${inc.visible} of ${inc.total}`);
      H.check('no student row runs past the right edge', inc.maxRight <= VW, `rightmost=${inc.maxRight}px`);
      H.check('each student row is compact (under 90px)', inc.rowH > 0 && inc.rowH <= 90, `row height=${inc.rowH}px`);
      H.check('incentive modal fills the screen', inc.modalH >= VH - 2, `height=${inc.modalH}px`);
    } else H.check('incentive student list renders', false, 'no .hrms-inc-students rows (AIMS unreachable?)');
  } else H.check('an incentive button exists on the payroll sheet', false, 'none found');

  // ── 4. List screens: no table hides columns to the right, nothing clipped at the right edge ──
  for (const tab of ['employees', 'leave', 'team', 'expenses', 'performance', 'documents', 'assets']) {
    await page.goto(`${H.APP_URL}/hrms/${tab}`, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(6000);
    const m = await page.evaluate(() => {
      const scrolls = (el) => { for (let n = el.parentElement; n; n = n.parentElement) { const o = getComputedStyle(n).overflowX; if ((o === 'auto' || o === 'scroll') && n.scrollWidth > n.clientWidth + 2) return true; } return false; };
      const hiddenTables = [...document.querySelectorAll('.hrms-table-flush')].filter((c) => c.scrollWidth > c.clientWidth + 4).length;
      const clipped = [...document.querySelectorAll('.hrms-container *')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.right > innerWidth + 1 && !scrolls(el); }).length;
      return { hiddenTables, clipped };
    });
    H.check(`${tab}: list tables show every column on the phone (no sideways swipe)`, m.hiddenTables === 0, `tables scrolling sideways=${m.hiddenTables}`);
    H.check(`${tab}: nothing is clipped at the right edge`, m.clipped === 0, `clipped elements=${m.clipped}`);
  }

  await browser.close();
  process.exit(H.summary('phone-usability') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
