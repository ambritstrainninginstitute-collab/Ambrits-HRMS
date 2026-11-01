/** Every screen, admin and employee, desktop and phone: not blank, no crash, no raw yyyy-mm-dd on screen, no sideways scroll. */
const H = require('./harness.cjs');

const ADMIN_PAGES = ['dashboard', 'hrdashboard', 'attendance', 'shifts', 'leave', 'employees', 'organization', 'payroll', 'payroll/payment', 'payroll/history', 'payroll/payslip', 'expenses', 'recruitment', 'onboarding', 'offboarding', 'documents', 'letters', 'helpdesk', 'assets', 'reports', 'settings'];
const PORTAL_PAGES = ['portal', 'portal/ess'];

async function sweep(as, pages, width) {
  const { browser, page } = await H.openApp({ as });
  await page.setViewportSize({ width, height: 800 });
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message.slice(0, 120)));
  for (const p of pages) {
    errs.length = 0;
    await H.go(page, `/hrms/${p}`, 3500);
    const r = await page.evaluate(() => {
      const t = document.body.innerText;
      return { len: t.trim().length, crash: /something went wrong|application error|cannot read/i.test(t), iso: [...new Set(t.match(/\b20\d\d-\d\d-\d\d\b/g) || [])].slice(0, 3), over: document.documentElement.scrollWidth - innerWidth };
    });
    H.check(`${as} ${width}px ${p}`, r.len >= 40 && !r.crash && !r.iso.length && r.over <= 2 && !errs.length, `len=${r.len} over=${r.over} iso=${r.iso} ${errs[0] || ''}`);
  }
  await browser.close();
}

(async () => {
  H.reseed();
  await sweep('admin', ADMIN_PAGES, 1280);
  await sweep('admin', ADMIN_PAGES, 390);
  await sweep('employee', PORTAL_PAGES, 1280);
  await sweep('employee', PORTAL_PAGES, 390);
  process.exit(H.summary('page-sweep') ? 0 : 1);
})().catch((e) => { console.error('SUITE ERROR', e.message); H.summary('page-sweep'); process.exit(2); });
