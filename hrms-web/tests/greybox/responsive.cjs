/**
 * Responsive sweep, every admin screen at phone (390px) and tablet (768px) width. [black-box][regression]
 *
 * Pins the bug that blanked the portal on phones (the sidebar stayed in the page flow and pushed everything off the
 * right edge) and the class around it: a screen that scrolls sideways, is blank, or whose mobile drawer does not work.
 * A wide table that scrolls INSIDE its own container is fine; only the page itself scrolling sideways is a failure.
 * Emulator only: it logs in with the harness's seeded test admin against APP_URL (default http://localhost:3001).
 */
const { chromium, webkit, devices } = require('playwright');
// RESP_ENGINE=webkit runs the same sweep in WebKit (the engine behind iPhone Safari) with a real iPhone profile.
const WEBKIT = process.env.RESP_ENGINE === 'webkit';
const H = require('./harness.cjs');

const TABS = ['dashboard', 'attendance', 'shifts', 'leave', 'hrdashboard', 'employees', 'team', 'organization', 'payroll',
  'expenses', 'performance', 'recruitment', 'onboarding', 'offboarding', 'documents', 'letters', 'helpdesk', 'assets', 'reports', 'settings'];
const SIZES = [{ w: 390, h: 844, label: 'phone 390px' }, { w: 768, h: 1024, label: 'tablet 768px' }];

// Which element pushes the page wider than the viewport, ignoring anything inside a container that scrolls on its own.
const probe = () => {
  const vw = window.innerWidth;
  const scrolls = (el) => { for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) { const o = getComputedStyle(n).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') return true; } return false; };
  const offenders = [];
  document.querySelectorAll('body *').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.right > vw + 1 && !scrolls(el) && getComputedStyle(el).position !== 'fixed') offenders.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} (right ${Math.round(r.right)})`);
  });
  const sb = document.querySelector('.hrms-sidebar');
  return {
    pageOverflow: document.documentElement.scrollWidth - vw,
    textLen: document.body.innerText.length,
    sidebarRight: sb ? Math.round(sb.getBoundingClientRect().right) : null,
    offenders: offenders.slice(0, 3),
  };
};

(async () => {
  H.reseed();
  const browser = await (WEBKIT ? webkit : chromium).launch();
  let failed = 0;

  for (const size of SIZES) {
    const ctx = await browser.newContext(WEBKIT && size.w < 900
      ? { ...devices['iPhone 13'], serviceWorkers: 'block' }
      : { viewport: { width: size.w, height: size.h }, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const errors = [];
    // WebKit's Windows build drops Firestore's long-polling channel and reports it as a page error; that is the
    // engine, not the app (Chromium shows none), so it is ignored in WebKit mode only.
    page.on('pageerror', (e) => { const m = String(e.message); if (WEBKIT && /(Listen|Write)\/channel|identitytoolkit|Load failed/.test(m)) return; errors.push(m.slice(0, 100)); });

    await page.goto(H.APP_URL + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(3500);
    if (/Sign In|Email or Employee/i.test(await page.innerText('body'))) {
      await page.fill('input[placeholder*="mail" i], input[type="text"]', H.ADMIN.email);
      await page.fill('input[type="password"]', H.ADMIN.password);
      await page.click('button[type="submit"]');
      await page.waitForTimeout(8000);
    }

    for (const tab of TABS) {
      await page.goto(`${H.APP_URL}/hrms/${tab}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await page.waitForTimeout(4500);
      const m = await page.evaluate(probe);
      const ok = m.pageOverflow <= 1 && m.textLen > 300;
      if (!ok) failed++;
      H.check(`${size.label}: /hrms/${tab} fits and is not blank`, ok,
        `overflow=${m.pageOverflow}px text=${m.textLen}${m.offenders.length ? ' offenders: ' + m.offenders.join('; ') : ''}`);
      if (size.w < 900) H.check(`${size.label}: /hrms/${tab} sidebar is off-canvas while closed`, m.sidebarRight !== null && m.sidebarRight <= 1, `sidebar right edge=${m.sidebarRight}`);
    }

    if (size.w < 900) { // the drawer opens, covers content, and closes again
      await page.goto(`${H.APP_URL}/hrms/dashboard`, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await page.waitForTimeout(4000);
      const toggle = page.locator('.hrms-mobile-bar button').first();
      H.check(`${size.label}: the menu button exists`, (await toggle.count()) > 0);
      if (await toggle.count()) {
        await toggle.click(); await page.waitForTimeout(600);
        H.check(`${size.label}: tapping the menu button opens the drawer`, await page.locator('.hrms-sidebar.open').count() > 0);
        // Tap the visible strip right of the drawer by screen coordinates, the way a finger does (an element-relative
        // click is unreliable in WebKit's mobile viewport).
        await page.mouse.click(page.viewportSize().width - 12, 400);
        const closed = await page.waitForFunction(() => !document.querySelector('.hrms-sidebar.open'), null, { timeout: 4000 }).then(() => true).catch(() => false);
        H.check(`${size.label}: tapping outside closes the drawer`, closed);
      }
    }
    H.check(`${size.label}: no uncaught page errors while visiting every screen`, errors.length === 0, [...new Set(errors)].slice(0, 3).join(' | '));
    await ctx.close();
  }

  await browser.close();
  process.exit(H.summary(WEBKIT ? 'responsive (WebKit/iPhone)' : 'responsive') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
