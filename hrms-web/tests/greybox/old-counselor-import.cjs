/**
 * Old Admin / Counselor Google Form responses -> Past Candidates (scripts/import_old_trainer_applicants.cjs --form admin_counselor).
 * Synthetic sheet (no real names) with the awkward cases of the real one. Checks the database AND the screen: rows dated from
 * the sheet, mobile (not WhatsApp) as the phone, answers kept as typed, yearly-looking salaries never shown as monthly, the
 * resume/photo Drive links, the 1 = Excellent scale caption, a wrong-form sheet refused, re-run changes nothing. Emulator only.
 */
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const ExcelJS = require('exceljs');
const H = require('./harness.cjs');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const FILE = path.join(os.tmpdir(), 'old-counselor-synthetic.xlsx');
const D = (id) => `https://drive.google.com/open?id=${id}`;
const link = (url) => ({ text: url, hyperlink: url });
const at = (y, m, d, hh, mm, ss) => new Date(Date.UTC(y, m - 1, d, hh, mm, ss)); // wall-clock, as the sheet stores it

const HEAD = ['Timestamp', '1. Full Name', '2. Mobile Number', '3. WhatsApp Number', '4. Email Address', '5. Current Location', '6. Age',
  '7. Are you able to commute to Ambrits Training Hub (Mehdipatnam, Hyderabad)?', '1. Do you have prior experience as a Counselor or Admin Executive?',
  '2. If yes, how many years of experience do you have?', '3. Which areas have you worked in? (Select all that apply)',
  '4. Have you worked in an institute offering IELTS / PTE / Spoken English before?', '1. Are you confident in converting enquiries into admissions through counselling?',
  '2. How confident are you in handling student enquiries (phone + walk-in)?', '3. How good are your communication skills (English + Hindi)?',
  '4. Can you maintain student records, attendance, receipts, and follow-up lists?', '1. Are you comfortable working for full-time?', '3. Expected salary:',
  '4. How soon can you join?', '1. Have you ever taken long breaks or frequent leaves in previous jobs? Why?', '2. Do you prefer working under supervision or independently?',
  '3. Are you open to attending occasional weekend workshops or events if needed?', '4. Do you have any commitments that may affect your work hours?',
  '5. How long do you plan to work with us if selected?', '6. What type of job are you applying for?', '1. What motivates you the most at work?',
  '2. How would your previous manager describe your strengths?', '3. What is one weakness you are trying to improve?', '4. Why should Ambrits choose you as a counselor/admin?',
  '1. Upload your latest resume (PDF).', '2. Upload your latest photograph', 'Disclaimer'];

const person = (o) => ({ commute: 'Yes', prior: 'Yes', years: '1–2 years', areas: 'Student counselling, Admissions', inst: 'No', convert: 'Yes', conf: 'Very confident', comm: 3, rec: 'Yes',
  full: 'Yes', salary: 25000, notice: 'Immediately', leave: 'No', sup: 'Balanced', weekend: 'Yes', commit: 'No', tenure: '1 year or more', job: 'Full-time (10 hours)', ...o });
const PEOPLE = [
  person({ key: 'one', ts: at(2026, 3, 19, 10, 0, 0), name: 'Counselor One', mobile: 9100000001, wa: 9100000002, email: 'c1@test.local', age: 25, comm: 1, salary: 30000,
    areas: 'Student counselling, Admissions, Fee collection / receipts, Abroad process and visa', inst: 'HR Recruiter', resume: D('R1'), photo: D('P1') }),
  person({ key: 'rep1', ts: at(2025, 12, 28, 9, 0, 0), name: 'Repeat Counselor', mobile: 9100000003, wa: 9100000003, email: 'rc@test.local', age: 30, salary: '30,000 p.m', resume: D('R2'), photo: D('P2') }),
  person({ key: 'rep2', ts: at(2026, 3, 23, 15, 30, 0), name: 'Repeat counselor', mobile: 9100000003, wa: 9100000003, email: 'RC@test.local', age: 30, salary: 450000, resume: D('R3'), photo: D('P3') }),
  person({ key: 'late', ts: at(2026, 9, 15, 22, 17, 33), name: 'Late Counselor', mobile: '+91 91000 00004', wa: 9100000004, email: 'c4@test.local', age: 22, years: 'Fresher', prior: 'No', areas: 'Work as a teacher',
    salary: '5,00,000', comm: 5, resume: D('R5'), photo: D('P5') }),
];

async function buildSheet(headers = HEAD) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Form Responses 1');
  headers.forEach((h, i) => { ws.getRow(1).getCell(i + 1).value = h; });
  for (const p of PEOPLE) {
    const r = ws.addRow([]);
    const vals = [p.ts, p.name, p.mobile, p.wa, p.email, 'Hyderabad', p.age, p.commute, p.prior, p.years, p.areas, p.inst, p.convert, p.conf, p.comm, p.rec, p.full, p.salary, p.notice,
      p.leave, p.sup, p.weekend, p.commit, p.tenure, p.job, 'Motivation text', 'Strengths text', 'Weakness text', 'Why text', link(p.resume), link(p.photo), 'I certify that all information is true.'];
    vals.forEach((v, i) => { r.getCell(i + 1).value = v; });
    r.getCell(1).numFmt = 'm/d/yyyy h:mm:ss';
  }
  ws.addRow([]); // blank table padding, like the real sheet
  await wb.xlsx.writeFile(FILE);
}

const runImporter = (...extra) => execFileSync('node', [path.join(ROOT, 'scripts', 'import_old_trainer_applicants.cjs'), '--form', 'admin_counselor', '--file', FILE, ...extra], { cwd: ROOT, encoding: 'utf8' });
const dayText = (d) => d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }); // dd/mm/yyyy, as the screen shows it (R10)

(async () => {
  H.reseed();
  await buildSheet();

  const dry = runImporter();
  H.check('dry run reports 4 people and writes nothing', /imported as people: 4/.test(dry) && /DRY RUN/.test(dry) && (await H.readAll('hrms_candidates')).filter((c) => c.source === 'Old Google Form').length === 0);
  let refused = '';
  try { execFileSync('node', [path.join(ROOT, 'scripts', 'import_old_trainer_applicants.cjs'), '--form', 'trainer', '--file', FILE], { cwd: ROOT, encoding: 'utf8', stdio: 'pipe' }); } catch (e) { refused = String(e.stderr || ''); }
  H.check('the counselor sheet is refused when imported as the trainer form', /not the trainer sheet/.test(refused), refused.trim().slice(0, 120));

  const out = runImporter('--write');
  H.check('import writes 4 new rows', /4 new, 0 already imported/.test(out), out.split('\n').filter((l) => /WRITTEN/.test(l)).join(''));
  const cands = (await H.readAll('hrms_candidates')).filter((c) => c.source === 'Old Google Form');
  const by = (n) => cands.filter((c) => c.name.toLowerCase() === n.toLowerCase());
  const one = by('Counselor One')[0]; const late = by('Late Counselor')[0];
  H.check('all 4 are Previous Applicants under the counselor vacancy and its form', cands.length === 4 && cands.every((c) => c.status === 'Previous Applicant' && c.jobId === 'JOB-DEMO-02' && c.position === 'Academic Counselor' && c.screeningSet === 'admin_counselor' && c.id.startsWith('old-counselor-')));
  H.check('applied date comes from the sheet (IST wall-clock -> instant)', one.submittedAt.toDate().toISOString() === '2026-03-19T04:30:00.000Z', one.submittedAt.toDate().toISOString());
  H.check('the phone is the MOBILE number (not WhatsApp); "+91 ..." text works too', one.phone === '9100000001' && late.phone === '9100000004');
  H.check('resume + photo stored as Drive links; documents list uses the form\'s question ids', one.driveFiles.cv[0] === D('R1') && one.driveFiles.photo[0] === D('P1') && !one.driveFiles.certificates
    && [...one.documents].sort().join() === 'photo,resume');
  H.check('a clean monthly salary is a number; "30,000 p.m", 450000 and 5,00,000 stay text only',
    one.expectedSalary === 30000 && by('Repeat Counselor').every((c) => c.expectedSalary === undefined) && late.expectedSalary === undefined);
  H.check('both rows of the repeat applicant say so, with both dates', by('Repeat Counselor').length === 2 && by('Repeat Counselor').every((c) => /Applied 2 times through the old form: 28 Dec 2025, 23 Mar 2026\./.test(c.notes)) && !one.notes);

  const ans = async (c) => Object.fromEntries(((await H.readDoc('hrms_application_answers', c.id))?.responses || []).map((r) => [r.questionId, r.answer]));
  const a1 = await ans(one); const aLate = await ans(late); const aRep2 = await ans(by('Repeat Counselor').find((c) => c.submittedAt.toDate() > new Date('2026-01-01')));
  H.check('mobile and WhatsApp are both kept as answers', a1.mobile === '9100000001' && a1.whatsapp === '9100000002');
  H.check('the 1 = Excellent rating is stored as the number typed (no flipping)', a1.communication === 1 && aLate.communication === 5);
  H.check('tick-many keeps the options and adds the typed text as ONE extra item', JSON.stringify(a1.areasWorked) === JSON.stringify(['Student counselling', 'Admissions', 'Fee collection / receipts', 'Abroad process and visa'])
    && JSON.stringify(aLate.areasWorked) === JSON.stringify(['Work as a teacher']));
  H.check('an answer outside the options is kept as typed; text answers untouched', a1.instituteExp === 'HR Recruiter' && a1.whyUs === 'Why text' && a1.managerView === 'Strengths text' && a1.age === '25' && aRep2.expectedSalary === '450000');
  H.check('choices land on the form\'s own values', a1.yearsExp === '1–2 years' && a1.jobType === 'Full-time (10 hours)' && a1.tenurePlan === '1 year or more' && aLate.yearsExp === 'Fresher');

  const fsmod = require('firebase/firestore');
  await fsmod.updateDoc(fsmod.doc(await H.db(), 'hrms_candidates', one.id), { rating: 5 });
  const again = runImporter('--write');
  H.check('re-running skips every row already imported and keeps HR\'s rating', /0 new, 4 already imported/.test(again) && (await H.readDoc('hrms_candidates', one.id)).rating === 5);

  const { browser, page } = await H.openApp({ as: 'admin' });
  try {
    await H.go(page, '/hrms/recruitment', 7000);
    await page.locator('button:has-text("Past Candidates")').click(); await page.waitForTimeout(1200);
    const tab = page.locator('[data-testid="past-candidates"]');
    H.check('summary counts the 4 previous applicants', /Previous applicants from the old Google Form \(4\)/.test(await tab.innerText()));
    const names = (await page.locator('[data-testid^="talent-pool-old-counselor-"] .hrms-ats-card-name').allInnerTexts()).map((n) => n.trim());
    H.check('newest to oldest; the rated card is not lifted to the top', JSON.stringify(names) === JSON.stringify(['Late Counselor', 'Repeat counselor', 'Counselor One', 'Repeat Counselor']), names.join(' > '));
    const opts = await page.locator('select[aria-label="Position"] option').allInnerTexts();
    H.check('they sit under the counselor role in the Position filter', opts.includes('Academic Counselor'));
    await page.selectOption('select[aria-label="Position"]', 'Academic Counselor'); await page.waitForTimeout(300);
    H.check('filtering by that role shows all 4', (await page.locator('[data-testid^="talent-pool-old-counselor-"]').count()) === 4);
    await page.selectOption('select[aria-label="Position"]', '');

    const card = page.locator(`[data-testid="talent-pool-${one.id}"]`);
    const ct = await card.innerText();
    H.check('card: sheet date, old-form badge, previous applicant, role, 30,000', ct.includes(dayText(one.submittedAt.toDate())) && /Old form/.test(ct) && /Previous applicant/i.test(ct) && /Academic Counselor/.test(ct) && /30,000/.test(ct), ct.replace(/\n/g, ' | ').slice(0, 150));
    const hrefs = await card.locator('a[href^="https://drive.google.com/"]').evaluateAll((els) => els.map((e) => [e.textContent.trim(), e.getAttribute('href'), e.getAttribute('target')]));
    H.check('card: Photo + CV buttons point at the resume and photo, opening in a new tab', JSON.stringify(hrefs) === JSON.stringify([['Photo', D('P1'), '_blank'], ['CV', D('R1'), '_blank']]), JSON.stringify(hrefs));
    H.check('the 450000 and 5,00,000 rows do NOT claim a monthly salary on their card', !/Expects/.test(await page.locator(`[data-testid="talent-pool-${late.id}"]`).innerText()));

    await card.locator('.hrms-ats-card-name').click(); await page.waitForTimeout(1500);
    const mt = await page.locator('[data-testid="application-modal"]').innerText();
    H.check('popup: answers grouped by the Counselor/Admin form\'s sections', /Personal Information/.test(mt) && /Work Experience/.test(mt) && /Skills & Abilities/.test(mt) && /Reliability & Work Commitment/.test(mt) && /Personality & Fit/.test(mt));
    H.check('popup: the communication rating says 1 = Excellent', /1 \/ 5 \(1 = Excellent, 5 = Need Improvement\)/.test(mt));
    H.check('popup: Drive buttons present (Photo, CV)', (await page.locator('[data-testid="drive-links"] a').allInnerTexts()).map((s) => s.trim()).join() === 'Photo,CV');
  } catch (err) { H.check('suite ran without throwing', false, err.message.split('\n')[0]); }
  finally { await browser.close(); process.exit(H.summary('old-counselor-import') ? 0 : 1); }
})();
