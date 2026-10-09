/**
 * One-off imports of the client's OLD Google Form responses -> Recruitment -> Past Candidates, under the form's role.
 *   --form trainer          Employee Enquiry Form (Responses).xlsx            (default)
 *   --form admin_counselor  Admin_Counselor Enquiry Form (Responses).xlsx
 *
 * Each sheet row becomes the same 2 docs a careers-form application is (hrms_candidates + hrms_application_answers),
 * so the application popup shows the answers grouped by that form's sections. Photos / CVs / certificates are private
 * Google Drive links in the sheet, so they are stored as links (candidate.driveFiles) and open in a new tab for anyone
 * signed into the client's Google account. Nothing is invented: a value that does not fit a question's options is kept
 * exactly as typed, and the report lists every such case.
 *
 * DRY RUN by default: reads the sheet, prints what WOULD be written, touches no database.
 *   node scripts/import_old_trainer_applicants.cjs --form <name> --file "<path to .xlsx>"
 * Emulator (needs `npm run emulator`; default job JOB-DEMO-01 for trainer, JOB-DEMO-02 for admin_counselor):
 *   node scripts/import_old_trainer_applicants.cjs --form <name> --file "<xlsx>" --write
 * Production (needs GOOGLE_APPLICATION_CREDENTIALS; --job is that role's live vacancy id). Deploy the current hosting
 * build FIRST: an older screen does not know "Previous Applicant" and would show everyone on the hiring board as Applied.
 *   node scripts/import_old_trainer_applicants.cjs --form <name> --file "<xlsx>" --production --job <id>           (read-only preview)
 *   node scripts/import_old_trainer_applicants.cjs --form <name> --file "<xlsx>" --production --job <id> --write   (writes)
 * Safe to re-run: a row already imported is skipped, never overwritten (HR's ratings and stage moves are kept).
 * Self-check: node scripts/import_old_trainer_applicants.cjs --selftest
 */
'use strict';
const path = require('path');
const { SCREENING_SETS } = require('./screening_sets.cjs');

const OUTCOME_DEFAULT = 'Previous Applicant';
const OUTCOMES = ['Previous Applicant', 'Rejected', 'No Response'];
const SOURCE = 'Old Google Form';
const IST_OFFSET_MS = 5.5 * 3600 * 1000; // sheet timestamps are wall-clock in the form owner's zone (assumed IST)
const DRIVE_URL = /https:\/\/drive\.google\.com\/open\?id=[\w-]+/g;

// ── per-form sheet layouts ───────────────────────────────────────────────────
// Fixed sheet columns (1-based), each guarded by a header check so a re-shaped sheet fails loudly instead of mis-mapping.
const TRAINER_COL = {
  ts: [1, /^Timestamp/i], name: [2, /Full Name/i], photo: [3, /photo/i], email: [4, /Email/i], location: [5, /Location/i],
  tookTest: [6, /IELTS\/PTE\/Duolingo\/Languagecert yourself/i], ownScore: [9, /score/i], totalExp: [10, /Total teaching/i],
  specialisation: [11, /Experience specifically/i], cv: [12, /CV/i], declaration: [13, /Declaration/i], whatsapp: [14, /WhatsApp/i],
  age: [15, /Age/i], qualification: [16, /Qualification/i], certifications: [17, /certified/i], workedIn: [18, /worked in any institute/i],
  instituteDetails: [19, /institute name/i], grammar: [20, /grammar/i], adultStudents: [21, /adult students/i], speaking: [22, /speaking skills/i],
  writingEvaluation: [23, /writing evaluation/i], mockTests: [24, /mock tests/i], mixedLevels: [26, /mixed levels/i], online: [27, /online classes/i],
  onSite: [28, /institute location/i], salary: [30, /expected salary/i], notice: [31, /notice period/i], whyUs: [32, /Why do you want/i],
  teachingStyle: [33, /teaching style/i], certs: [34, /certificates/i], shiftMain: [37, /preferred working hours/i], flexible: [42, /Other Options/i],
  demo: [43, /demos to admissions/i],
};
const PART_SLOTS = [29, 35, 36];
const FULL_SLOTS = [38, 39, 40, 41];

const COUNSELOR_COL = {
  ts: [1, /^Timestamp/i], name: [2, /Full Name/i], mobile: [3, /Mobile/i], whatsapp: [4, /WhatsApp/i], email: [5, /Email/i], location: [6, /Location/i],
  age: [7, /Age/i], canCommute: [8, /commute/i], hasPriorExp: [9, /prior experience/i], yearsExp: [10, /how many years/i], areasWorked: [11, /areas have you worked/i],
  instituteExp: [12, /IELTS \/ PTE \/ Spoken English before/i], canConvert: [13, /converting enquiries/i], enquiryConfidence: [14, /handling student enquiries/i],
  communication: [15, /communication skills/i], canMaintainRecords: [16, /maintain student records/i], fullTimeOk: [17, /full-time/i], salary: [18, /Expected salary/i],
  notice: [19, /How soon can you join/i], leaveHistory: [20, /long breaks/i], supervisionStyle: [21, /supervision or independently/i], weekendOk: [22, /weekend workshops/i],
  commitments: [23, /commitments/i], tenurePlan: [24, /How long do you plan/i], jobType: [25, /type of job/i], motivation: [26, /motivates/i],
  managerView: [27, /previous manager/i], weakness: [28, /weakness/i], whyUs: [29, /Why should Ambrits/i], resume: [30, /resume/i], photo: [31, /photograph/i],
};

// ── pure helpers ─────────────────────────────────────────────────────────────
const clean = (s) => String(s).replace(/\s+/g, ' ').trim();

// Google joins a tick-many answer with ", " but some options contain commas ("Yes, IELTS"), so match whole options
// from the left (longest first); whatever is left is the applicant's own "Other" text, kept as ONE extra item.
function parseMulti(text, options) {
  let rest = clean(text).replace(/,\s*$/, '');
  const picked = [];
  const byLen = [...options].sort((a, b) => b.length - a.length);
  for (;;) {
    const hit = byLen.find((o) => rest === o || rest.startsWith(`${o}, `));
    if (!hit) break;
    picked.push(hit);
    rest = rest.slice(hit.length).replace(/^,\s*/, '');
  }
  const other = clean(rest).replace(/,\s*$/, '');
  return { picked, other };
}

// Only an unambiguous monthly figure becomes a number ("25000", "75,000 per month"); "4lpa", "20k", ranges stay text.
// Above 2 lakh it is almost surely a yearly figure typed into a monthly question ("450000", "5,00,000"), so it stays text too.
function monthlyAmount(raw) {
  const m = String(raw).match(/^\s*(?:rs\.?|₹)?\s*([\d,]+)(?:\.0+)?\s*(?:\/?\s*(?:per\s*month|pm|month))?\s*$/i);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ''));
  return n >= 3000 && n <= 200000 ? n : null;
}

const phoneDigits = (v) => { const d = String(typeof v === 'number' ? Math.round(v) : v || '').replace(/\D/g, ''); return d.length > 10 ? d.slice(-10) : d; };
const fmtDay = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

// Normalise an exceljs cell to string | number | Date | null.
function cellVal(cell) {
  let v = cell.value;
  if (v && typeof v === 'object' && !(v instanceof Date)) {
    if (v.richText) v = v.richText.map((t) => t.text).join('');
    else if ('result' in v) v = v.result;
    else if ('text' in v) v = v.text;
    else v = null;
  }
  if (typeof v === 'string') v = v.trim() || null;
  return v ?? null;
}
const driveLinks = (cell) => [...new Set(`${cell.value?.hyperlink || ''} ${cell.text || ''}`.match(DRIVE_URL) || [])];

// ── the two forms: which question each column answers ────────────────────────
// `h` carries the row's helpers: v(key) raw value, text(key), choice/multi/scale(questionId, key), set(questionId, value),
// at(i) the exceljs cell, headers, warnings.
function fillTrainer(h) {
  const { set, text, choice, multi, scale, v, at, headers, warnings } = h;
  set('fullName', text('name')); set('whatsapp', phoneDigits(v('whatsapp'))); set('email', text('email')); set('location', text('location'));
  set('age', text('age')); set('qualification', text('qualification'));
  multi('certifications', 'certifications'); multi('tookTestSelf', 'tookTest');
  set('ownScore', text('ownScore'));
  choice('totalExperience', 'totalExp'); multi('specialisation', 'specialisation'); choice('workedInInstitute', 'workedIn');
  set('instituteDetails', text('instituteDetails'));
  scale('grammar', 'grammar'); scale('adultStudents', 'adultStudents'); scale('speaking', 'speaking');
  scale('writingEvaluation', 'writingEvaluation'); scale('mockTests', 'mockTests');
  choice('mixedLevels', 'mixedLevels'); choice('onlineClasses', 'online'); choice('onSiteOk', 'onSite');
  set('expectedSalary', text('salary')); choice('noticePeriod', 'notice');
  set('whyUs', text('whyUs')); set('teachingStyle', text('teachingStyle'));
  scale('demoConversion', 'demo');
  if (v('declaration')) set('declaration', true);

  // Shift: the old form had a part-time / full-time question and, later, a grid of exact time slots.
  const main = text('shiftMain') || '';
  const slotNames = (cols) => cols.filter((c) => cellVal(at(c)) !== null).map((c) => (String(headers[c - 1]).match(/\[(.+)\]/) || [])[1]).filter(Boolean);
  const partSlots = slotNames(PART_SLOTS), fullSlots = slotNames(FULL_SLOTS);
  const shift = [];
  if (/Part-time \(6 hours\)/.test(main) || partSlots.length) shift.push('Part-time (6 hours)');
  if (/Full-time \(10 hours\)/.test(main) || fullSlots.length) shift.push('Full-time (10 hours)');
  if (shift.length) set('shift', shift); else warnings.push('shift: none given');
  const slotText = [partSlots.length && `Part-time: ${partSlots.join('; ')}`, fullSlots.length && `Full-time: ${fullSlots.join('; ')}`, text('flexible')].filter(Boolean).join(' | ');
  return slotText ? { 'Preferred time slots (old form)': slotText } : {};
}

function fillCounselor(h) {
  const { set, text, choice, multi, scale, v } = h;
  set('fullName', text('name')); set('mobile', phoneDigits(v('mobile'))); set('whatsapp', phoneDigits(v('whatsapp')));
  set('email', text('email')); set('location', text('location')); set('age', text('age'));
  choice('canCommute', 'canCommute'); choice('hasPriorExp', 'hasPriorExp'); choice('yearsExp', 'yearsExp'); multi('areasWorked', 'areasWorked');
  choice('instituteExp', 'instituteExp'); choice('canConvert', 'canConvert'); choice('enquiryConfidence', 'enquiryConfidence');
  scale('communication', 'communication'); // 1 = Excellent on this form; stored as typed, the popup prints the polarity
  choice('canMaintainRecords', 'canMaintainRecords'); choice('fullTimeOk', 'fullTimeOk');
  set('expectedSalary', text('salary')); choice('noticePeriod', 'notice');
  set('leaveHistory', text('leaveHistory')); choice('supervisionStyle', 'supervisionStyle'); choice('weekendOk', 'weekendOk');
  choice('commitments', 'commitments'); choice('tenurePlan', 'tenurePlan'); choice('jobType', 'jobType');
  set('motivation', text('motivation')); set('managerView', text('managerView')); set('weakness', text('weakness')); set('whyUs', text('whyUs'));
  return {};
}

const FORMS = {
  trainer: {
    setId: 'trainer', idPrefix: 'old-trainer', COL: TRAINER_COL, fill: fillTrainer, defaultJob: 'JOB-DEMO-01',
    phoneOf: (ans) => ans.whatsapp, cvKey: 'cv', docIds: { cv: 'cv', photo: 'photo', certificates: 'certificates' },
    files: { photo: 'photo', cv: 'cv', certificates: 'certs' },
  },
  admin_counselor: {
    setId: 'admin_counselor', idPrefix: 'old-counselor', COL: COUNSELOR_COL, fill: fillCounselor, defaultJob: 'JOB-DEMO-02',
    phoneOf: (ans) => ans.mobile || ans.whatsapp, // same as the careers form: mobile, else WhatsApp
    docIds: { cv: 'resume', photo: 'photo' },
    files: { photo: 'photo', cv: 'resume' },
  },
};

// One sheet row -> { id, candidate, responses, warnings }. `at(i)` returns column i's exceljs cell.
function mapRow(at, headers, job, outcome, formName = 'trainer', fileName = '') {
  const form = FORMS[formName];
  const COL = form.COL;
  const questions = new Map(SCREENING_SETS[form.setId].sections.flatMap((s) => s.questions.map((q) => [q.id, { ...q, section: s.title }])));
  const warnings = [];
  const v = (key) => cellVal(at(COL[key][0]));
  const ts = v('ts');
  if (!(ts instanceof Date)) return { skip: 'no timestamp' };
  const id = `${form.idPrefix}-${ts.toISOString().replace(/\D/g, '')}`;
  const submittedAt = new Date(ts.getTime() - IST_OFFSET_MS);
  const ans = {};
  const set = (qid, value) => { if (value !== null && value !== undefined && value !== '') ans[qid] = value; };
  const text = (key) => { const x = v(key); return x === null ? null : (typeof x === 'number' ? String(x) : clean(x)); };
  const choice = (qid, key) => {
    const x = text(key); if (x === null) return;
    if (!questions.get(qid).options.includes(x)) warnings.push(`${qid}: "${x}" is not one of the form's options (kept as typed)`);
    set(qid, x);
  };
  const multi = (qid, key) => {
    const x = text(key); if (x === null) return;
    const { picked, other } = parseMulti(x, questions.get(qid).options);
    if (other && !questions.get(qid).allowOther) warnings.push(`${qid}: extra text "${other}" kept as one item`);
    set(qid, other ? [...picked, other] : picked);
  };
  const scale = (qid, key) => {
    const x = v(key); if (x === null) return;
    if (!Number.isInteger(x) || x < 1 || x > 5) { warnings.push(`${qid}: "${x}" is not 1-5 (kept as typed)`); set(qid, String(x)); } else set(qid, x);
  };
  const extra = form.fill({ v, text, choice, multi, scale, set, at, headers, warnings });

  const driveFiles = {};
  for (const [k, colKey] of Object.entries(form.files)) {
    const list = driveLinks(at(COL[colKey][0]));
    if (list.length) driveFiles[k] = list;
    else if (k !== 'certificates') warnings.push(`${k}: no Drive link in the sheet`);
  }

  const phone = form.phoneOf(ans) || '';
  if (!/^[6-9]\d{9}$/.test(phone)) warnings.push(`phone "${phone}" is not a 10-digit mobile`);
  const candidate = {
    name: clean(ans.fullName || ''), email: ans.email || '', phone,
    position: job.title, jobId: job.id, department: job.department || '', screeningSet: job.screeningSet || form.setId,
    documents: Object.keys(driveFiles).map((k) => form.docIds[k]), driveFiles,
    status: outcome, stage: outcome, source: SOURCE, submittedAt,
    legacy: { file: fileName, row: at(1).row },
  };
  const salary = monthlyAmount(text('salary') || '');
  if (salary) candidate.expectedSalary = salary;

  const responses = [...questions.values()].filter((q) => ans[q.id] !== undefined)
    .map((q) => ({ questionId: q.id, section: q.section, question: q.label, answer: ans[q.id] }))
    .concat(Object.entries(extra).map(([k, a]) => ({ questionId: k, section: 'Other', question: k, answer: a })));
  return { id, candidate, responses, warnings };
}

// People who applied more than once (same mobile or email): every one of their rows says so.
function addRepeatNotes(items) {
  const key = (c) => c.phone || c.email.toLowerCase();
  const groups = new Map();
  items.forEach((it) => { const k = key(it.candidate); groups.set(k, [...(groups.get(k) || []), it]); });
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const days = group.map((g) => fmtDay(g.candidate.submittedAt));
    group.forEach((g) => { g.candidate.notes = `Applied ${group.length} times through the old form: ${days.join(', ')}.`; });
  }
}

async function readSheet(file, formName) {
  const ExcelJS = require('exceljs');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(file);
  const ws = wb.worksheets[0];
  const headers = Array.from({ length: ws.columnCount }, (_, i) => cellVal(ws.getRow(1).getCell(i + 1)));
  for (const [key, [i, re]] of Object.entries(FORMS[formName].COL)) {
    if (!re.test(String(headers[i - 1] || ''))) throw new Error(`Column ${i} (${key}) header is "${headers[i - 1]}", expected something matching ${re}. This is not the ${formName} sheet, or its layout changed; nothing imported.`);
  }
  return { ws, headers };
}

// ── CLI ──────────────────────────────────────────────────────────────────────
async function main() {
  const args = process.argv.slice(2);
  const flag = (n) => args.includes(`--${n}`);
  const opt = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
  const file = opt('file');
  if (!file) throw new Error('Pass --file "<path to the .xlsx>"');
  const formName = opt('form') || 'trainer';
  if (!FORMS[formName]) throw new Error(`--form must be one of: ${Object.keys(FORMS).join(', ')}`);
  const outcome = opt('outcome') || OUTCOME_DEFAULT;
  if (!OUTCOMES.includes(outcome)) throw new Error(`--outcome must be one of: ${OUTCOMES.join(', ')}`);
  const production = flag('production'), write = flag('write');
  if (production && !opt('job')) throw new Error('--production needs --job <vacancy id of that role\'s live form>');

  const { ws, headers } = await readSheet(path.resolve(file), formName);
  let job = { id: opt('job') || FORMS[formName].defaultJob, title: '<job title read from the database>', department: '', screeningSet: FORMS[formName].setId };
  let db;
  if (write || production) { // --production alone = read-only preview against the live database (writes nothing)
    if (production) delete process.env.FIRESTORE_EMULATOR_HOST; else process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
    const { initializeApp } = require('firebase-admin/app');
    const { getFirestore } = require('firebase-admin/firestore');
    initializeApp({ projectId: 'ambrits-attendance' });
    db = getFirestore();
    const snap = await db.collection('hrms_job_postings').doc(job.id).get();
    if (!snap.exists) throw new Error(`Vacancy ${job.id} not found in ${production ? 'PRODUCTION' : 'the emulator'}.`);
    job = { id: job.id, ...snap.data() };
    console.log(`Target: ${production ? 'PRODUCTION' : 'emulator'} | form ${formName} | vacancy ${job.id} "${job.title}" (form set: ${job.screeningSet || FORMS[formName].setId})`);
  }

  const items = [];
  const skipped = [];
  for (let r = 2; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    if (!cellVal(row.getCell(1)) && !cellVal(row.getCell(2))) continue; // blank table padding
    const m = mapRow((i) => row.getCell(i), headers, job, outcome, formName, path.basename(file));
    if (m.skip) skipped.push(`row ${r}: ${m.skip}`); else items.push(m);
  }
  addRepeatNotes(items);

  console.log(`\nSheet rows imported as people: ${items.length}   skipped: ${skipped.length}${skipped.length ? ` (${skipped.join('; ')})` : ''}`);
  const dates = items.map((i) => i.candidate.submittedAt).sort((a, b) => a - b);
  console.log(`Applied between ${fmtDay(dates[0])} and ${fmtDay(dates[dates.length - 1])}   | outcome: "${outcome}"   | source: "${SOURCE}"`);
  const count = (f) => items.filter(f).length;
  console.log(`Drive links: photo ${count((i) => i.candidate.driveFiles.photo)}, CV ${count((i) => i.candidate.driveFiles.cv)}, certificates ${count((i) => i.candidate.driveFiles.certificates)}`);
  console.log(`Clean monthly salary stored as a number: ${count((i) => i.candidate.expectedSalary)} of ${items.length} (the rest stay as typed text)`);
  console.log(`Repeat applicants (rows carrying a note): ${count((i) => i.candidate.notes)}`);
  console.log('\nRows with something to look at:');
  items.filter((i) => i.warnings.length).forEach((i) => i.warnings.forEach((w) => console.log(`  ${fmtDay(i.candidate.submittedAt)}  ${i.candidate.name}: ${w}`)));
  console.log('\nAll rows (date, name, links):');
  items.forEach((i) => console.log(`  ${fmtDay(i.candidate.submittedAt).padEnd(12)} ${i.candidate.name.padEnd(28)} photo:${i.candidate.driveFiles.photo ? 'Y' : '-'} cv:${i.candidate.driveFiles.cv ? 'Y' : '-'} cert:${i.candidate.driveFiles.certificates ? i.candidate.driveFiles.certificates.length : '-'}${i.candidate.notes ? '  (repeat)' : ''}`));

  if (!db) { console.log('\nDRY RUN: nothing written, no database touched. Add --write (emulator) or --production --job <id> to preview against the live database.'); return; }

  // Already on file under the same mobile or email (a new-form applicant, a walk-in): reported, still imported as history.
  const existing = (await db.collection('hrms_candidates').get()).docs.map((d) => d.data());
  const onFile = (c) => existing.find((e) => (c.phone && String(e.phone || '').replace(/\D/g, '').slice(-10) === c.phone) || (c.email && String(e.email || '').toLowerCase() === c.email.toLowerCase()));
  let created = 0, already = 0;
  for (const it of items) {
    const ref = db.collection('hrms_candidates').doc(it.id);
    if ((await ref.get()).exists) { already++; continue; }
    const dupe = onFile(it.candidate);
    if (dupe) console.log(`  note: ${it.candidate.name} is also on file as "${dupe.name}" (${dupe.status || 'Applied'}); imported as history anyway`);
    if (!write) { created++; continue; }
    const batch = db.batch();
    batch.create(ref, it.candidate);
    batch.create(db.collection('hrms_application_answers').doc(it.id), { applicationId: it.id, jobId: job.id, submittedAt: it.candidate.submittedAt, responses: it.responses });
    await batch.commit();
    created++;
  }
  console.log(`\n${write ? 'WRITTEN to' : 'PREVIEW ONLY, nothing written. Would write to'} ${production ? 'PRODUCTION' : 'the emulator'}: ${created} new, ${already} already imported (left untouched).`);
  if (!write) console.log('Looks right? Run the same command with --write added.');
}

// ── self-check ───────────────────────────────────────────────────────────────
function selftest() {
  const assert = require('assert');
  const took = SCREENING_SETS.trainer.sections.flatMap((s) => s.questions).find((q) => q.id === 'tookTestSelf').options;
  assert.deepStrictEqual(parseMulti('Yes, IELTS, Yes, PTE', took), { picked: ['Yes, IELTS', 'Yes, PTE'], other: '' });
  assert.deepStrictEqual(parseMulti('Yes, IELTS, Yes, Languagecert, Communication Skills , Technical Writing, Life Skills', took),
    { picked: ['Yes, IELTS', 'Yes, Languagecert'], other: 'Communication Skills , Technical Writing, Life Skills' });
  assert.deepStrictEqual(parseMulti('None of the above,', took), { picked: ['None of the above'], other: '' });
  assert.deepStrictEqual(parseMulti('B.Ed', took), { picked: [], other: 'B.Ed' });
  assert.deepStrictEqual(parseMulti('None of the above, Soft Skills Trainer/Coach', took), { picked: ['None of the above'], other: 'Soft Skills Trainer/Coach' });
  const areas = SCREENING_SETS.admin_counselor.sections.flatMap((s) => s.questions).find((q) => q.id === 'areasWorked').options;
  assert.deepStrictEqual(parseMulti('Student counselling, Admissions, Fee collection / receipts, Abroad Application process and visa process', areas),
    { picked: ['Student counselling', 'Admissions', 'Fee collection / receipts'], other: 'Abroad Application process and visa process' });
  assert.deepStrictEqual(parseMulti('Work as a teacher', areas), { picked: [], other: 'Work as a teacher' });
  assert.strictEqual(monthlyAmount('25000'), 25000);
  assert.strictEqual(monthlyAmount('75,000 per month'), 75000);
  assert.strictEqual(monthlyAmount('200000'), 200000);
  for (const bad of ['4lpa', '2 Lakhs', '20k', '45000+', '60000 - 80000 PM', '5000 - 7000 per student', 'As per company standards', '700', '450000', '2,20,000', '5,00,000', '500000 PA']) assert.strictEqual(monthlyAmount(bad), null, bad);
  assert.strictEqual(phoneDigits(9390337310), '9390337310');
  assert.strictEqual(phoneDigits('+91 98765 43210'), '9876543210');
  for (const f of Object.values(FORMS)) { // every mapped question id must exist in the form's own set
    const ids = new Set(SCREENING_SETS[f.setId].sections.flatMap((s) => s.questions.map((q) => q.id)));
    ['fullName', 'email', 'whyUs', 'expectedSalary'].forEach((k) => assert.ok(ids.has(k), `${f.setId}: ${k}`));
  }
  assert.strictEqual(SCREENING_SETS.admin_counselor.sections.flatMap((s) => s.questions).find((q) => q.id === 'communication').betterEnd, 'low');
  console.log('selftest ok');
}

if (require.main === module) {
  (process.argv.includes('--selftest') ? Promise.resolve(selftest()) : main()).then(() => process.exit(0), (e) => { console.error(`\nERROR: ${e.message}`); process.exit(1); });
}
module.exports = { parseMulti, monthlyAmount, mapRow, addRepeatNotes, readSheet, FORMS, OUTCOMES };
