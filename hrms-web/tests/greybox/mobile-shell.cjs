/**
 * Shell on every screen size. [grey-box][layout]
 * Admin and staff: the page never scrolls sideways, the bell opens a panel that stays inside the screen, and tapping a
 * notification lands on its page. Screenshots in tests/greybox/shots/ for a visual pass. Emulator only.
 */
const H = require('./harness.cjs');
const { doc, setDoc, Timestamp } = require('firebase/firestore');
const fs = require('fs'); const path = require('path');

const OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const VIEWPORTS = [[320, 700], [360, 800], [390, 844], [430, 932], [768, 1024], [1024, 768], [1366, 768]];
const ADMIN_PAGES = ['dashboard', 'attendance', 'leave', 'employees', 'payroll', 'recruitment', 'settings'];

(async () => {
  H.reseed();
  const admin = await H.db();
  await setDoc(doc(admin, 'hrms_notifications', 'n-hr'), { employeeId: 'HR', type: 'leave', title: 'New leave request', body: 'Habiba: 1 day(s) Casual', link: '/hrms/leave', read: false, createdAt: Timestamp.now() });
  const emp = (await H.readAll('hrms_employees')).find((e) => /habiba/i.test(e.email || ''));
  await setDoc(doc(admin, 'hrms_notifications', 'n-emp'), { employeeId: emp.employeeId, type: 'expense', title: 'Expense claim approved', body: '₹500 — Taxi', link: '/hrms/portal/my_expenses', read: false, createdAt: Timestamp.now() });

  const overflow = (p) => p.evaluate(() => {
    const wide = [...document.querySelectorAll('body *')].filter((el) => { const r = el.getBoundingClientRect(); return r.right > window.innerWidth + 1 && r.width > 0 && getComputedStyle(el).position !== 'fixed'; })
      .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}`).slice(0, 5);
    return { scrollX: document.documentElement.scrollWidth - window.innerWidth, main: (document.querySelector('.hrms-main')?.scrollWidth || 0) - (document.querySelector('.hrms-main')?.clientWidth || 0), wide };
  });

  for (const [who, pages, link] of [['admin', ADMIN_PAGES, '/hrms/leave'], ['employee', ['portal/ess', 'portal/leaves', 'portal/my_expenses'], '/hrms/portal/my_expenses']]) {
    const a = await H.openApp({ as: who }); const p = a.page;
    for (const [w, h] of VIEWPORTS) {
      await p.setViewportSize({ width: w, height: h });
      for (const pg of pages) {
        await H.go(p, `/hrms/${pg}`, 2500);
        const o = await overflow(p);
        H.check(`${who} ${pg} @${w}: no sideways scroll`, o.scrollX <= 1 && o.main <= 1, JSON.stringify(o));
        await p.screenshot({ path: path.join(OUT, `${who}-${pg.replace('/', '-')}-${w}.png`) });
      }
      // bell
      await H.go(p, `/hrms/${pages[0]}`, 2500);
      const bell = p.locator('[data-testid="notification-bell"]');
      H.check(`${who} @${w}: bell visible`, await bell.isVisible());
      await bell.click(); await p.waitForTimeout(500);
      const panel = p.locator('.hrms-bell-panel');
      const box = await panel.boundingBox();
      H.check(`${who} @${w}: panel inside screen`, !!box && box.x >= 0 && box.x + box.width <= w + 1 && box.y + box.height <= h + 1, JSON.stringify(box));
      await p.screenshot({ path: path.join(OUT, `${who}-bell-${w}.png`) });
      const item = panel.locator('.hrms-bell-item').first();
      H.check(`${who} @${w}: has a notification`, (await item.count()) > 0);
      if (await item.count()) {
        await item.click(); await p.waitForTimeout(1500);
        H.check(`${who} @${w}: tap opens ${link}`, p.url().includes(link), p.url());
      }
    }
    await a.browser.close();
  }
  process.exit(H.summary('mobile-shell') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
