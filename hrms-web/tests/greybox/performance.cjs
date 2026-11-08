/**
 * Performance and Team were removed from the portals at the client's request (commit a82bebf). The old goal / appraisal flow
 * can no longer be reached, so this suite now pins the request itself: the URL must not open the page, an admin lands on the
 * dashboard, and neither module is offered in the navigation. Emulator only.
 */
const H = require('./harness.cjs');

async function run() {
  H.reseed();
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });
  try {
    for (const path of ['/hrms/performance', '/hrms/team']) {
      await H.go(page, path, 6000);
      const landed = new URL(page.url()).pathname;
      H.check(`${path} no longer opens a page: the admin is sent to the dashboard`, /^\/hrms\/dashboard/.test(landed), landed);
    }
    const nav = await page.locator('nav, aside').allInnerTexts();
    H.check('neither Performance nor Team is offered in the navigation', !/\b(Performance|Team Management)\b/i.test(nav.join(' ')), nav.join(' ').replace(/\s+/g, ' ').slice(0, 120));
    H.check('No traffic reached production', leaks.length === 0, leaks.join(','));
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await browser.close();
  }
  process.exit(H.summary('PERFORMANCE') ? 0 : 1);
}

run();
