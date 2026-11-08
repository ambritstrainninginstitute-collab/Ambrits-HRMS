/**
 * Screening by the client's budget, end to end, then: do the turned-down people land in Past Candidates? Emulator only.
 *
 * Per form, 12 real applications through the public form:
 *   G1-G4  GOOD, salary inside the client's budget      -> HR keeps them (Shortlisted / Interview / No Response / Selected)
 *   E1-E4  GOOD, salary ABOVE the client's budget       -> HR rates 4-5 stars, notes "good but over budget", REJECTS
 *   B1-B4  BAD fit (fresher, weak answers)              -> HR rates 1-2 stars and REJECTS (B4 never answers: No Response)
 * The "client's budget" is Admin/Counselor Rs 15,000-25,000 and Trainer Rs 25,000-40,000 (assumed, set below).
 * HR's decision is computed from each application's own answers (score + salary), not read from the test's plan, and is
 * compared with the plan, so a form that stored the wrong answers fails here.
 * Past Candidates must hold exactly the rejected + no-response people (18), none of the kept ones.
 */
const path = require('path');
const { chromium } = require('playwright');
const H = require('./harness.cjs');

const URL = H.APP_URL;
const FIX = path.join(__dirname, 'fixtures');
const BUDGET = { admin: [15000, 25000], trainer: [25000, 40000] };
const FIRST = ['Ayesha', 'Imran', 'Fatima', 'Rahul', 'Sana', 'Karthik', 'Zainab', 'Vikram', 'Nida', 'Arjun', 'Meera', 'Tariq'];
const LAST = ['Siddiqui', 'Khan', 'Begum', 'Reddy', 'Parveen', 'Rao', 'Sultana', 'Naidu', 'Fathima', 'Kumar', 'Iyer', 'Ali'];
const PROFILES = ['G1', 'G2', 'G3', 'G4', 'E1', 'E2', 'E3', 'E4', 'B1', 'B2', 'B3', 'B4']; // order = applicant index
// What HR does with each profile: final stage (+ stars and note for the rejected).
const PLAN = {
  G1: { stage: 'Shortlisted' }, G2: { stage: 'Interview' }, G3: { stage: 'No Response' }, G4: { stage: 'Selected' },
  E1: { stage: 'Rejected', stars: 5, note: 'Excellent, but wants more than our budget' }, E2: { stage: 'Rejected', stars: 5, note: 'Very strong, salary too high' },
  E3: { stage: 'Rejected', stars: 4, note: 'Good trainer, asks above band' }, E4: { stage: 'Rejected', stars: 4, note: 'Good, over budget' },
  B1: { stage: 'Rejected', stars: 1, note: 'Not suitable' }, B2: { stage: 'Rejected', stars: 2, note: 'Weak answers' },
  B3: { stage: 'Rejected', stars: 2, note: 'Fresher, poor communication' }, B4: { stage: 'No Response' },
};
const SALARY = {
  admin: { G: ['18000', '20000', '22000', '24000'], E: ['35000', '38000', '42000', '50000'], B: ['12000', '14000', '16000', '18000'] },
  trainer: { G: ['28000', '32000', '35000', '38000'], E: ['50000', '55000', '60000', '70000'], B: ['15000', '18000', '20000', '22000'] },
};
const GOOD = /^(Yes|Very confident|More than 4 years|5\+ years|3 - 5 years|Immediately|Immediately available|Excellent|Both online|Both online & offline|1 year or more|Balanced)/i;
const BAD = /^(No$|Not confident|Fresher|0 - 1 year|Need Training|With training|More than 15|Less than 6 months|Depends|None)/i;

const person = (kind, i) => {
  const p = PROFILES[i];
  return { p, name: `${FIRST[i]} ${LAST[i]} ${kind === 'admin' ? 'A' : 'T'}${p}`, phone: `97${kind === 'admin' ? 1 : 2}${String(2000000 + i * 4111).slice(-7)}`,
    email: `screen.${kind}.${p.toLowerCase()}@example.com`, salary: SALARY[kind][p[0]][Number(p[1]) - 1] };
};

async function fillPage(page, me, kind) {
  const good = me.p[0] !== 'B';
  for (const field of await page.locator('.gf-q').all()) {
    const label = (await field.innerText()).split('\n')[0];
    if (await field.locator('input[type="file"]').count()) {
      await field.locator('input[type="file"]').setInputFiles(path.join(FIX, /photo/i.test(label) ? 'dummy.png' : 'dummy.pdf'));
    } else if (await field.locator('input[type="radio"]').count()) {
      const r = field.locator('input[type="radio"]');
      const n = await r.count();
      const labels = await field.locator('label:has(input[type="radio"])').allInnerTexts();
      if (/^\d+$/.test((labels[0] || '').trim()) || (labels.some((t) => /^\s*\d\s*$/.test(t)) && n === 5)) { // 1-5 scale
        const lowIsGood = /communication skills/i.test(label); // admin form: 1 = Excellent
        await r.nth(good === lowIsGood ? 0 : n - 1).check();
      } else {
        const want = good ? GOOD : BAD;
        let idx = labels.findIndex((t) => want.test(t.trim()));
        if (idx < 0) idx = good ? 0 : n - 1;
        await r.nth(idx).check();
      }
    } else if (await field.locator('input[type="checkbox"]').count() > 1) {
      const b = field.locator('input[type="checkbox"]');
      await b.nth(0).check(); if (good) await b.nth(1).check();
    } else if (await field.locator('input[type="checkbox"]').count() === 1) {
      await field.locator('input[type="checkbox"]').check();
    } else if (await field.locator('textarea').count()) {
      await field.locator('textarea').fill(good ? 'Consistent record, 4 years at one institute, no long breaks.' : 'Not much to say.');
    } else if (await field.locator('input[type="text"]').count()) {
      const v = /full name/i.test(label) ? me.name : /mobile|whatsapp/i.test(label) ? me.phone : /email/i.test(label) ? me.email
        : /salary/i.test(label) ? me.salary : /location|city/i.test(label) ? 'Hyderabad' : /^age/i.test(label) ? '27' : 'n/a';
      await field.locator('input[type="text"]').first().fill(v);
    }
  }
}

// HR's screening rule, run on the stored answers: points for strong answers, and is the salary inside the budget?
const GOOD_ANS = /^(Yes|Very confident|More than 4 years|5\+ years|3 - 5 years|Immediately|Immediately available|Excellent|Both online & offline)/i;
const BAD_ANS = /^(No|Not confident|Fresher|0 - 1 year|Need Training|With training|Depends)/i;
function screen(responses, kind) {
  let pts = 0;
  for (const r of responses) {
    const a = Array.isArray(r.answer) ? r.answer[0] : r.answer;
    if (r.questionId === 'expectedSalary' || typeof a !== 'string') continue;
    if (GOOD_ANS.test(a)) pts++; else if (BAD_ANS.test(a)) pts--;
  }
  const sal = Number(String(responses.find((r) => r.questionId === 'expectedSalary')?.answer || '').replace(/\D/g, ''));
  const [lo, hi] = BUDGET[kind];
  const strong = pts >= 3;
  return { pts, sal, verdict: !strong ? 'B' : sal > hi || sal < lo * 0.5 ? 'E' : 'G' };
}

(async () => {
  H.reseed();
  await H.setStagePassword();
  const browser = await chromium.launch({ headless: true });
  const hr = await (await browser.newContext({ serviceWorkers: 'block' })).newPage();
  const ids = {};
  try {
    await hr.goto(URL + '/', { waitUntil: 'domcontentloaded' }); await hr.waitForTimeout(3000);
    await hr.fill('input[placeholder*="mail" i], input[type="text"]', 'admin@ambrits.test');
    await hr.fill('input[type="password"]', 'TestAdmin123!');
    await hr.click('button[type="submit"]'); await hr.waitForTimeout(7000);

    for (const [title, tpl, dept] of [['Admission Counselor', 'admin_counselor', 'Student Counseling & Admissions'], ['IELTS Trainer', 'trainer', 'Academic Faculty']]) {
      await hr.goto(URL + '/hrms/recruitment', { waitUntil: 'domcontentloaded' }); await hr.waitForTimeout(5000);
      await hr.click('button:has-text("New Form")');
      const m = hr.locator('.hrms-modal-overlay');
      await m.locator('label:has-text("Role / form title") input').fill(title);
      await m.locator('label:has-text("Department") input').fill(dept);
      await m.locator('label:has-text("Start from") select').selectOption(tpl);
      await hr.waitForTimeout(1500);
      await m.locator('button:has-text("Create as draft")').click(); await hr.waitForTimeout(2500);
      await hr.locator('.hrms-job-item', { hasText: title }).first().locator('button:has-text("Open form")').click(); await hr.waitForTimeout(2000);
      ids[tpl] = ((await H.readAll('hrms_job_postings')).find((j) => j.title === title) || {}).id;
    }
    H.check('both forms open', !!ids.admin_counselor && !!ids.trainer);

    // 1. Applicants fill the public forms.
    for (const [tpl, kind] of [['admin_counselor', 'admin'], ['trainer', 'trainer']]) {
      for (let i = 0; i < PROFILES.length; i++) {
        const me = person(kind, i);
        const ctx = await browser.newContext({ serviceWorkers: 'block' }); const ap = await ctx.newPage();
        try {
          await ap.goto(`${URL}/apply/${ids[tpl]}`, { waitUntil: 'domcontentloaded' });
          await ap.waitForSelector('[data-testid="apply-progress"]', { timeout: 20000 });
          const total = Number(((await ap.locator('[data-testid="apply-progress"]').innerText()).match(/of (\d+)/) || [])[1]);
          for (let p = 1; p <= total; p++) {
            await fillPage(ap, me, kind);
            await ap.click(p < total ? 'button:has-text("Next")' : 'button[type="submit"], .gf-btn:last-of-type');
            await ap.waitForTimeout(p < total ? 450 : 2500);
          }
          await ap.waitForSelector('[data-testid="apply-done"]', { timeout: 30000 });
        } catch (e) { H.check(`${kind} ${me.p} submitted`, false, e.message.split('\n')[0]); }
        await ctx.close();
      }
    }
    const cands = (await H.readAll('hrms_candidates')).filter((c) => /[AT][GEB]\d$/.test(c.name));
    H.check('all 24 applications stored', cands.length === 24, `found ${cands.length}`);

    // 2. HR screens each one from its own stored answers and checks the verdict matches who they really are.
    const byKey = {}; const verdictBad = [];
    for (const c of cands) {
      const kind = / A[GEB]\d$/.test(c.name) ? 'admin' : 'trainer';
      const prof = c.name.slice(-2);
      const resp = (await H.readDoc('hrms_application_answers', c.id))?.responses || [];
      const v = screen(resp, kind);
      if (v.verdict !== prof[0]) verdictBad.push(`${c.name}: pts=${v.pts} salary=${v.sal} -> ${v.verdict}`);
      byKey[`${kind}-${prof}`] = c;
    }
    H.check('screening rule on the stored answers sorts all 24 into the right group (good / good-but-over-budget / bad)', verdictBad.length === 0, verdictBad.join(' | '));

    // 3. HR acts: rate + stage from the application popup.
    await hr.goto(URL + '/hrms/recruitment', { waitUntil: 'domcontentloaded' }); await hr.waitForTimeout(7000);
    const stageOfDb = async (c) => (await H.readDoc('hrms_candidates', c.id))?.status;
    const waitStage = async (c, want) => { for (let k = 0; k < 40; k++) { if ((await stageOfDb(c)) === want) return true; await hr.waitForTimeout(250); } return false; };
    for (const kind of ['admin', 'trainer']) {
      for (const prof of PROFILES) {
        const c = byKey[`${kind}-${prof}`]; const plan = PLAN[prof];
        await hr.locator(`[data-testid="candidate-${c.id}"] .hrms-ats-card-name`).click(); await hr.waitForTimeout(900);
        const modal = hr.locator('[data-testid="application-modal"]');
        if (plan.stars) {
          await modal.locator(`button[title="${plan.stars} star${plan.stars > 1 ? 's' : ''}"]`).click();
          await modal.locator('input[placeholder^="Note"]').fill(plan.note);
          await modal.locator('button:has-text("Save Rating")').click(); await hr.waitForTimeout(800);
        }
        await modal.locator('[data-testid="stage-select"]').selectOption(plan.stage);
        await (plan.stage === 'Rejected' ? H.confirmRejection(hr) : H.finishStageMove(hr, plan.stage)); // a move asks for the stage password, a rejection for its reason
        if (!(await waitStage(c, plan.stage))) H.check(`${kind} ${prof} moved to ${plan.stage}`, false, await stageOfDb(c));
        await hr.mouse.click(5, 5); await hr.waitForTimeout(500);
      }
    }

    // 4. Database truth: stage, stars and note stored for each.
    const wrong = [];
    for (const kind of ['admin', 'trainer']) for (const prof of PROFILES) {
      const c = byKey[`${kind}-${prof}`]; const plan = PLAN[prof]; const d = await H.readDoc('hrms_candidates', c.id);
      if (d.status !== plan.stage || (plan.stars && (d.rating !== plan.stars || d.ratingNote !== plan.note))) wrong.push(`${kind}-${prof}: ${d.status} ${d.rating} "${d.ratingNote}"`);
    }
    H.check('all 24 saved with the right stage, stars and note', wrong.length === 0, wrong.join(' | '));

    // 5. Past Candidates tab: exactly the rejected + no-response, none of the kept ones.
    await H.go(hr, '/hrms/recruitment', 7000);
    await hr.locator('button:has-text("Past Candidates")').click(); await hr.waitForTimeout(800);
    const tab = hr.locator('[data-testid="past-candidates"]');
    const cardOf = (k) => hr.locator(`[data-testid="talent-pool-${byKey[k].id}"]`);
    const shown = async (keys) => { const out = []; for (const k of keys) if ((await cardOf(k).count()) === 1) out.push(k); return out; };
    const all = ['admin', 'trainer'].flatMap((k) => PROFILES.map((p) => `${k}-${p}`));
    const pastKeys = all.filter((k) => ['Rejected', 'No Response'].includes(PLAN[k.split('-')[1]].stage));
    const keptKeys = all.filter((k) => !pastKeys.includes(k));
    H.check('Past Candidates holds all 18 turned-down / silent applicants', (await shown(pastKeys)).length === 18, `${(await shown(pastKeys)).length}/18`);
    H.check('none of the 6 kept candidates (shortlisted / interview / selected) is in Past Candidates', (await shown(keptKeys)).length === 0, (await shown(keptKeys)).join(', '));
    H.check('header counts: 14 rejected, 4 no response', /Rejected \(14\) and No response \(4\)/.test(await tab.innerText()), (await tab.innerText()).slice(0, 120));
    H.check('the 6 kept candidates are still on the hiring board in their stages', await (async () => {
      for (const kind of ['admin', 'trainer']) for (const [prof, col] of [['G1', 'Shortlisted'], ['G2', 'Interview'], ['G4', 'Selected']]) {
        await hr.locator('button:has-text("Pipeline")').first().click(); await hr.waitForTimeout(500);
        if ((await hr.locator(`[data-testid="stage-${col}"] [data-testid="candidate-${byKey[`${kind}-${prof}`].id}"]`).count()) !== 1) return false;
      }
      return true;
    })());
    await hr.locator('button:has-text("Past Candidates")').click(); await hr.waitForTimeout(600);

    // newest decision first ("Freshly rejected ... at the very top"; stars have their own filter below): the trainers were turned down last, B3 the very last
    const names = await hr.locator('[data-testid^="talent-pool-"] .hrms-ats-card-name').allInnerTexts();
    const latest = ['B3', 'B2', 'B1', 'E4', 'E3', 'E2', 'E1'].map((p) => byKey[`trainer-${p}`].name);
    H.check('freshly rejected are listed first, newest first', names.slice(0, 7).join() === latest.join(), names.slice(0, 7).join(', '));

    await hr.selectOption('select[aria-label="Rating"]', '4'); await hr.waitForTimeout(300);
    const four = await hr.locator('[data-testid^="talent-pool-"]').count();
    H.check('"4+ stars" shows exactly the 8 over-budget people worth calling back', four === 8 && (await shown(all.filter((k) => /-E\d$/.test(k)))).length === 8, `count=${four}`);
    await hr.selectOption('select[aria-label="Rating"]', '0');
    await hr.selectOption('select[aria-label="Outcome"]', 'No Response'); await hr.waitForTimeout(300);
    H.check('"No response only" shows the 4 who never replied (G3 + B4, both forms)', (await hr.locator('[data-testid^="talent-pool-"]').count()) === 4
      && (await shown(['admin-G3', 'admin-B4', 'trainer-G3', 'trainer-B4'])).length === 4);
    await hr.selectOption('select[aria-label="Outcome"]', '');
    await hr.selectOption('select[aria-label="Position"]', 'IELTS Trainer'); await hr.waitForTimeout(300);
    H.check('position filter splits by form (9 trainer)', (await hr.locator('[data-testid^="talent-pool-"]').count()) === 9, `count=${await hr.locator('[data-testid^="talent-pool-"]').count()}`);
    await hr.selectOption('select[aria-label="Position"]', '');

    const e1 = await cardOf('admin-E1').innerText();
    H.check('a card shows stars, the note and the contact details', /★★★★★/.test(e1) && /Excellent, but wants more than our budget/.test(e1) && /screen\.admin\.e1@example\.com/.test(e1) && /Rejected/.test(e1), e1.replace(/\s+/g, ' ').slice(0, 160));

    // 6. Budget goes up: reopen the best over-budget applicant. Gone from Past Candidates, back on the board, stars + note kept.
    await hr.locator(`[data-testid="reopen-${byKey['trainer-E1'].id}"]`).click();
    await H.confirmStageMove(hr);
    H.check('Reopen puts the over-budget trainer back as Applied', await waitStage(byKey['trainer-E1'], 'Applied'));
    const d = await H.readDoc('hrms_candidates', byKey['trainer-E1'].id);
    H.check('their stars and note are kept after reopening', d.rating === 5 && d.ratingNote === PLAN.E1.note, `${d.rating} ${d.ratingNote}`);

    // 7. A fresh page load tomorrow: same 17 in Past Candidates.
    await hr.goto(URL + '/hrms/recruitment', { waitUntil: 'domcontentloaded' }); await hr.waitForTimeout(7000);
    await hr.locator('button:has-text("Past Candidates")').click(); await hr.waitForTimeout(800);
    H.check('after a reload Past Candidates still holds 17 (18 minus the reopened one)', (await hr.locator('[data-testid^="talent-pool-"]').count()) === 17, `count=${await hr.locator('[data-testid^="talent-pool-"]').count()}`);
  } catch (err) { H.check('suite ran without throwing', false, err.message.split('\n')[0]); }
  finally { const ok = H.summary('bulk-screening'); await browser.close(); process.exit(ok ? 0 : 1); }
})();

