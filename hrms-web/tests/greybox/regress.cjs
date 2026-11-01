/**
 * One command for the browser regression: npm run test:regress [-- suite suite]
 * Runs suites one at a time, because each reseeds the same emulator. Exits 1 if any fails.
 * Needs the emulators with Functions and vite --mode emulator on :3001 (see hiring-e2e.cjs).
 */
const { spawnSync } = require('child_process');
const path = require('path');

const DEFAULT = ['careers-ats', 'past-candidates', 'walkin-candidates', 'payroll', 'payroll-status', 'pay-undo-refresh', 'pay-and-sections', 'hiring-e2e', 'page-sweep'];
const suites = process.argv.slice(2).length ? process.argv.slice(2) : DEFAULT;
const failed = [];
for (const s of suites) {
  console.log(`\n##### ${s}`);
  const { status } = spawnSync('node', [path.join(__dirname, `${s}.cjs`)], { stdio: 'inherit' });
  if (status !== 0) failed.push(`${s} (exit ${status})`);
}
console.log(`\n##### ${suites.length - failed.length}/${suites.length} suites passed${failed.length ? `; failed: ${failed.join(', ')}` : ''}`);
process.exit(failed.length ? 1 : 0);
