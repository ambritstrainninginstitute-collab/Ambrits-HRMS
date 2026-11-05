/**
 * Loads a real build under the exact CSP header in firebase.json and reports anything it blocks. The only difference from
 * production: localhost emulators are added to connect-src. Needs `npx vite build --mode emulator --outDir dist-csp` first
 * (plus copying dist-csp/index.html to dist-csp/hrms.html if not created) and the emulators running. Serves hosting's rewrites itself.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const dist = path.join(root, process.env.CSP_DIST || 'dist-csp');
const hosting = JSON.parse(fs.readFileSync(path.join(root, '..', 'firebase.json'), 'utf8')).hosting;
const policy = hosting.headers.flatMap((h) => h.headers).find((h) => h.key === 'Content-Security-Policy').value;
const served = policy.replace('connect-src', 'connect-src http://localhost:* http://127.0.0.1:* ws://localhost:* ws://127.0.0.1:*');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/json', '.json': 'application/json', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(dist, url);
  let target = file;
  if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    target = path.join(dist, /^\/(hrms|apply)/.test(url) ? 'hrms.html' : 'index.html');
  }
  const headers = { 'Content-Type': TYPES[path.extname(target)] || 'application/octet-stream', 'Content-Security-Policy': served };
  if (path.extname(target) !== '.html') { res.writeHead(200, headers); fs.createReadStream(target).pipe(res); return; }
  // The emulator-mode build adds one inline script (service worker purge, vite.config.js) that production does not have.
  res.writeHead(200, headers);
  res.end(fs.readFileSync(target, 'utf8').replace(/<script>\s*\(function \(\) \{\s*if \(!\('serviceWorker'[\s\S]*?<\/script>/, ''));
});

const PORT = 3055;
process.env.GREYBOX_URL = `http://localhost:${PORT}`;
const H = require('./harness.cjs');

const PAGES = ['/hrms', '/hrms/attendance', '/hrms/employees', '/hrms/payroll', '/hrms/recruitment', '/hrms/letters', '/hrms/documents', '/hrms/settings', '/hrms/reports', '/hrms/forms'];

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  H.reseed();
  H.check('the policy allows no inline or eval script', !/script-src[^;]*unsafe/.test(policy), policy.match(/script-src[^;]*/)[0]);

  const { browser, page } = await H.openApp({ as: 'admin' });
  const violations = [];
  await page.exposeFunction('__csp', (v) => violations.push(v));
  const listen = () => page.evaluate(() => document.addEventListener('securitypolicyviolation', (e) => window.__csp(`${e.violatedDirective} ${e.blockedURI} @${location.pathname}`)));
  page.on('console', (m) => { if (/Content Security Policy/.test(m.text())) violations.push(m.text().slice(0, 200)); });
  H.check('sign-in works under the policy', /hrms|dashboard|Attendance/i.test(await page.innerText('body')));

  await H.go(page, '/hrms', 3000);
  H.check('HRMS title set from the external head script', (await page.title()) === 'Ambrits HRMS', await page.title());
  for (const p of PAGES) {
    await H.go(page, p, 3000);
    await listen();
    await page.waitForTimeout(1500);
    H.check(`${p} renders`, !/Something went wrong|Encountered an Issue/.test(await page.innerText('body')));
  }
  await H.go(page, '/apply/none', 3000);
  H.check('the public apply route renders', (await page.innerText('body')).trim().length > 0);
  H.check('nothing was blocked', violations.length === 0, [...new Set(violations)].slice(0, 8).join(' | '));
  await browser.close();
  server.close();
  process.exit(H.summary('csp') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
