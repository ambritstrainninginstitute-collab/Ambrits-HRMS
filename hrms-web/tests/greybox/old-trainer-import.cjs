/**
 * Old trainer Google Form responses -> Past Candidates (scripts/import_old_trainer_applicants.cjs).
 * Builds a small SYNTHETIC sheet (no real names) with the awkward cases of the real one, runs the importer against the
 * emulator, then checks both the database and the Past Candidates screen: every row present, dated from the sheet,
 * answers mapped without invention, Drive links as safe new-tab links, re-run changes nothing. Emulator only.
 */
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const ExcelJS = require('exceljs');
const H = require('./harness.cjs');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const FILE = path.join(os.tmpdir(), 'old-trainer-synthetic.xlsx');
const D = (id) => `https://drive.google.com/open?id=${id}`;
const link = (url) => ({ text: url, hyperlink: url });
const at = (y, m, d, hh, mm, ss) => new Date(Date.UTC(y, m - 1, d, hh, mm, ss)); // wall-clock, as the sheet stores it

// Same column positions and header wording the importer checks.
const HEAD = [];
const set = (i, t) => { HEAD[i - 1] = t; };
set(1, 'Timestamp'); set(2, '1. Your Full Name'); set(3, '2. Please attach your recent photo'); set(4, '4. Email Address'); set(5, '5. Current Location/ City');
set(6, '3. Have you taken IELTS/PTE/Duolingo/Languagecert yourself?'); set(9, '4. Your IELTS/PTE/Duolingo/Languagecert score (if applicable)');
set(10, '1. Total teaching/training experience'); set(11, '2. Experience specifically in:'); set(12, '4. Add the updated CV'); set(13, '6. Declaration (Submit only if you are sure)');
set(14, '3. WhatsApp Number'); set(15, '6. Age'); set(16, '1. Highest Qualification'); set(17, '2. Are you certified in any of the following?');
set(18, '3. Have you worked in any institute before?'); set(19, '4. If yes, mention institute name and your role');
set(20, '1. How would you rate your grammar proficiency? (1–5)'); set(21, '2. How comfortable are you teaching adult students? (1–5)');
set(22, '3. How would you rate your English speaking skills? (1–5)'); set(23, '4. How would you rate your writing evaluation skills? (1–5)');
set(24, '5. How would you rate your ability to conduct mock tests? (1–5)'); set(26, '7. Are you comfortable training students of mixed levels?');
set(27, '8. Are you comfortable teaching online classes?'); set(28, 'Are you willing and able to work from our institute location (physical/on-site work)?');
set(29, '2. What are your preferred working hours/shift? [9:00 AM – 3:00 PM (6 hours)]'); set(30, '3. What is your expected salary');
set(31, '4. What is your notice period? (If currently working)'); set(32, '1. Why do you want to work with Ambrits Training Hub?');
set(33, '2. What is your teaching style or approach?'); set(34, '5. Attach any certificates (optional)');
set(35, '2. What are your preferred working hours/shift? [12:00 PM – 6:00 PM (6 hours)]'); set(36, '2. What are your preferred working hours/shift? [3:00 PM – 9:00 PM (6 hours)]');
set(37, '2. What are your preferred working hours/shift?'); set(38, ' [9:00 AM – 7:00 PM (10 hours)]'); set(39, ' [11:00 AM – 9:00 PM (10 hours)]');
set(40, ' [12:30 PM – 10:30 PM (10 hours)]'); set(41, ' [Full-time (10 hours — institute will assign shift)]'); set(42, 'Other Options');
set(43, '3. How would you rate yourself in coverting candidates from demos to admissions?');

const PEOPLE = [
  { key: 'one', ts: at(2025, 12, 13, 9, 43, 53), name: 'Test Applicant One', photo: D('P1'), cv: D('V1'), email: 'one@test.local', phone: 9000000001, took: 'Yes, IELTS, Yes, PTE', score: 7, exp: '5+ years',
    spec: 'IELTS Training, Spoken English Training', qual: { text: 'B.Ed', hyperlink: 'http://b.ed' }, cert: 'None of the above', worked: 'Yes', inst: 'Some Institute, trainer', scales: [5, 5, 5, 4, 4],
    mixed: 'Yes', online: 'Both online & offline', onsite: 'Hybrid', main: 'Full-time (10 hours)', salary: 25000, notice: '15 Days', demo: 5 },
  { key: 'rep1', ts: at(2025, 12, 17, 11, 0, 0), name: 'Repeat Person', photo: D('P2'), cv: D('V2'), email: 'rep@test.local', phone: 9000000002, took: 'None of the above', exp: '1 - 3 years', spec: 'PTE Training',
    qual: 'M.Com', cert: 'TESOL, IELTS Trainer Certification', worked: 'No', scales: [4, 4, 4, 4, 4], mixed: 'Yes', online: 'Yes', onsite: 'Yes', main: 'Part-time (6 hours)', salary: '60000 - 80000 PM', notice: 'Immediately available', demo: 3 },
  { key: 'rep2', ts: at(2025, 12, 19, 18, 30, 0), name: 'Repeat Person', photo: D('P3'), cv: D('V3'), email: 'REP@test.local', phone: 9000000002, took: 'None of the above', exp: '1 - 3 years', spec: 'PTE Training',
    qual: 'M.Com', cert: 'TESOL', worked: 'No', scales: [5, 5, 5, 5, 5], mixed: 'Yes', online: 'Yes', onsite: 'Yes', main: 'Part-time (6 hours)', salary: '4lpa', notice: '30 Days', demo: 4 },
  { key: 'grid', ts: at(2026, 3, 20, 8, 5, 9), name: 'Grid Slots Person', photo: D('P4'), cv: D('V4'), certs: `${D('C1')}, ${D('C2')}`, email: 'grid@test.local', phone: 9000000003,
    took: 'Yes, IELTS, Yes, Languagecert, Communication Skills , Technical Writing', exp: '0 - 1 year', spec: 'None', cert: 'None of the above', worked: 'No', scales: [3, 4, 4, 3, 4],
    mixed: 'Depends', online: 'No', onsite: 'Preferring online job from home only', main: 'Part-time (6 hours) Options', p29: 'Part-time (6 hours) Options', f38: 'Full-time (10 hours) Options', flex: 'Flexible timings', salary: '20k', notice: '60 Days', demo: 3, age: '51 years' },
  { key: 'late', ts: at(2026, 8, 22, 7, 8, 50), name: 'Late Person', photo: D('P5'), cv: D('V5'), email: 'late@test.local', phone: '+91 90000 00004', took: 'Yes, Duolingo,', exp: '3 - 5 years', spec: 'English Grammar Training',
    cert: 'CELTA', worked: 'Yes', inst: 'Old School', scales: [5, 5, 5, 5, 5], mixed: 'Yes', online: 'Yes', onsite: 'Online', main: 'Full-time (10 hours)', salary: '75,000 per month', notice: '45 Days', demo: 5 },
];

async function buildSheet() {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Form Responses 1');
  HEAD.forEach((h, i) => { if (h) ws.getRow(1).getCell(i + 1).value = h; });
  for (const p of PEOPLE) {
    const r = ws.addRow([]);
    const put = (i, v) => { if (v !== undefined) r.getCell(i).value = v; };
    put(1, p.ts); r.getCell(1).numFmt = 'm/d/yyyy h:mm:ss';
    put(2, p.name); put(3, link(p.photo)); put(4, p.email); put(5, 'Hyderabad'); put(6, p.took); put(9, p.score ?? 'NA'); put(10, p.exp); put(11, p.spec);
    put(12, link(p.cv)); put(13, 'I certify that all information I provide in this form is true.'); put(14, p.phone); put(15, p.age ?? 30); put(16, p.qual || 'B.A');
    put(17, p.cert); put(18, p.worked); put(19, p.inst); p.scales.forEach((s, i) => put(20 + i, s)); put(26, p.mixed); put(27, p.online); put(28, p.onsite);
    put(29, p.p29); put(30, p.salary); put(31, p.notice); put(32, 'Why text'); put(33, 'Style text');
    if (p.certs) put(34, { text: p.certs, hyperlink: p.certs.split(', ')[0] });
    put(37, p.main); put(38, p.f38); put(42, p.flex); put(43, p.demo);
  }
  ws.addRow([]); // blank table padding, like the real sheet
  await wb.xlsx.writeFile(FILE);
}

const runImporter = (...extra) => execFileSync('node', [path.join(ROOT, 'scripts', 'import_old_trainer_applicants.cjs'), '--file', FILE, ...extra], { cwd: ROOT, encoding: 'utf8' });
const dayText = (d) => d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }); // dd/mm/yyyy, as the screen shows it (R10)

(async () => {
  H.reseed();
  await H.setStagePassword(); // Reopen is a stage move: it asks for this password
  await buildSheet();

  // 1. Dry run touches nothing.
  const dry = runImporter();
  H.check('dry run reports 5 people and writes nothing', /imported as people: 5/.test(dry) && /DRY RUN/.test(dry) && (await H.readAll('hrms_candidates')).filter((c) => c.source === 'Old Google Form').length === 0);

  // 2. Import into the emulator.
  const out = runImporter('--write');
  H.check('import writes 5 new rows', /5 new, 0 already imported/.test(out), out.split('\n').filter((l) => /WRITTEN/.test(l)).join(''));
  const cands = (await H.readAll('hrms_candidates')).filter((c) => c.source === 'Old Google Form');
  const by = (n) => cands.filter((c) => c.name === n);
  const one = by('Test Applicant One')[0];
  H.check('all 5 are in Past Candidates outcome, under the trainer vacancy', cands.length === 5 && cands.every((c) => c.status === 'Previous Applicant' && c.stage === 'Previous Applicant' && c.jobId === 'JOB-DEMO-01' && c.position === 'IELTS Speaking Evaluator' && c.screeningSet === 'trainer'));
  H.check('applied date comes from the sheet (IST wall-clock -> instant)', one.submittedAt.toDate().toISOString() === '2025-12-13T04:13:53.000Z', one.submittedAt.toDate().toISOString());
  H.check('phone is the 10-digit number (number cell and "+91 ..." text both)', one.phone === '9000000001' && by('Late Person')[0].phone === '9000000004');
  H.check('photo + CV stored as Drive links', one.driveFiles.photo[0] === D('P1') && one.driveFiles.cv[0] === D('V1') && !one.driveFiles.certificates);
  H.check('two certificates in one cell become two links', JSON.stringify(by('Grid Slots Person')[0].driveFiles.certificates) === JSON.stringify([D('C1'), D('C2')]));
  H.check('a false auto-link on the qualification column is ignored', Object.values(one.driveFiles).flat().every((u) => u.startsWith('https://drive.google.com/')));
  H.check('a clean monthly salary is a number, anything ambiguous stays text only', one.expectedSalary === 25000 && by('Late Person')[0].expectedSalary === 75000
    && by('Grid Slots Person')[0].expectedSalary === undefined && cands.filter((c) => c.name === 'Repeat Person').every((c) => c.expectedSalary === undefined));
  H.check('both rows of a repeat applicant say so (names, dates)', cands.filter((c) => c.name === 'Repeat Person').length === 2
    && cands.filter((c) => c.name === 'Repeat Person').every((c) => /Applied 2 times through the old form: 17 Dec 2025, 19 Dec 2025\./.test(c.notes)) && !one.notes);

  const ans = async (c) => Object.fromEntries(((await H.readDoc('hrms_application_answers', c.id))?.responses || []).map((r) => [r.questionId, r.answer]));
  const a1 = await ans(one); const aGrid = await ans(by('Grid Slots Person')[0]); const aLate = await ans(by('Late Person')[0]);
  H.check('tick-many answers keep options that contain commas', JSON.stringify(a1.tookTestSelf) === JSON.stringify(['Yes, IELTS', 'Yes, PTE']) && JSON.stringify(aLate.tookTestSelf) === JSON.stringify(['Yes, Duolingo']));
  H.check('typed "Other" text is ONE extra item, not split', JSON.stringify(aGrid.tookTestSelf) === JSON.stringify(['Yes, IELTS', 'Yes, Languagecert', 'Communication Skills , Technical Writing']));
  H.check('ratings are numbers; text answers are untouched', a1.grammar === 5 && a1.mockTests === 4 && a1.demoConversion === 5 && a1.age === '30' && aGrid.age === '51 years' && a1.instituteDetails === 'Some Institute, trainer' && a1.whyUs === 'Why text');
  H.check('an answer outside the form\'s options is kept as typed', a1.onSiteOk === 'Hybrid' && aLate.onSiteOk === 'Online' && aGrid.onSiteOk === 'Preferring online job from home only');
  H.check('declaration ticked; salary text kept exactly', a1.declaration === true && aGrid.expectedSalary === '20k' && a1.expectedSalary === '25000');
  H.check('shift: simple answer, and the slot grid turns into both + the exact slots',
    JSON.stringify(a1.shift) === JSON.stringify(['Full-time (10 hours)']) && JSON.stringify(aGrid.shift) === JSON.stringify(['Part-time (6 hours)', 'Full-time (10 hours)'])
    && aGrid['Preferred time slots (old form)'] === 'Part-time: 9:00 AM – 3:00 PM (6 hours) | Full-time: 9:00 AM – 7:00 PM (10 hours) | Flexible timings');

  // 3. Re-running is safe, and keeps what HR did since.
  const fsmod = require('firebase/firestore');
  await fsmod.updateDoc(fsmod.doc(await H.db(), 'hrms_candidates', one.id), { rating: 4 });
  const again = runImporter('--write');
  H.check('re-running skips every row already imported', /0 new, 5 already imported/.test(again));
  H.check('HR\'s rating survives the re-run', (await H.readDoc('hrms_candidates', one.id)).rating === 4);

  // 4. The screen.
  const { browser, page } = await H.openApp({ as: 'admin' });
  try {
    await H.go(page, '/hrms/recruitment', 7000);
    await page.locator('button:has-text("Past Candidates")').click(); await page.waitForTimeout(1200);
    const tab = page.locator('[data-testid="past-candidates"]');
    const t = await tab.innerText();
    H.check('summary counts the previous applicants', /Previous applicants from the old Google Form \(5\)/.test(t) && /Past Candidates — 5 applied before/.test(t), t.split('\n').slice(0, 3).join(' | '));
    H.check('all 5 cards are shown, newest first', (await page.locator('[data-testid^="talent-pool-old-trainer-"]').count()) === 5);
    const names = await page.locator('[data-testid^="talent-pool-old-trainer-"] .hrms-ats-card-name').allInnerTexts();
    H.check('newest to oldest; the rated person is not lifted to the top', JSON.stringify(names.map((n) => n.trim())) === JSON.stringify(['Late Person', 'Grid Slots Person', 'Repeat Person', 'Repeat Person', 'Test Applicant One']), names.join(' > '));

    const card = page.locator(`[data-testid="talent-pool-${one.id}"]`);
    const ct = await card.innerText();
    H.check('card shows the sheet date, old-form badge, outcome, expected salary', ct.includes(dayText(one.submittedAt.toDate())) && /Old form/.test(ct) && /Previous applicant/i.test(ct) && /25,000/.test(ct), ct.replace(/\n/g, ' | ').slice(0, 160));
    const hrefs = await card.locator('a[href^="https://drive.google.com/"]').evaluateAll((els) => els.map((e) => [e.textContent.trim(), e.getAttribute('href'), e.getAttribute('target'), e.getAttribute('rel')]));
    H.check('card has Photo + CV links to the Drive files, opening in a new safe tab', JSON.stringify(hrefs.map((h) => [h[0], h[1]])) === JSON.stringify([['Photo', D('P1')], ['CV', D('V1')]]) && hrefs.every((h) => h[2] === '_blank' && /noopener/.test(h[3])), JSON.stringify(hrefs));
    const gridCard = page.locator(`[data-testid="talent-pool-${by('Grid Slots Person')[0].id}"]`);
    H.check('a person with two certificates gets Certificate 1 and 2', (await gridCard.locator('a[href^="https://drive.google.com/"]').allInnerTexts()).map((s) => s.trim()).join(',') === 'Photo,CV,Certificate 1,Certificate 2');

    await page.selectOption('select[aria-label="Outcome"]', 'Previous Applicant'); await page.waitForTimeout(300);
    H.check('"Previous applicants only" keeps all 5', (await page.locator('[data-testid^="talent-pool-old-trainer-"]').count()) === 5);
    await page.selectOption('select[aria-label="Outcome"]', 'Rejected'); await page.waitForTimeout(300);
    H.check('"Rejected only" hides them', (await page.locator('[data-testid^="talent-pool-old-trainer-"]').count()) === 0);
    await page.selectOption('select[aria-label="Outcome"]', '');
    await page.fill('input[aria-label="Search past candidates"]', '9000000003'); await page.waitForTimeout(300);
    H.check('search by phone finds the right person', (await page.locator('[data-testid^="talent-pool-old-trainer-"]').count()) === 1);
    await page.fill('input[aria-label="Search past candidates"]', '');

    H.check('they are not on the hiring board', (await page.locator('button:has-text("Pipeline")').first().click().then(() => page.waitForTimeout(600)).then(() => page.locator('[data-testid^="candidate-old-trainer-"]').count())) === 0);
    await page.locator('button:has-text("Past Candidates")').click(); await page.waitForTimeout(600);

    await page.locator(`[data-testid="talent-pool-${by('Grid Slots Person')[0].id}"] .hrms-ats-card-name`).click(); await page.waitForTimeout(1500);
    const modal = page.locator('[data-testid="application-modal"]');
    const mt = await modal.innerText();
    H.check('popup: name, role, "Old Google Form", applied date', /Grid Slots Person/.test(mt) && /IELTS Speaking Evaluator/.test(mt) && /Old Google Form/.test(mt) && mt.includes(dayText(by('Grid Slots Person')[0].submittedAt.toDate())));
    H.check('popup: Drive buttons are there and say where they open', (await modal.locator('[data-testid="drive-links"] a').count()) === 4 && /Google Drive/.test(await modal.locator('[data-testid="drive-links"]').innerText()));
    H.check('popup: answers grouped by the trainer form\'s sections', /Personal Information/.test(mt) && /Skill Assessment/.test(mt) && /Availability & Salary/.test(mt) && /1 \/ 5|3 \/ 5/.test(mt));
    H.check('popup: the slot detail shows under "Other answers"', /Preferred time slots \(old form\)/.test(mt) && /Flexible timings/.test(mt));
    H.check('popup: stage list offers the new outcome', (await modal.locator('[data-testid="stage-select"] option').allInnerTexts()).includes('Previous Applicant'));
    await page.mouse.click(5, 5); await page.waitForTimeout(500);

    const repeat = by('Repeat Person')[0];
    await page.locator(`[data-testid="reopen-${repeat.id}"]`).click();
    await H.confirmStageMove(page);
    for (let i = 0; i < 40 && (await H.readDoc('hrms_candidates', repeat.id)).status !== 'Applied'; i++) await page.waitForTimeout(250);
    H.check('Reopen puts an old applicant back on the board as Applied', (await H.readDoc('hrms_candidates', repeat.id)).status === 'Applied');
    await page.locator('button:has-text("Pipeline")').first().click(); await page.waitForTimeout(800);
    H.check('...and the board now shows them in Applied', (await page.locator(`[data-testid="stage-Applied"] [data-testid="candidate-${repeat.id}"]`).count()) === 1);
  } catch (err) { H.check('suite ran without throwing', false, err.message.split('\n')[0]); }
  finally { await browser.close(); process.exit(H.summary('old-trainer-import') ? 0 : 1); }
})();
