/**
 * Walk-ins and online-form applicants, handled together. Emulator only.
 * Form side: 2 seeded applicants + 2 REAL public-form submissions (signed out). Walk-in side: people typed in through
 * "Add Walk-in" (hiring board / Application Forms card) and "Add Past Candidate" (Past Candidates tab).
 * Checks what is stored, where each person shows (board, Past Candidates), that stage moves, Joined -> employee,
 * reject / no-reply / reopen / interview scheduling work the same for both, and that EVERY count on screen
 * (job cards, HR dashboard chips, Applicants card + drawer, source filter) equals what is in Firestore.
 */
const path = require('path');
const { chromium } = require('playwright');
const H = require('./harness.cjs');

const URL = H.APP_URL;
const FIX = path.join(__dirname, 'fixtures');
const J1 = 'JOB-DEMO-01'; // IELTS Speaking Evaluator: published, has a form
const J2 = 'JOB-DEMO-02'; // Academic Counselor: draft, no form open (walk-ins only)
const CLOSED = ['Rejected', 'No Response'];
const STAGES = ['Applied', 'Screening', 'Shortlisted', 'Interview', 'Selected', 'Offer', 'Joined'];
const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

// Fill every question on the current page of the public form for applicant `me`.
async function fillPage(page, me, i) {
  for (const field of await page.locator('.gf-q').all()) {
    const label = (await field.innerText()).split('\n')[0];
    if (await field.locator('input[type="file"]').count()) {
      await field.locator('input[type="file"]').setInputFiles(path.join(FIX, /photo/i.test(label) ? 'dummy.png' : 'dummy.pdf'));
    } else if (await field.locator('input[type="radio"]').count()) {
      const r = field.locator('input[type="radio"]');
      await r.nth(i % (await r.count())).check();
    } else if (await field.locator('input[type="checkbox"]').count() > 1) {
      await field.locator('input[type="checkbox"]').nth(i % (await field.locator('input[type="checkbox"]').count())).check();
    } else if (await field.locator('input[type="checkbox"]').count() === 1) {
      await field.locator('input[type="checkbox"]').check();
    } else if (await field.locator('textarea').count()) {
      await field.locator('textarea').fill(`Answer ${me.tag}: ${i + 1} years, notice ${i * 5} days.`);
    } else if (await field.locator('input[type="text"]').count()) {
      const v = /full name/i.test(label) ? me.name : /mobile|whatsapp/i.test(label) ? me.phone : /email/i.test(label) ? me.email
        : /location|city/i.test(label) ? me.area : /^age/i.test(label) ? me.age : /salary/i.test(label) ? `${20000 + i * 1500}`
        : `${label.slice(0, 18)} ${me.tag}`;
      await field.locator('input[type="text"]').first().fill(v);
    }
  }
}

async function applyOnline(browser, me, i) {
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  const ap = await ctx.newPage();
  const errs = [];
  ap.on('pageerror', (e) => errs.push(e.message));
  try {
    await ap.goto(`${URL}/apply/${J1}`, { waitUntil: 'domcontentloaded' });
    await ap.waitForSelector('[data-testid="apply-progress"]', { timeout: 20000 });
    const total = Number(((await ap.locator('[data-testid="apply-progress"]').innerText()).match(/of (\d+)/) || [])[1]);
    for (let p = 1; p <= total; p++) {
      await fillPage(ap, me, i);
      await ap.click(p < total ? 'button:has-text("Next")' : 'button[type="submit"], .gf-btn:last-of-type');
      await ap.waitForTimeout(p < total ? 500 : 3000);
    }
    await ap.waitForSelector('[data-testid="apply-done"]', { timeout: 30000 });
    return errs.length === 0;
  } catch (e) {
    console.log('  online apply failed:', e.message.split('\n')[0], await ap.locator('.apply-error').innerText().catch(() => ''));
    return false;
  } finally { await ctx.close(); }
}

(async () => {
  H.reseed();
  await H.setStagePassword();
  const pub = await chromium.launch({ headless: true });
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));

  const all = () => H.readAll('hrms_candidates');
  const byName = async (name) => { for (let i = 0; i < 40; i++) { const c = (await all()).find((x) => x.name === name); if (c) return c; await page.waitForTimeout(250); } return null; };
  const waitStatus = async (id, want) => { for (let i = 0; i < 40; i++) { if ((await H.readDoc('hrms_candidates', id))?.status === want) return true; await page.waitForTimeout(250); } return false; };
  const board = () => H.go(page, '/hrms/recruitment', 6500);
  const tab = async (name) => { if (name === 'Pipeline') await H.toPipeline(page); else await page.locator(`button:has-text("${name}")`).first().click(); await page.waitForTimeout(700); };
  const has = async (sel) => (await page.locator(sel).count()) > 0;
  const closeOverlay = async () => { await page.mouse.click(5, 5); await page.waitForTimeout(600); };

  const M = page.locator('[data-testid="add-candidate-modal"]');
  const openAdd = async (testid) => { await page.locator(`[data-testid="${testid}"]`).click(); await M.waitFor({ state: 'visible' }); };
  const fillWalkIn = async (v) => {
    // The role dropdown first: "Other role" only shows its text box after that choice is made.
    if (v.job !== undefined) await M.locator('select[name="jobId"]').selectOption(v.job);
    if (v.stage !== undefined) await M.locator('select[name="stage"]').selectOption(v.stage);
    const set = { name: 'input[name="name"]', phone: 'input[name="phone"]', email: 'input[name="email"]', other: 'input[name="otherRole"]',
      exp: 'input[name="experience"]', salary: 'input[name="salary"]', date: 'input[name="date"]', notes: 'textarea[name="notes"]' };
    for (const [k, sel] of Object.entries(set)) if (v[k] !== undefined) await M.locator(sel).fill(String(v[k]));
  };
  const save = () => M.locator('[data-testid="walkin-save"]').click();
  const saved = () => M.waitFor({ state: 'detached', timeout: 15000 }).catch(async (e) => { throw new Error(`popup did not close: ${await errText()} / ${e.message.split(String.fromCharCode(10))[0]}`); });
  const errText = async () => (await M.locator('[data-testid="walkin-error"]').innerText().catch(() => ''));
  const addWalkIn = async (testid, v) => { await openAdd(testid); await fillWalkIn(v); await save(); await saved(); return byName(v.name); };
  const srcOptions = async () => (await page.locator('select[aria-label="Source"] option').allInnerTexts()).map((t) => t.trim());
  const cardIds = async () => page.locator('[data-testid^="candidate-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid').replace('candidate-', '')));
  const card = (c) => page.locator(`[data-testid="candidate-${c.id}"]`);
  const advance = async (c, want) => { await H.cardAction(card(c), 'Advance candidate to next stage'); await H.finishStageMove(page, want); const ok = await waitStatus(c.id, want); await page.waitForTimeout(300); return ok; };

  try {
    // ── Form side: 2 real public submissions on top of the 2 seeded applicants ──
    const f1 = { name: 'Form One Online', phone: '9811100001', email: 'form.one@example.com', area: 'Tolichowki', age: '27', tag: 'f1' };
    const f2 = { name: 'Form Two Online', phone: '9811100002', email: 'form.two@example.com', area: 'Attapur', age: '29', tag: 'f2' };
    H.check('2 real online applications submitted through the public form', (await applyOnline(pub, f1, 1)) && (await applyOnline(pub, f2, 2)));
    let cands = await all();
    const F1 = cands.find((c) => c.name === f1.name);
    const F2 = cands.find((c) => c.name === f2.name);
    H.check('online applications stored as "Careers Site" on the IELTS form', F1?.source === 'Careers Site' && F2?.source === 'Careers Site' && F1.jobId === J1 && F2.jobId === J1, JSON.stringify([F1?.source, F2?.source]));
    const base = cands.length;

    // ── Buttons + starting counts ──
    await board();
    H.check('Add Walk-in is on the hiring board, once', (await page.locator('[data-testid="add-walkin"]').count()) === 1);
    H.check('source filter starts as All / Online forms / Walk-ins (0)', JSON.stringify(await srcOptions()) === JSON.stringify([`All sources (${base})`, `Online forms (${base})`, 'Walk-ins (0)']), (await srcOptions()).join(' | '));

    // ── Popup + validation ──
    await openAdd('add-walkin');
    H.check('popup is "Add Walk-in Candidate"; stages Applied..Offer, no Joined', (await M.locator('h3').innerText()) === 'Add Walk-in Candidate'
      && JSON.stringify(await M.locator('select[name="stage"] option').allInnerTexts()) === JSON.stringify(STAGES.slice(0, 6)));
    const noSave = async (re, label) => { await save(); await page.waitForTimeout(250); H.check(label, re.test(await errText()) && (await all()).length === base, await errText()); };
    await noSave(/full name/i, 'empty form: asks for the name, nothing saved');
    await fillWalkIn({ name: 'Walkin One' });
    await noSave(/mobile/i, 'no mobile: refused');
    await fillWalkIn({ phone: '12345' });
    await noSave(/mobile/i, 'a 5-digit mobile: refused');
    await fillWalkIn({ phone: '9822200001', email: 'bad' });
    await noSave(/email/i, 'a bad email: refused');
    await fillWalkIn({ email: 'walkin1@example.com' });
    await noSave(/role/i, 'no role chosen: refused');
    await fillWalkIn({ job: '__other' });
    await noSave(/type the role/i, '"Other role" left blank: refused');
    await fillWalkIn({ job: J1, exp: 99 });
    await noSave(/experience/i, '99 years of experience: refused');
    await fillWalkIn({ exp: 3, salary: -5 });
    await noSave(/salary/i, 'a negative salary: refused');
    await fillWalkIn({ salary: 28000, date: H.dateKeyBack(-1) });
    await noSave(/date/i, 'a future walk-in date: refused');
    await fillWalkIn({ date: H.todayKey(), notes: 'Referred by Imran' });
    await save(); await saved();

    // ── W1: stored exactly like a form applicant, plus the walk-in extras ──
    const W1 = await byName('Walkin One');
    H.check('W1 stored with every field', !!W1 && W1.source === 'Walk-in' && W1.status === 'Applied' && W1.stage === 'Applied' && W1.jobId === J1
      && W1.position === 'IELTS Speaking Evaluator' && W1.department === 'Academic Faculty & Counseling' && W1.screeningSet === 'trainer'
      && W1.phone === '9822200001' && W1.email === 'walkin1@example.com' && W1.experienceYears === 3 && W1.expectedSalary === 28000
      && W1.notes === 'Referred by Imran' && W1.walkInDate === H.todayKey() && W1.addedBy === 'admin@ambrits.test' && !!W1.submittedAt && !!W1.createdAt, JSON.stringify(W1));
    await page.waitForTimeout(1200);
    const c1 = page.locator(`[data-testid="stage-Applied"] [data-testid="candidate-${W1.id}"]`);
    const t1 = (await c1.count()) ? await c1.innerText() : '';
    H.check('W1 card sits in Applied with a Walk-in badge and the role', /Walk-in/.test(t1) && /IELTS Speaking Evaluator/.test(t1), t1.replace(/\s+/g, ' '));
    cands = await all();
    const j1n = cands.filter((c) => c.jobId === J1).length;
    await H.hiringSection(page, 'forms');
    H.check('job card counts form + walk-in together', (await page.locator(`[data-testid="job-applicants-${J1}"]`).innerText()).includes(`${j1n} applicants (1 walk-in)`), await page.locator(`[data-testid="job-applicants-${J1}"]`).innerText());

    await H.hiringSection(page, 'candidates');

    // ── Duplicate check: across sources, any phone format, any email case ──
    await openAdd('add-walkin');
    const dup = M.locator('[data-testid="walkin-duplicates"]');
    const label = () => M.locator('[data-testid="walkin-save"]').innerText();
    await fillWalkIn({ phone: '+91 98222 00001' });
    H.check('same mobile typed differently is caught (walk-in on file)', (await dup.count()) === 1 && /Walkin One/.test(await dup.innerText()) && /Add anyway/.test(await label()));
    await fillWalkIn({ phone: '98111 00001' });
    H.check('a mobile from an ONLINE application is caught too', /Form One Online/.test(await dup.innerText()));
    await fillWalkIn({ phone: '9000011111', email: 'FORM.TWO@Example.com ' });
    H.check('same email in another case is caught', /Form Two Online/.test(await dup.innerText()));
    await fillWalkIn({ email: '' });
    H.check('no match: warning gone, button back to Add candidate', (await dup.count()) === 0 && /Add candidate/.test(await label()));
    await fillWalkIn({ phone: '9822200001' });
    await dup.locator('button:has-text("Open record")').click();
    await page.waitForTimeout(1200);
    const pop = page.locator('[data-testid="application-modal"]');
    const popText = (await pop.count()) ? await pop.innerText() : '';
    H.check('"Open record" closes the popup and opens W1\'s application', (await M.count()) === 0 && /Walkin One/.test(popText), popText.slice(0, 80));
    H.check('W1 application shows walk-in details, not "no screening answers"', /Walked in/.test(popText) && /3 years/.test(popText) && /₹28,000 \/ month/.test(popText)
      && /Referred by Imran/.test(popText) && /admin@ambrits\.test/.test(popText) && !/No screening answers/.test(popText), popText.replace(/\s+/g, ' ').slice(0, 200));
    await closeOverlay();

    // ── Add anyway (new application, same phone, other role, straight into Screening) ──
    const W2 = await addWalkIn('add-walkin', { name: 'Walkin Two', phone: '+91 98222 00001', job: J2, stage: 'Screening' });
    H.check('W2 added anyway for another role, straight into Screening', W2?.status === 'Screening' && W2.jobId === J2 && W2.source === 'Walk-in');
    await page.waitForTimeout(1000);
    H.check('W2 shows in the Screening column', (await page.locator(`[data-testid="stage-Screening"] [data-testid="candidate-${W2.id}"]`).count()) === 1);

    // ── A role with no form (Other role) ──
    const W3 = await addWalkIn('add-walkin', { name: 'Walkin Three', phone: '9822200003', job: '__other', other: 'Receptionist', stage: 'Interview' });
    H.check('W3 (other role) stored with the typed role and no form link', W3?.position === 'Receptionist' && W3.jobId === '' && W3.department === '' && W3.status === 'Interview', JSON.stringify([W3?.position, W3?.jobId, W3?.status]));
    await page.waitForTimeout(1000);
    const c3 = page.locator(`[data-testid="stage-Interview"] [data-testid="candidate-${W3.id}"]`);
    H.check('W3 shows in Interview under "Receptionist"', (await c3.count()) === 1 && /Receptionist/.test(await c3.innerText()));

    // ── Popup behaviour: Escape, outside click ──
    await openAdd('add-walkin');
    await M.locator('input[name="name"]').fill('Half Typed');
    await closeOverlay();
    H.check('a click outside does not throw away half-typed details', await M.isVisible());
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    H.check('Escape closes the popup', (await M.count()) === 0);
    await openAdd('add-walkin'); await closeOverlay();
    H.check('a click outside closes an empty popup', (await M.count()) === 0);

    // ── Double click + backdated walk-in ──
    await openAdd('add-walkin');
    await fillWalkIn({ name: 'Walkin Six', phone: '9822200006', job: J1, date: H.dateKeyBack(1) });
    await M.locator('[data-testid="walkin-save"]').dblclick();
    await saved(); await page.waitForTimeout(1500);
    const sixes = (await all()).filter((c) => c.name === 'Walkin Six');
    H.check('double-clicking Add saves the candidate once', sixes.length === 1, `n=${sixes.length}`);
    H.check('a backdated walk-in keeps its own date', sixes[0]?.walkInDate === H.dateKeyBack(1) && sixes[0].source === 'Walk-in');
    const W6 = sixes[0];

    // ── Past Candidates: add walk-ins already turned down / never replied ──
    await tab('Past Candidates');
    await openAdd('add-past-candidate');
    H.check('Past Candidates popup is "Add Past Candidate" with only Rejected / No Response', (await M.locator('h3').innerText()) === 'Add Past Candidate'
      && JSON.stringify(await M.locator('select[name="stage"] option').allInnerTexts()) === JSON.stringify(['Rejected', 'No Response']));
    await fillWalkIn({ name: 'Walkin Four', phone: '9822200004', email: 'walkin4@example.com', job: J1, exp: 5, salary: 55000, notes: 'Wanted more than the budget' });
    await save(); await saved();
    const W4 = await byName('Walkin Four');
    const W5 = await addWalkIn('add-past-candidate', { name: 'Walkin Five', phone: '9822200005', job: J2, stage: 'No Response' });
    H.check('W4 stored Rejected and W5 stored No Response, both walk-ins', W4?.status === 'Rejected' && W4.stage === 'Rejected' && W5?.status === 'No Response' && W4.source === 'Walk-in' && W5.source === 'Walk-in');
    await page.waitForTimeout(1000);
    const pc = page.locator('[data-testid="past-candidates"]');
    const t4 = await page.locator(`[data-testid="talent-pool-${W4.id}"]`).innerText().catch(() => '');
    const t5 = await page.locator(`[data-testid="talent-pool-${W5.id}"]`).innerText().catch(() => '');
    H.check('W4 in Past Candidates: Rejected, Walk-in, expects ₹55,000, the note, walked-in date', /Rejected/.test(t4) && /Walk-in/.test(t4) && /Expects ₹55,000 \/ month/.test(t4) && /Wanted more than the budget/.test(t4) && /Walked in/.test(t4), t4.replace(/\s+/g, ' '));
    H.check('W5 in Past Candidates as No response', /No response/.test(t5) && /Walk-in/.test(t5), t5.replace(/\s+/g, ' '));
    H.check('Past Candidates summary counts them', /Rejected \(1\) and No response \(1\)/.test(await pc.innerText()), (await pc.innerText()).slice(0, 160).replace(/\s+/g, ' '));
    H.check('Call / WhatsApp use W4\'s number', (await page.locator(`[data-testid="talent-pool-${W4.id}"] a:has-text("Call")`).getAttribute('href')) === 'tel:+919822200004'
      && (await page.locator(`[data-testid="talent-pool-${W4.id}"] a:has-text("WhatsApp")`).getAttribute('href')) === 'https://wa.me/919822200004');
    await tab('Pipeline');
    H.check('neither is on the hiring board; both are in the footer lists', !(await cardIds()).some((id) => [W4.id, W5.id].includes(id))
      && /Walkin Four/.test(await page.locator('[data-testid="rejected-list"]').innerText()) && /Walkin Five/.test(await page.locator('[data-testid="no-response-list"]').innerText()));

    // ── Reopen a walk-in, then work its application ──
    await tab('Past Candidates');
    await page.locator(`[data-testid="reopen-${W4.id}"]`).click();
    await H.confirmStageMove(page);
    H.check('Reopen puts W4 back to Applied and it is still a walk-in', (await waitStatus(W4.id, 'Applied')) && (await H.readDoc('hrms_candidates', W4.id)).source === 'Walk-in');
    await tab('Pipeline');
    H.check('W4 is back in the Applied column', (await page.locator(`[data-testid="stage-Applied"] [data-testid="candidate-${W4.id}"]`).count()) === 1);
    await card(W4).locator('.hrms-ats-card-name').click(); await page.waitForTimeout(1200);
    const t4m = await pop.innerText();
    H.check('W4 application: 5 years, ₹55,000, the note; header says Walked in', /5 years/.test(t4m) && /₹55,000 \/ month/.test(t4m) && /Wanted more than the budget/.test(t4m) && /Walk-in · Walked in/.test(t4m.replace(/\s+/g, ' ')), t4m.replace(/\s+/g, ' ').slice(0, 160));
    await pop.locator('button[title="4 stars"]').click();
    await pop.locator('input[placeholder^="Note"]').fill('Good, over budget');
    await pop.locator('button:has-text("Save Rating")').click();
    let rated = false; for (let i = 0; i < 40 && !rated; i++) { const d = await H.readDoc('hrms_candidates', W4.id); rated = d?.rating === 4 && d.ratingNote === 'Good, over budget'; if (!rated) await page.waitForTimeout(250); }
    H.check('a walk-in can be rated like anyone else', rated);
    await pop.locator('[data-testid="stage-select"]').selectOption('Screening');
    await H.confirmStageMove(page);
    H.check('the popup stage dropdown moves a walk-in', await waitStatus(W4.id, 'Screening'));
    await closeOverlay();

    // ── Walk-in and online applicant go through the SAME stages and both become employees ──
    let walk = true;
    for (let s = 1; s < STAGES.length; s++) walk = (await advance(W1, STAGES[s])) && walk;
    H.check('W1 (walk-in) walks Applied -> Joined, saved at every step', walk);
    let online = true;
    for (let s = 1; s < STAGES.length; s++) online = (await advance(F1, STAGES[s])) && online;
    H.check('F1 (online form) walks Applied -> Joined the same way', online);
    await page.waitForTimeout(2500);
    const emps = await H.readAll('hrms_employees');
    const e1 = emps.find((e) => e.name === 'Walkin One');
    const eF = emps.find((e) => e.name === 'Form One Online');
    H.check('W1 became a Probation employee with the typed phone, email, role and expected salary', e1?.status === 'Probation' && e1.phone === '9822200001' && e1.email === 'walkin1@example.com'
      && e1.role === 'IELTS Speaking Evaluator' && e1.baseSalary === 28000, JSON.stringify(e1));
    H.check('F1 became a Probation employee too', eF?.status === 'Probation');
    const onb = await H.readAll('hrms_onboarding');
    H.check('onboarding checklists opened for both', onb.some((o) => o.candidateId === W1.id) && onb.some((o) => o.candidateId === F1.id));
    await H.hiringSection(page, 'forms');
    H.check('the job card\'s "filled" counts both sources (2 hired)', /\b2\/\d+ filled/.test(await page.locator('.hrms-job-item', { hasText: 'IELTS Speaking Evaluator' }).first().innerText()));
    H.check('the others did NOT become employees', !emps.some((e) => ['Walkin Two', 'Walkin Three', 'Walkin Four', 'Walkin Five', 'Walkin Six', 'Form Two Online'].includes(e.name)));

    await H.hiringSection(page, 'candidates');

    // ── Reject / no reply / interview scheduling work the same for walk-ins and forms ──
    await H.cardAction(card(W3), 'Reject candidate');
    await H.confirmRejection(page);
    H.check('W3 rejected from the board', await waitStatus(W3.id, 'Rejected'));
    await H.cardAction(card(W2), 'Mark as no response');
    await H.confirmStageMove(page);
    H.check('W2 marked No response from the board', await waitStatus(W2.id, 'No Response'));
    await H.cardAction(card(F2), 'Reject candidate');
    await H.confirmRejection(page);
    H.check('F2 (online) rejected from the board', await waitStatus(F2.id, 'Rejected'));
    // The rules only let a query read the HR inbox when it filters on it.
    H.check('rejecting a walk-in notifies HR like any other', JSON.stringify(await H.readWhere('hrms_notifications', 'employeeId', '==', 'HR')).includes('Walkin Three marked as Rejected'));
    await H.hiringSection(page, 'interviews');
    await page.click('button:has-text("Schedule interview")');
    const sched = page.locator('[data-testid="schedule-popup"] form');
    H.check('walk-ins are in the interview scheduler\'s candidate list', (await sched.locator('select').first().locator('option', { hasText: 'Walkin Six' }).count()) === 1);
    await sched.locator('select').first().selectOption(W6.id);
    await sched.locator('input[type="date"]').fill(H.dateKeyBack(-2));
    await sched.locator('button[type="submit"]').click();
    await H.finishStageMove(page, 'Interview'); // before the Interview stage the scheduler goes through the password and the interview popup
    const interview = async () => (await H.readAll('hrms_interviews')).find((i) => i.candidateId === W6.id);
    let iv = null; for (let i = 0; i < 40 && !iv; i++) { iv = await interview(); if (!iv) await page.waitForTimeout(250); }
    H.check('an interview can be scheduled for a walk-in; it moves them to Interview', !!iv && (await waitStatus(W6.id, 'Interview')), JSON.stringify(iv));

    // ── Reload = what HR sees tomorrow. Every count must equal Firestore. ──
    await board();
    cands = await all();
    const total = cands.length;
    const walks = cands.filter((c) => c.source === 'Walk-in');
    const onlineN = total - walks.length;
    H.check('source filter counts equal Firestore', JSON.stringify(await srcOptions()) === JSON.stringify([`All sources (${total})`, `Online forms (${onlineN})`, `Walk-ins (${walks.length})`]), (await srcOptions()).join(' | '));
    const active = (list) => list.filter((c) => !CLOSED.includes(c.status)).map((c) => c.id);
    H.check('All sources: the board shows every active candidate', sameSet(await cardIds(), active(cands)), `ui=${(await cardIds()).length} db=${active(cands).length}`);
    await page.selectOption('select[aria-label="Source"]', 'walkin'); await page.waitForTimeout(500);
    H.check('Walk-ins filter: exactly the active walk-ins', sameSet(await cardIds(), active(walks)), `ui=${(await cardIds()).length} db=${active(walks).length}`);
    await page.selectOption('select[aria-label="Source"]', 'online'); for (let i = 0; i < 20 && !sameSet(await cardIds(), active(cands.filter((c) => c.source !== 'Walk-in'))); i++) await page.waitForTimeout(250); // one run read 0 cards at a fixed 500 ms; a filter that stays wrong still fails
    H.check('Online forms filter: exactly the active online applicants', sameSet(await cardIds(), active(cands.filter((c) => c.source !== 'Walk-in'))), `ui=${(await cardIds()).length}`);
    await page.selectOption('select[aria-label="Source"]', ''); await page.waitForTimeout(500);

    await H.hiringSection(page, 'forms');
    for (const j of [J1, J2]) {
      const mine = cands.filter((c) => c.jobId === j);
      const w = mine.filter((c) => c.source === 'Walk-in').length;
      const want = `${mine.length} applicants${w ? ` (${w} walk-in)` : ''}`;
      const got = (await page.locator(`[data-testid="job-applicants-${j}"]`).innerText()).trim();
      H.check(`job card ${j}: "${want}"`, got.includes(want), got);
    }

    await H.hiringSection(page, 'candidates');
    // Past Candidates holds both sources together, and the filter splits them.
    await tab('Past Candidates');
    const closedAll = cands.filter((c) => CLOSED.includes(c.status));
    const pastIds = async () => page.locator('[data-testid^="talent-pool-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid').replace('talent-pool-', '')));
    H.check('Past Candidates lists form and walk-in people together', sameSet(await pastIds(), closedAll.map((c) => c.id)) && closedAll.some((c) => c.source === 'Careers Site') && closedAll.some((c) => c.source === 'Walk-in'), `ui=${(await pastIds()).length} db=${closedAll.length}`);
    const rej = closedAll.filter((c) => c.status === 'Rejected').length; const nor = closedAll.length - rej;
    H.check('its summary counts match Firestore', new RegExp(`Rejected \\(${rej}\\) and No response \\(${nor}\\)`).test(await page.locator('[data-testid="past-candidates"]').innerText()));
    await page.selectOption('select[aria-label="Source"]', 'walkin'); await page.waitForTimeout(500);
    H.check('Past Candidates + Walk-ins filter: only walk-ins', sameSet(await pastIds(), closedAll.filter((c) => c.source === 'Walk-in').map((c) => c.id)));
    await page.selectOption('select[aria-label="Source"]', 'online'); for (let i = 0; i < 20 && !sameSet(await cardIds(), active(cands.filter((c) => c.source !== 'Walk-in'))); i++) await page.waitForTimeout(250); // one run read 0 cards at a fixed 500 ms; a filter that stays wrong still fails
    H.check('Past Candidates + Online filter: only online applicants', sameSet(await pastIds(), closedAll.filter((c) => c.source !== 'Walk-in').map((c) => c.id)));
    await page.selectOption('select[aria-label="Source"]', ''); await page.waitForTimeout(300);

    // Each person is where Firestore says, after a fresh load.
    await tab('Pipeline');
    const misplaced = [];
    for (const c of cands.filter((x) => !CLOSED.includes(x.status))) {
      if (!(await page.locator(`[data-testid="stage-${c.status}"] [data-testid="candidate-${c.id}"]`).count())) misplaced.push(`${c.name} not in ${c.status}`);
    }
    for (const c of closedAll) {
      const list = c.status === 'Rejected' ? 'rejected-list' : 'no-response-list';
      if (!(await page.locator(`[data-testid="${list}"]`, { hasText: c.name }).count()) || (await card(c).count())) misplaced.push(`${c.name} not only in ${list}`);
    }
    H.check('after a fresh load every candidate is in the right column / list', misplaced.length === 0, misplaced.join(' | '));

    // HR dashboard chips + Applicants card + its drawer.
    await H.go(page, '/hrms/hrdashboard', 7000);
    for (const j of [J1, J2]) {
      const n = cands.filter((c) => c.jobId === j).length;
      const got = (await page.locator(`[data-testid="dash-applied-${j}"]`).innerText().catch(() => '')).trim();
      H.check(`HR dashboard chip ${j}: "${n} applied"`, got.includes(`${n} applied`), got);
    }
    await H.go(page, '/hrms/dashboard', 7000);
    H.check('Applicants card shows the total', (await page.locator('[data-testid="kpi-applicants"]').innerText().catch(() => '')).trim() === String(total));
    H.check('Applicants card splits online forms vs walk-ins', (await page.locator('[data-testid="kpi-applicants-split"]').innerText().catch(() => '')).trim() === `${onlineN} online forms · ${walks.length} walk-ins`);
    await page.locator('.hrms-kpi-card', { has: page.locator('[data-testid="kpi-applicants"]') }).click(); await page.waitForTimeout(800);
    const drawer = page.locator('.hrms-kpi-expanded-drawer');
    const dt = await drawer.innerText();
    H.check('its drawer lists every applicant (both sources) with no "undefined"', (await drawer.locator('tbody tr').count()) === total && /Walk-in/.test(dt) && /Careers Site/.test(dt) && !/undefined|NaN/.test(dt), `rows=${await drawer.locator('tbody tr').count()} total=${total}`);

    H.check('no page errors in the whole run', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
    H.check('nothing left the emulator', leaks.length === 0, leaks.join(' | '));
  } catch (err) { H.check('suite ran without throwing', false, err.message.split('\n')[0]); }
  finally { await browser.close(); await pub.close(); process.exit(H.summary('walkin-candidates') ? 0 : 1); }
})();
