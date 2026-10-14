/**
 * The candidate's photo shows at the top of the application popup. [black-box][grey-box][regression]
 * The client hires partly on appearance, so HR must see the face without opening the file.
 * Writes exactly what the public apply page writes (card + files doc + the picture in Storage), then checks the popup:
 *  - a candidate with a JPG/PNG photo: the picture is on screen (it really loaded), the name stays beside it
 *  - a candidate with only a PDF resume: no picture, nothing broken
 * Emulator only (needs the Storage emulator).
 */
const { initializeApp } = require('firebase/app');
const { getStorage, connectStorageEmulator, ref, uploadBytes } = require('firebase/storage');
const { doc, setDoc, deleteDoc } = require('firebase/firestore');
const H = require('./harness.cjs');

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

(async () => {
  H.reseed();
  const fs = await H.db();
  const app = initializeApp({ projectId: 'ambrits-attendance', apiKey: 'emu', appId: '1:1:web:1', storageBucket: 'ambrits-attendance.firebasestorage.app' }, 'greybox-photo');
  const st = getStorage(app); connectStorageEmulator(st, '127.0.0.1', 9199);
  const mk = async (id, name, fileName, type, bytes) => {
    const path = `careers_uploads/${id}/${fileName}`;
    await uploadBytes(ref(st, path), bytes, { contentType: type });
    const at = new Date();
    await setDoc(doc(fs, 'hrms_candidates', id), { name, email: `${id}@example.com`, phone: '9876500000', position: 'Photo Test', jobId: 'none', screeningSet: 'admin_counselor', documents: [fileName.startsWith('photo') ? 'photo' : 'resume'], status: 'Applied', source: 'Careers Site', submittedAt: at });
    await setDoc(doc(fs, 'hrms_application_files', id), { applicationId: id, jobId: 'none', submittedAt: at, files: { [fileName.startsWith('photo') ? 'photo' : 'resume']: { question: 'file', name: fileName, path, type, size: bytes.length } } });
  };
  await mk('phototest-a', 'Photo Candidate', 'photo-me.png', 'image/png', PNG);
  await mk('phototest-b', 'Resume Only Candidate', 'resume-cv.pdf', 'application/pdf', Buffer.from('%PDF-1.4 dummy'));

  const adm = await H.openApp({ as: 'admin' }); const p = adm.page;
  await H.go(p, '/hrms/recruitment', 7000);
  const open = async (id) => { const n = p.locator(`[data-testid="candidate-${id}"] .hrms-ats-card-name`); await n.scrollIntoViewIfNeeded(); await n.click(); await p.waitForTimeout(2500); };

  await open('phototest-a');
  const img = p.locator('[data-testid="application-modal"] img.hrms-cand-photo');
  await img.waitFor({ timeout: 15000 }).catch(() => {});
  H.check('the photo shows at the top of the popup', (await img.count()) === 1);
  const loaded = await img.evaluate((i) => i.complete && i.naturalWidth > 0).catch(() => false);
  H.check('the picture really loaded (not a broken image)', loaded);
  H.check('the name stays beside the photo', /Photo Candidate/.test(await p.locator('[data-testid="application-modal"]').innerText()));
  await p.locator('[data-testid="application-modal"] button:has-text("Close")').click(); await p.waitForTimeout(800);

  await open('phototest-b');
  await p.waitForTimeout(1500);
  H.check('a candidate with only a PDF resume shows no photo box', (await p.locator('[data-testid="application-modal"] img.hrms-cand-photo').count()) === 0);
  H.check('their resume button is still there', /resume/i.test(await p.locator('[data-testid="application-modal"]').innerText()));

  for (const id of ['phototest-a', 'phototest-b']) { await deleteDoc(doc(fs, 'hrms_candidates', id)).catch(() => {}); await deleteDoc(doc(fs, 'hrms_application_files', id)).catch(() => {}); }
  await adm.browser.close();
  process.exit(H.summary('candidate-photo') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
