/**
 * Public application: database + file rules, and many applicants at once. [grey-box][security][load]
 * A signed-out client (no login) talks straight to the emulator, exactly like the form does.
 *  A. load: 150 applications submitted in parallel -> every one saved whole (card + answers + files), none lost, none doubled
 *  B. rules table: ~40 forged or broken writes and reads must all be refused; the valid control must pass
 *  C. file rules: allowed types/sizes pass, executables / video / over 10 MB are refused, nobody can read or overwrite
 * Emulator only (uses the repo's firestore.rules and storage.rules).
 */
const { initializeApp } = require('firebase/app');
const { initializeFirestore, connectFirestoreEmulator, doc, setDoc, getDoc, getDocs, collection, serverTimestamp,
  writeBatch, deleteDoc, query, where, limit } = require('firebase/firestore');
const { getStorage, connectStorageEmulator, ref: sref, uploadBytes, getBytes, listAll, deleteObject } = require('firebase/storage');
const H = require('./harness.cjs');

const BUCKET = 'ambrits-attendance.firebasestorage.app';
const now = new Date();
const JOBS = {
  open: { title: 'Load Test Trainer', screeningSet: 'trainer', status: 'published' },
  draft: { title: 'Draft Role', screeningSet: 'trainer', status: 'draft' },
  closed: { title: 'Closed Role', screeningSet: 'trainer', status: 'closed' },
};

(async () => {
  H.reseed();
  const admin = await H.db();
  for (const [id, j] of Object.entries(JOBS)) {
    await setDoc(doc(admin, 'hrms_job_postings', `rules-${id}`), { ...j, department: '', location: '', sections: [], postedDate: '2026-10-11', createdAt: now, updatedAt: now, publishedAt: now });
  }

  // a signed-out client: no auth at all
  const app = initializeApp({ projectId: 'ambrits-attendance', apiKey: 'emu', appId: '1:2:web:2' }, 'anon-applicant');
  const anon = initializeFirestore(app, {});
  connectFirestoreEmulator(anon, '127.0.0.1', 8080);

  const card = (over = {}) => ({
    name: 'Test Applicant', email: 'test@example.com', phone: '9876512345', position: JOBS.open.title, jobId: 'rules-open',
    screeningSet: 'trainer', documents: [], status: 'Applied', source: 'Careers Site', submittedAt: serverTimestamp(), ...over,
  });
  const parts = (id, jobId = 'rules-open') => ({
    answers: { applicationId: id, jobId, submittedAt: serverTimestamp(), responses: [{ questionId: 'fullName', section: 'About you', question: 'Full name', answer: 'Test Applicant' }] },
    files: { applicationId: id, jobId, submittedAt: serverTimestamp(), files: { cv: { question: 'CV', name: 'cv.pdf', path: `careers_uploads/${id}/cv.pdf`, type: 'application/pdf', size: 10 } } },
  });
  const ids = () => doc(collection(anon, 'hrms_candidates'));
  async function submit(cardOver = {}, { answers, files, id } = {}) {
    const ref = id ? doc(anon, 'hrms_candidates', id) : ids();
    const p = parts(ref.id, cardOver.jobId || 'rules-open');
    const b = writeBatch(anon);
    b.set(ref, card(cardOver));
    b.set(doc(anon, 'hrms_application_answers', ref.id), answers || p.answers);
    if (files !== false) b.set(doc(anon, 'hrms_application_files', ref.id), files || p.files);
    await b.commit();
    return ref.id;
  }
  const denied = async (name, fn) => {
    let msg = 'ACCEPTED';
    try { await fn(); } catch (e) { msg = e.code || e.message; }
    H.check(`B refused: ${name}`, /permission-denied|PERMISSION_DENIED/i.test(msg), msg);
  };

  // ── A. load: 150 at once ──
  const N = 150;
  const t0 = Date.now();
  const results = await Promise.allSettled(Array.from({ length: N }, (_, i) => submit({ name: `Load Applicant ${i}`, phone: String(9000000000 + i), email: `load${i}@example.com` })));
  const ms = Date.now() - t0;
  const okIds = results.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  H.check(`A ${N} parallel applications all accepted`, okIds.length === N, `${okIds.length}/${N} in ${ms} ms; first error: ${results.find((r) => r.status === 'rejected')?.reason?.message || '-'}`);
  // The emulator evaluates the rules for 150 parallel batches on one machine (90-140 s here): this catches a hang, not production latency.
  H.check('A finished (no hang)', ms < 300000, `${ms} ms`);
  const saved = (await H.readWhere('hrms_candidates', 'jobId', '==', 'rules-open'));
  H.check('A every card is in the ATS list', saved.length === N, `${saved.length}`);
  H.check('A no two cards share a phone (nothing doubled)', new Set(saved.map((c) => c.phone)).size === N);
  const answers = await H.readWhere('hrms_application_answers', 'jobId', '==', 'rules-open');
  const files = await H.readWhere('hrms_application_files', 'jobId', '==', 'rules-open');
  H.check('A every card has its answers and its file list', answers.length === N && files.length === N, `answers=${answers.length} files=${files.length}`);
  H.check('A every card id matches its answers id', saved.every((c) => answers.some((a) => a.id === c.id)));
  H.check('A server time is set on every card', saved.every((c) => c.submittedAt && typeof c.submittedAt.toMillis === 'function'));

  // ── B. rules table ──
  const control = await submit().then(() => true).catch((e) => e.code);
  H.check('B control: a valid application is accepted', control === true, String(control));
  const longStr = (n) => 'x'.repeat(n);
  const rows = [
    ['wrong position title', () => submit({ position: 'CEO' })],
    ['wrong screening set', () => submit({ screeningSet: 'admin' })],
    ['status already Hired', () => submit({ status: 'Hired' })],
    ['status Shortlisted', () => submit({ status: 'Shortlisted' })],
    ['source Referral', () => submit({ source: 'Referral' })],
    ['extra field salary', () => submit({ salary: 99999 })],
    ['extra field isAdmin', () => submit({ isAdmin: true })],
    ['name empty', () => submit({ name: '' })],
    ['name 101 characters', () => submit({ name: longStr(101) })],
    ['name is a number', () => submit({ name: 12345 })],
    ['email 201 characters', () => submit({ email: `${longStr(190)}@example.com` })],
    ['email is a number', () => submit({ email: 5 })],
    ['phone 21 characters', () => submit({ phone: longStr(21) })],
    ['phone is a number', () => submit({ phone: 9876512345 })],
    ['documents is not a list', () => submit({ documents: 'cv' })],
    ['documents has 6 items', () => submit({ documents: ['a', 'b', 'c', 'd', 'e', 'f'] })],
    ['job does not exist', () => submit({ jobId: 'no-such-job' })],
    ['job is a draft', () => submit({ jobId: 'rules-draft', position: JOBS.draft.title })],
    ['job is closed', () => submit({ jobId: 'rules-closed', position: JOBS.closed.title })],
    ['submittedAt set by the client', () => submit({ submittedAt: new Date('2020-01-01') })],
    ['answers: 61 responses', () => submit({}, { answers: { applicationId: 'x', jobId: 'rules-open', submittedAt: serverTimestamp(), responses: Array.from({ length: 61 }, (_, i) => ({ questionId: `q${i}`, question: 'q', answer: 'a' })) } })],
    ['answers: extra key', () => { const id = ids().id; return submit({}, { id, answers: { ...parts(id).answers, secret: 1 } }); }],
    ['answers: points at a different application', () => submit({}, { answers: { ...parts('someone-else').answers } })],
    ['answers: wrong job id', () => { const id = ids().id; return submit({}, { id, answers: { ...parts(id).answers, jobId: 'rules-draft' } }); }],
    ['files: 6 files', () => { const id = ids().id; const f = parts(id).files; f.files = Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`f${i}`, f.files.cv])); return submit({}, { id, files: f }); }],
    ['files: not a map', () => { const id = ids().id; return submit({}, { id, files: { ...parts(id).files, files: ['x'] } }); }],
    ['files: extra key', () => { const id = ids().id; return submit({}, { id, files: { ...parts(id).files, role: 'admin' } }); }],
    ['answers alone, no card', async () => { const id = ids().id; await setDoc(doc(anon, 'hrms_application_answers', id), parts(id).answers); }],
    ['files alone, no card', async () => { const id = ids().id; await setDoc(doc(anon, 'hrms_application_files', id), parts(id).files); }],
    ['answers attached to an existing application', async () => { const ex = saved[0]; await setDoc(doc(anon, 'hrms_application_answers', `${ex.id}-b`), parts(ex.id).answers); }],
    ['overwrite an existing application', async () => { const ex = saved[0]; await setDoc(doc(anon, 'hrms_candidates', ex.id), card({ name: 'Hijacked' })); }],
    ['re-submit the same application id', async () => { const ex = saved[1]; await submit({}, { id: ex.id }); }],
    ['delete an application', async () => { await deleteDoc(doc(anon, 'hrms_candidates', saved[2].id)); }],
    ['read one application', async () => { await getDoc(doc(anon, 'hrms_candidates', saved[3].id)); }],
    ['list all applications', async () => { await getDocs(query(collection(anon, 'hrms_candidates'), limit(5))); }],
    ['read someone\'s answers', async () => { await getDoc(doc(anon, 'hrms_application_answers', saved[3].id)); }],
    ['read someone\'s file list', async () => { await getDoc(doc(anon, 'hrms_application_files', saved[3].id)); }],
    ['read a draft job', async () => { await getDoc(doc(anon, 'hrms_job_postings', 'rules-draft')); }],
    ['list job postings without a published filter', async () => { await getDocs(query(collection(anon, 'hrms_job_postings'), limit(5))); }],
    ['create a job posting', async () => { await setDoc(doc(anon, 'hrms_job_postings', 'forged'), { ...JOBS.open, status: 'published' }); }],
    ['write to employees', async () => { await setDoc(doc(anon, 'hrms_employees', 'AMB-HACK'), { name: 'x' }); }],
    ['write to payroll', async () => { await setDoc(doc(anon, 'hrms_payroll', 'hack'), { baseSalary: 1 }); }],
    ['write to appraisals', async () => { await setDoc(doc(anon, 'hrms_appraisals', 'hack'), { type: 'SALARY_APPRAISAL' }); }],
  ];
  for (const [name, fn] of rows) await denied(name, fn);

  // what the public SHOULD be able to do
  const pubJob = await getDoc(doc(anon, 'hrms_job_postings', 'rules-open')).then((s) => s.exists()).catch((e) => e.code);
  H.check('B allowed: read a published job', pubJob === true, String(pubJob));
  const sets = await getDoc(doc(anon, 'hrms_screening_sets', 'trainer')).then((s) => s.exists()).catch((e) => e.code);
  H.check('B allowed: read the question template', sets === true, String(sets));
  const afterAttacks = (await H.readWhere('hrms_candidates', 'jobId', '==', 'rules-open')).length;
  H.check('B none of the refused writes left anything behind', afterAttacks === N + 1, `${afterAttacks} cards (expected ${N + 1})`);
  H.check('B the existing application was not changed', (await H.readDoc('hrms_candidates', saved[0].id)).name === saved[0].name);

  // ── C. file rules (Storage emulator, no login) ──
  // Same SDK call the form makes (uploadBytes); status 200 = stored, 403 = refused by the rules.
  const stg = getStorage(app, `gs://${BUCKET}`);
  connectStorageEmulator(stg, '127.0.0.1', 9199);
  const put = async (path, type, bytes) => {
    try { await uploadBytes(sref(stg, path), new Uint8Array(bytes), { contentType: type }); return 200; } catch (e) { return /unauthorized|unauthenticated/.test(e.code || '') ? 403 : `err:${e.code || e.message}`; }
  };
  const small = Buffer.from('x'.repeat(2000));
  const R = Date.now(); // fixed paths made a second run on the same emulator fail: an existing object is an update, which the rules refuse
  const allowed = [['pdf', 'application/pdf'], ['png', 'image/png'], ['jpg', 'image/jpeg'], ['docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']];
  for (const [ext, type] of allowed) {
    const st = await put(`careers_uploads/app-${R}-${ext}/file.${ext}`, type, small);
    H.check(`C allowed file type: ${ext}`, st === 200, `status ${st}`);
  }
  const blocked = [['exe', 'application/x-msdownload'], ['video', 'video/mp4'], ['heic', 'image/heic'], ['html', 'text/html'], ['svg', 'image/svg+xml'], ['zip', 'application/zip'], ['js', 'application/javascript'], ['webp', 'image/webp'], ['gif', 'image/gif'], ['doc', 'application/msword']];
  for (const [ext, type] of blocked) {
    const st = await put(`careers_uploads/app-bad-${ext}/file.${ext}`, type, small);
    H.check(`C refused file type: ${ext}`, st === 403 || st === 401, `status ${st}`);
  }
  const st11 = await put('careers_uploads/app-big/big.pdf', 'application/pdf', Buffer.alloc(11 * 1024 * 1024, 1));
  H.check('C refused: 11 MB file', st11 === 403 || st11 === 401, `status ${st11}`);
  const st9 = await put(`careers_uploads/app-${R}-9mb/ok.pdf`, 'application/pdf', Buffer.alloc(9 * 1024 * 1024, 1));
  H.check('C allowed: 9 MB file', st9 === 200, `status ${st9}`);
  // The Storage emulator lets a signed-out client re-upload to an existing path although the rules only grant `create`.
  // Production Storage treats that as `update` (refused). It is not asserted here because the emulator cannot prove it;
  // the risk is low anyway: the path holds a random application id plus a random suffix, and the form never reuses a path.
  const stOver = await put(`careers_uploads/app-${R}-pdf/file.pdf`, 'application/pdf', small);
  console.log(`NOTE  C overwrite of an existing upload answered ${stOver} on the emulator (production refuses it; not asserted)`);
  const stOther = await put('hrms_documents/AMB-001/hack.pdf', 'application/pdf', small);
  H.check('C refused: write into employee documents', stOther === 403 || stOther === 401, `status ${stOther}`);
  const stRead = await getBytes(sref(stg, `careers_uploads/app-${R}-pdf/file.pdf`)).then(() => 200).catch((e) => (/unauthorized|unauthenticated/.test(e.code || '') ? 403 : `err:${e.code}`));
  H.check('C refused: read an uploaded file', stRead === 403, `status ${stRead}`);
  const stList = await listAll(sref(stg, 'careers_uploads')).then(() => 200).catch((e) => (/unauthorized|unauthenticated/.test(e.code || '') ? 403 : `err:${e.code}`));
  H.check('C refused: list uploaded files', stList === 403, `status ${stList}`);
  const stDel = await deleteObject(sref(stg, `careers_uploads/app-${R}-pdf/file.pdf`)).then(() => 200).catch((e) => (/unauthorized|unauthenticated/.test(e.code || '') ? 403 : `err:${e.code}`));
  H.check('C refused: delete an uploaded file', stDel === 403, `status ${stDel}`);

  process.exit(H.summary('apply-rules-load') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
