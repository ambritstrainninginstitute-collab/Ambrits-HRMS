/**
 * Moves the 30 applicants made by bulk-applicants.cjs through the hiring board. Runs bulk-applicants.cjs itself first (it reseeds):
 * a suite run in between (bulk-screening) reseeds and wipes them.
 * Per form: 3 stay Applied, 3 -> Screening, 2 -> Shortlisted, 2 -> Interview, 1 -> Selected, 1 -> Offer, 1 -> Joined (hired),
 * 1 -> Rejected via the ✕ button, 1 moved forward then rejected, and one stepped back with ←.
 * After each batch: Firestore status, column placement on a fresh page load, rejected list, "filled" count on the job.
 */
const { chromium } = require('playwright');
const { spawnSync } = require('child_process');
const path = require('path');
const H = require('./harness.cjs');
const URL = H.APP_URL;
const N = 15;
const STAGES = ['Applied', 'Screening', 'Shortlisted', 'Interview', 'Selected', 'Offer', 'Joined'];
// applicant index (1-based) -> final stage
const PLAN = { 1: 'Applied', 2: 'Applied', 3: 'Applied', 4: 'Screening', 5: 'Screening', 6: 'Screening', 7: 'Shortlisted', 8: 'Shortlisted',
  9: 'Interview', 10: 'Interview', 11: 'Selected', 12: 'Offer', 13: 'Joined', 14: 'Rejected', 15: 'Rejected' };
const back = 6; // #6 goes Applied -> Screening -> Shortlisted, then ← to Screening
const lateReject = 15; // #15 goes to Interview first, then ✕

(async () => {
  spawnSync('node', [path.join(__dirname, 'bulk-applicants.cjs')], { stdio: 'ignore' }); // its own checks report in its own run; found-30 below catches a short set
  await H.setStagePassword();
  const browser = await chromium.launch({ headless: true });
  const hr = await (await browser.newContext({ serviceWorkers: 'block' })).newPage();
  const board = async () => { await hr.goto(URL + '/hrms/recruitment', { waitUntil: 'domcontentloaded' }); await hr.waitForTimeout(6500); };
  try {
    await hr.goto(URL + '/', { waitUntil: 'domcontentloaded' });
    await hr.waitForTimeout(3000);
    await hr.fill('input[placeholder*="mail" i], input[type="text"]', 'admin@ambrits.test');
    await hr.fill('input[type="password"]', 'TestAdmin123!');
    await hr.click('button[type="submit"]');
    await hr.waitForTimeout(7000);

    const jobs = await H.readAll('hrms_job_postings');
    const cands = await H.readAll('hrms_candidates');
    const byKey = {}; // 'A5' / 'T5' -> candidate
    for (const [kind, title, tag] of [['admin', 'Admission Counselor', 'A'], ['trainer', 'IELTS Trainer', 'T']]) {
      const job = jobs.find((j) => j.title === title);
      for (const c of cands.filter((x) => x.jobId === job?.id)) { const m = c.name.match(/([AT])(\d+)$/); if (m && m[1] === tag) byKey[m[1] + m[2]] = c; }
    }
    H.check('all 30 applicants found to move', Object.keys(byKey).length === 30, `found ${Object.keys(byKey).length}`);

    await board();
    const card = (c) => hr.locator(`[data-testid="candidate-${c.id}"]`);
    const stageNow = async (c) => (await H.readAll('hrms_candidates')).find((x) => x.id === c.id)?.status;
    const waitFor = async (c, want) => { for (let k = 0; k < 40; k++) { if ((await stageNow(c)) === want) return true; await hr.waitForTimeout(250); } return false; };
    // Every move asks for the stage password (Interview / Offer then their own popup); a rejection asks for its reason.
    const confirm = (want) => (want === 'Rejected' ? H.confirmRejection(hr) : H.finishStageMove(hr, want));
    const click = async (c, title, want) => { await H.cardAction(card(c), title); await confirm(want); await waitFor(c, want); await hr.waitForTimeout(400); };
    const advance = async (c, steps, from = 0) => { for (let s = 0; s < steps; s++) await click(c, 'Advance candidate to next stage', STAGES[from + s + 1]); };

    for (const tag of ['A', 'T']) {
      for (let i = 1; i <= N; i++) {
        const c = byKey[tag + i]; const target = PLAN[i];
        if (i === back) { await advance(c, 2); await click(c, 'Move candidate to previous stage', 'Screening'); continue; }
        if (i === lateReject) { await advance(c, 3); await click(c, 'Reject candidate', 'Rejected'); continue; }
        if (target === 'Rejected') { await click(c, 'Reject candidate', 'Rejected'); continue; }
        await advance(c, STAGES.indexOf(target));
      }
    }
    await hr.waitForTimeout(2500);

    // Firestore truth.
    const after = await H.readAll('hrms_candidates');
    const stat = (c) => (after.find((x) => x.id === c.id) || {}).status;
    for (const tag of ['A', 'T']) {
      const wrong = [];
      for (let i = 1; i <= N; i++) { const got = stat(byKey[tag + i]); if (got !== PLAN[i] && !(PLAN[i] === 'Applied' && (got === 'Applied' || got === 'New' || got == null))) wrong.push(`${tag}${i}: want ${PLAN[i]} got ${got}`); }
      H.check(`${tag === 'A' ? 'admin' : 'trainer'}: all 15 saved in the right stage (incl. step-back and late reject)`, wrong.length === 0, wrong.join(' | '));
    }

    // Fresh page load = what HR sees next day. Check column placement for every applicant.
    await board();
    for (const tag of ['A', 'T']) {
      const wrong = [];
      for (let i = 1; i <= N; i++) {
        const c = byKey[tag + i]; const want = PLAN[i];
        if (want === 'Rejected') {
          const inRej = await hr.locator('[data-testid="rejected-list"]', { hasText: c.name }).count();
          const onBoard = await card(c).count();
          if (!inRej || onBoard) wrong.push(`${tag}${i} rejected list=${inRej} still-on-board=${onBoard}`);
        } else {
          const inCol = await hr.locator(`[data-testid="stage-${want}"] [data-testid="candidate-${c.id}"]`).count();
          if (!inCol) wrong.push(`${tag}${i} not in ${want} column`);
        }
      }
      H.check(`${tag === 'A' ? 'admin' : 'trainer'}: after reload every applicant sits in the right column / rejected list`, wrong.length === 0, wrong.join(' | '));
    }

    // Column totals (both forms together; sample candidates make the Applied column larger, so >=).
    const want = {}; for (const i of Object.keys(PLAN)) want[PLAN[i]] = (want[PLAN[i]] || 0) + 2;
    for (const s of STAGES.slice(1)) {
      const n = await hr.locator(`[data-testid="stage-${s}"] [data-testid^="candidate-"]`).count();
      H.check(`${s} column holds at least ${want[s]} (both forms)`, n >= want[s], `n=${n}`);
    }
    const rej = await hr.locator('[data-testid="rejected-list"] button').count();
    H.check('rejected list holds at least 4 (2 per form)', rej >= 4, `n=${rej}`);

    // Hired count shown on each job ("1/N filled").
    await H.hiringSection(hr, 'forms');
    const filled = (await hr.locator('.hrms-jd-card, .hrms-job-item').allInnerTexts()).filter((t) => /filled/.test(t));
    H.check('each job shows 1 hired (Joined) in its "filled" count', filled.filter((t) => /(^|\s)1\/\d+ filled/.test(t)).length >= 2, filled.map((t) => (t.match(/\d+\/\d+ filled/) || ['?'])[0]).join(', '));

    // Hiring (Joined) auto-creates a Probation employee and an onboarding checklist.
    const emps = await H.readAll('hrms_employees').catch(() => []);
    for (const k of ['A13', 'T13']) {
      const e = emps.find((x) => x.name === byKey[k].name);
      H.check(`${k} (Joined) became an employee in Probation`, e?.status === 'Probation', e ? e.status : 'no employee');
    }
    for (const k of ['A12', 'A14', 'T7']) H.check(`${k} (not hired) did NOT become an employee`, !emps.some((x) => x.name === byKey[k].name));

    // Popup stage dropdown path: change #1 admin to Interview, then to Rejected, via the applicant popup.
    const c1 = byKey.A1;
    await card(c1).locator('.hrms-ats-card-name').click();
    await hr.waitForTimeout(1200);
    const sel = hr.locator('[data-testid="application-modal"] select').first();
    await sel.selectOption('Interview');
    await confirm('Interview');
    H.check('popup dropdown moves A1 to Interview', await waitFor(c1, 'Interview'), await stageNow(c1));
    await sel.selectOption('Rejected');
    await confirm('Rejected');
    H.check('popup dropdown rejects A1', await waitFor(c1, 'Rejected'), await stageNow(c1));

    // Rejected applicant stays openable and keeps their answers.
    await hr.mouse.click(5, 5); await hr.waitForTimeout(600);
    await board();
    await hr.locator('[data-testid="rejected-list"] button', { hasText: byKey.T14.name }).click();
    await hr.waitForTimeout(1200);
    const modal = await hr.locator('[data-testid="application-modal"]').innerText();
    H.check('a rejected applicant can still be opened with their details', modal.includes(byKey.T14.name) && modal.includes('trainer-14'), modal.slice(0, 100).replace(/\s+/g, ' '));

    const ok = H.summary('bulk-stages');
    await browser.close();
    process.exit(ok ? 0 : 1);
  } catch (err) {
    H.check('suite ran without throwing', false, err.message.split('\n')[0]);
    H.summary('bulk-stages');
    await browser.close();
    process.exit(1);
  }
})();
