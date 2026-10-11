/**
 * Delete a candidate for good. [grey-box][security][negative]
 * Applicants (signed out) store 3 records + uploaded files; HR opens the application and presses "Delete permanently".
 *  - dismissing the confirmation changes nothing
 *  - confirming removes the card, the answers, the file list AND the uploaded files; other applicants are untouched
 *  - a walk-in with no files deletes too; the board count drops; a reload shows it is really gone
 *  - the public (signed out) can never delete
 * Emulator only.
 */
const { initializeApp } = require('firebase/app');
const { initializeFirestore, connectFirestoreEmulator, doc, setDoc, getDoc, deleteDoc, writeBatch, serverTimestamp, Timestamp } = require('firebase/firestore');
const { getStorage, connectStorageEmulator, ref: sref, uploadBytes, getBytes, deleteObject } = require('firebase/storage');
const H = require('./harness.cjs');

const BUCKET = 'ambrits-attendance.firebasestorage.app';
const JOB = 'del-job';
const PDF = new Uint8Array(Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF'));

(async () => {
  H.reseed();
  const admin = await H.db();
  const now = new Date();
  await setDoc(doc(admin, 'hrms_job_postings', JOB), { title: 'Delete Test Role', status: 'published', screeningSet: '', sections: [], postedDate: '2026-10-11', createdAt: now, updatedAt: now, publishedAt: now });

  // signed-out applicants, exactly as the form stores them (card + answers + files + 2 uploads)
  const app = initializeApp({ projectId: 'ambrits-attendance', apiKey: 'emu', appId: '1:3:web:3' }, 'anon-del');
  const anon = initializeFirestore(app, {}); connectFirestoreEmulator(anon, '127.0.0.1', 8080);
  const stg = getStorage(app, `gs://${BUCKET}`); connectStorageEmulator(stg, '127.0.0.1', 9199);
  const apply = async (i) => {
    const id = doc(require('firebase/firestore').collection(anon, 'hrms_candidates')).id;
    const paths = [`careers_uploads/${id}/cv-a-cv.pdf`, `careers_uploads/${id}/photo-a-me.pdf`];
    for (const p of paths) await uploadBytes(sref(stg, p), PDF, { contentType: 'application/pdf' });
    const b = writeBatch(anon);
    b.set(doc(anon, 'hrms_candidates', id), { name: `Delete Person ${i}`, email: `del${i}@example.com`, phone: `91000000${String(i).padStart(2, '0')}`, position: 'Delete Test Role', jobId: JOB, screeningSet: '', documents: ['cv', 'photo'], status: 'Applied', source: 'Careers Site', submittedAt: serverTimestamp() });
    b.set(doc(anon, 'hrms_application_answers', id), { applicationId: id, jobId: JOB, submittedAt: serverTimestamp(), responses: [{ questionId: 'fullName', section: 'About you', question: 'Full name', answer: `Delete Person ${i}` }] });
    b.set(doc(anon, 'hrms_application_files', id), { applicationId: id, jobId: JOB, submittedAt: serverTimestamp(), files: { cv: { question: 'CV', name: 'cv.pdf', path: paths[0], type: 'application/pdf', size: PDF.length }, photo: { question: 'Photo', name: 'me.pdf', path: paths[1], type: 'application/pdf', size: PDF.length } } });
    await b.commit();
    return { id, paths };
  };
  const A = await apply(1), B = await apply(2), C = await apply(3);
  // a walk-in HR added: a card only, no answers, no files
  await setDoc(doc(admin, 'hrms_candidates', 'walkin-del'), { name: 'Delete Walkin', email: '', phone: '9100000099', position: 'Delete Test Role', jobId: JOB, status: 'Applied', source: 'Walk-in', submittedAt: Timestamp.now() });

  const exists = async (col, id) => (await getDoc(doc(admin, col, id))).exists();
  // The admin's own storage handle (signed in as HR, pointed at the emulator). Without connecting it, every file looks "missing".
  const adminStg = getStorage(admin.app, `gs://${BUCKET}`); connectStorageEmulator(adminStg, '127.0.0.1', 9199);
  const fileThere = (p) => getBytes(sref(adminStg, p)).then(() => true).catch((e) => !/object-not-found/.test(e.code || ''));
  const anonCan = async (fn) => fn().then(() => true).catch((e) => !/permission|unauthorized|unauthenticated/i.test(e.code || ''));

  const hr = await H.openApp({ as: 'admin' });
  const p = hr.page; const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  let accept = true; const dialogs = [];
  p.on('dialog', (d) => { dialogs.push(d.message()); (accept ? d.accept() : d.dismiss()).catch(() => {}); });
  await H.go(p, '/hrms/recruitment', 6000);
  // Open a card and wait until the popup's Delete button is there; if a click lands while the board is re-drawing, try again.
  const open = async (id) => {
    for (let a = 0; a < 4; a++) {
      const n = p.locator(`[data-testid="candidate-${id}"] .hrms-ats-card-name`);
      await n.waitFor({ timeout: 30000 }); await n.scrollIntoViewIfNeeded(); await n.click();
      if (await p.waitForSelector('[data-testid="delete-candidate"]', { timeout: 8000 }).then(() => true).catch(() => false)) break;
      await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    }
    await p.waitForTimeout(800);
  };
  const until = async (fn, ms = 20000) => { const t = Date.now(); for (;;) { try { if (await fn()) return true; } catch { /* retry */ } if (Date.now() - t > ms) return false; await p.waitForTimeout(400); } };
  const boardCount = () => p.locator('[data-testid^="candidate-"]').count();

  H.check('setup: 4 test applicants on the board', await until(async () => (await boardCount()) >= 4, 40000), `${await boardCount()}`);
  H.check('setup: the uploaded files exist', (await fileThere(A.paths[0])) && (await fileThere(A.paths[1])));

  // dismiss: nothing happens
  await open(A.id); accept = false; dialogs.length = 0;
  await p.locator('[data-testid="delete-candidate"]').click(); await p.waitForTimeout(1500);
  H.check('dismissing the confirmation deletes nothing', dialogs.length === 1 && /permanently/i.test(dialogs[0]) && (await exists('hrms_candidates', A.id)) && (await fileThere(A.paths[0])), dialogs[0]);
  H.check('the popup stays open after dismissing', (await p.locator('[data-testid="application-modal"]').count()) === 1);

  // confirm: everything for A goes
  accept = true; dialogs.length = 0;
  await p.locator('[data-testid="delete-candidate"]').click();
  H.check('confirming removes the card', await until(async () => !(await exists('hrms_candidates', A.id))));
  H.check('and the answers', !(await exists('hrms_application_answers', A.id)));
  H.check('and the file list', !(await exists('hrms_application_files', A.id)));
  H.check('and both uploaded files from storage', !(await fileThere(A.paths[0])) && !(await fileThere(A.paths[1])));
  H.check('the popup closes and the card leaves the board', await until(async () => (await p.locator(`[data-testid="candidate-${A.id}"]`).count()) === 0 && (await p.locator('[data-testid="application-modal"]').count()) === 0));
  H.check('other applicants are untouched (cards, answers, files)', (await exists('hrms_candidates', B.id)) && (await exists('hrms_application_answers', B.id)) && (await exists('hrms_application_files', C.id)) && (await fileThere(B.paths[0])) && (await fileThere(C.paths[1])));

  // a walk-in with no files
  await open('walkin-del');
  await p.locator('[data-testid="delete-candidate"]').click();
  H.check('a walk-in (no answers, no files) deletes too', await until(async () => !(await exists('hrms_candidates', 'walkin-del'))));

  // reload: really gone
  await H.go(p, '/hrms/recruitment', 6000);
  H.check('after a reload the deleted people are still gone', (await p.locator(`[data-testid="candidate-${A.id}"]`).count()) === 0 && (await p.locator('[data-testid="candidate-walkin-del"]').count()) === 0 && (await p.locator(`[data-testid="candidate-${B.id}"]`).count()) === 1);

  // the audit trail
  const audit = (await H.readAll('hrms_audit_log')).concat(await H.readAll('hrms_audit_logs')).filter((a) => a.action === 'DELETE_CANDIDATE');
  H.check('the deletion is written to the audit log', audit.some((a) => a.entityId === A.id), `${audit.length} entries`);

  // the public can never delete
  H.check('signed-out visitor cannot delete an application', !(await anonCan(() => deleteDoc(doc(anon, 'hrms_candidates', B.id)))) && (await exists('hrms_candidates', B.id)));
  H.check('signed-out visitor cannot delete an uploaded file', !(await anonCan(() => deleteObject(sref(stg, B.paths[0])))) && (await fileThere(B.paths[0])));
  H.check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await hr.browser.close();
  process.exit(H.summary('candidate-delete') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
