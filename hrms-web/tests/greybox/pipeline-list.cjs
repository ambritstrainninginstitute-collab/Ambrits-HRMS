/**
 * Pipeline "List" view: the live applicants as a flat list (same kind of list as Past Candidates). [grey-box]
 *  - Board/List toggle switches the pipeline view; List shows only people still in the pipeline (not closed)
 *  - newest application is first (someone who applied just now is at the top)
 *  - search and the stage filter narrow the list; a stage move here persists to Firestore and the board agrees
 *  - a rejected person leaves the list (moves to Past Candidates)
 * Emulator only.
 */
const H = require('./harness.cjs');
const { doc, setDoc, Timestamp } = require('firebase/firestore');

const mins = (n) => Timestamp.fromDate(new Date(Date.now() - n * 60000));
const CANDS = [
  { id: 'pl-new',   name: 'Zara Newest',   position: 'Trainer',   status: 'Applied',     submittedAt: mins(1) },
  { id: 'pl-mid',   name: 'Omar Middle',   position: 'Trainer',   status: 'Screening',   submittedAt: mins(120) },
  { id: 'pl-old',   name: 'Hana Oldest',   position: 'Counselor', status: 'Interview',   submittedAt: mins(5000) },
  { id: 'pl-gone',  name: 'Rafi Rejected', position: 'Trainer',   status: 'Rejected',    submittedAt: mins(300) },
  { id: 'pl-ancient', name: 'Anu Ancient', position: 'Counselor', status: 'Applied',   submittedAt: mins(60 * 24 * 60) }, // an earlier hiring round: 60 days ago
];

(async () => {
  H.reseed();
  await H.setStagePassword();
  const admin = await H.db();
  for (const c of CANDS) await setDoc(doc(admin, 'hrms_candidates', c.id), { ...c, email: `${c.id}@example.com`, phone: '9876500000', source: 'Careers Site', jobId: 'x' });

  const a = await H.openApp({ as: 'admin' }); const p = a.page; const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const until = async (fn, ms = 20000) => { const t = Date.now(); for (;;) { try { if (await fn()) return true; } catch { /* retry */ } if (Date.now() - t > ms) return false; await p.waitForTimeout(400); } };
  await H.go(p, '/hrms/recruitment', 6000);

  // one view at a time, switched by Board / List
  const view = (name) => p.locator('.ats-switch button', { hasText: name }).click();
  H.check('the board is shown', await until(async () => (await p.locator('[data-testid="stage-Applied"]').count()) === 1));
  H.check('the list is not shown with the board', (await p.locator('[data-testid="pipeline-list"]').count()) === 0);
  await view('List');
  H.check('List shows the list and hides the board', await until(async () => (await p.locator('[data-testid="pipeline-list"]').count()) === 1 && (await p.locator('[data-testid="stage-Applied"]').count()) === 0));

  const rowIds = () => p.locator('[data-testid^="pipeline-row-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid').replace('pipeline-row-', '')));
  const mine = (r) => r.filter((id) => id.startsWith('pl-')); // the seed carries other demo applicants too; test against our own
  const period = p.locator('[data-testid="pipeline-period"]');
  H.check('the date filter opens on All time', (await period.inputValue()) === 'all');
  await period.selectOption('30');
  H.check('active applicants are listed, the rejected one is not', await until(async () => { const r = mine(await rowIds()); return r.length === 3 && !r.includes('pl-gone'); }), (await rowIds()).join(','));
  H.check('newest application comes before older ones', mine(await rowIds()).join(',') === 'pl-new,pl-mid,pl-old', (await rowIds()).join(','));
  // hiring rounds: Last 30 days is the current round
  H.check('Last 30 days: the 60-day-old applicant is not in the list', !(await rowIds()).includes('pl-ancient'));
  const heads = await p.locator('[data-testid="pipeline-month"]').allInnerTexts();
  H.check('applicants sit under a "Month Year · count" heading', heads.length >= 1 && heads.every((h) => /^[A-Z][a-z]+ 20\d\d · \d+$/.test(h.trim())), heads.join(' | '));
  await period.selectOption('earlier');
  H.check('Earlier shows the old applicant and none of the current round', await until(async () => { const r = mine(await rowIds()); return r.join(',') === 'pl-ancient'; }), mine(await rowIds()).join(','));
  await period.selectOption('all');
  H.check('All time shows everyone, newest first', await until(async () => mine(await rowIds()).join(',') === 'pl-new,pl-mid,pl-old,pl-ancient'), mine(await rowIds()).join(','));
  await period.selectOption('30');

  // search
  await p.locator('[data-testid="pipeline-list-search"]').fill('Omar');
  H.check('search narrows to the one match', await until(async () => (await rowIds()).join(',') === 'pl-mid'));
  await p.locator('[data-testid="pipeline-list-search"]').fill('');

  // stage filter
  await p.locator('[data-testid="pipeline-list"] select[aria-label="Stage"]').selectOption('Interview');
  H.check('stage filter shows only that stage', await until(async () => (await rowIds()).join(',') === 'pl-old'));
  await p.locator('[data-testid="pipeline-list"] select[aria-label="Stage"]').selectOption('');

  // advance a stage from the list; it persists and the board (same page) agrees
  await p.locator('[data-testid="advance-pl-new"]').click();
  await H.finishStageMove(p, 'Screening'); // every move asks for the stage password
  H.check('Advance from the list persists to Firestore', await until(async () => (await H.readDoc('hrms_candidates', 'pl-new'))?.status === 'Screening'));
  await view('Board');
  H.check('the board shows the moved candidate in Screening', await until(async () => (await p.locator('[data-testid="stage-Screening"] [data-testid="candidate-pl-new"]').count()) === 1));

  // reject from the list -> leaves the list, lands in Past Candidates
  await view('List');
  await H.cardAction(p.locator('[data-testid="pipeline-row-pl-mid"]'), 'Reject candidate');
  await H.confirmRejection(p); // a rejection asks for its reason
  H.check('Reject removes the person from the list', await until(async () => (await p.locator('[data-testid="pipeline-row-pl-mid"]').count()) === 0));
  H.check('Reject is saved as Rejected', await until(async () => (await H.readDoc('hrms_candidates', 'pl-mid'))?.status === 'Rejected'));

  H.check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await a.browser.close();
  process.exit(H.summary('pipeline-list') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
