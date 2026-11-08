/**
 * Careers → ATS → onboarding → offboarding, end to end.
 *
 * The applicant half runs as a SIGNED-OUT Firestore client, exactly like the
 * careers website: it must be able to apply and nothing else. The HR half
 * drives the real UI and reads Firestore back after every action, and re-reads
 * the screen after a reload — a stage that is saved but renders back in
 * "Applied" is the same bug as one never saved.
 */
const H = require('./harness.cjs');
const { initializeApp } = require('firebase/app');
const { initializeFirestore, connectFirestoreEmulator, doc, collection, setDoc, getDoc, serverTimestamp, writeBatch } = require('firebase/firestore');

const NAME = `Greybox Applicant ${Date.now()}`;

function publicDb() {
  const app = initializeApp({ projectId: 'ambrits-attendance', apiKey: 'emu', appId: '1:1:web:2' }, 'careers-public');
  const fs = initializeFirestore(app, {});
  connectFirestoreEmulator(fs, '127.0.0.1', 8080);
  return fs;
}

const application = (over = {}) => ({
  name: NAME, email: 'greybox@example.com', phone: '9000000001',
  position: 'IELTS Speaking Evaluator', jobId: 'JOB-DEMO-01', screeningSet: 'trainer',
  documents: [], status: 'Applied', source: 'Careers Site', submittedAt: serverTimestamp(), ...over,
});

const ANSWERS = { fullName: NAME, qualification: 'MA Linguistics', grammar: 4, specialisation: ['IELTS Training', 'PTE Training'] };
// Same batch the apply page writes: card + answers doc with the same id.
function submit(fs, ref, over) {
  const b = writeBatch(fs);
  b.set(ref, application(over));
  b.set(doc(fs, 'hrms_application_answers', ref.id), {
    applicationId: ref.id, jobId: (over && over.jobId) || 'JOB-DEMO-01', submittedAt: serverTimestamp(),
    responses: Object.entries(ANSWERS).map(([questionId, answer]) => ({ questionId, section: '', question: questionId, answer })),
  });
  return b.commit();
}

const refused = async (p) => { try { await p; return false; } catch { return true; } };

async function run() {
  H.reseed();
  await H.setStagePassword();

  // ── Applicant side (signed out) ─────────────────────────────────────────
  const pub = publicDb();
  const appRef = doc(collection(pub, 'hrms_candidates'));
  H.check('signed-out applicant can apply', !(await refused(submit(pub, appRef))));
  H.check('cannot apply to a draft vacancy', await refused(submit(pub, doc(collection(pub, 'hrms_candidates')),
    { jobId: 'JOB-DEMO-02', position: 'Academic Counselor', screeningSet: 'admin_counselor' })));
  H.check('cannot attach answers to an existing application', await refused(setDoc(doc(pub, 'hrms_application_files', 'APP-DEMO-01'),
    { applicationId: 'APP-DEMO-01', jobId: 'JOB-DEMO-01', submittedAt: serverTimestamp(), files: {} })));
  H.check('answers saved in their own collection', (await H.readDoc('hrms_application_answers', appRef.id))?.responses?.length === 4);
  H.check('cannot read any application back', await refused(getDoc(appRef)));
  const id = appRef.id;

  const { browser, page, leaks } = await H.openApp({ as: 'admin' });
  page.on('dialog', (d) => d.accept(d.message().includes('Full & final') ? '12345' : 'x'));
  const card = () => page.locator(`[data-testid="candidate-${id}"]`);
  const column = async () => card().locator('xpath=ancestor::*[starts-with(@data-testid,"stage-")]').getAttribute('data-testid');

  try {
    // ── HR sees it ────────────────────────────────────────────────────────
    await H.go(page, '/hrms/recruitment', 8000);
    H.check('application lands in the Applied column', (await card().count()) === 1 && (await column()) === 'stage-Applied', await column().catch(() => 'missing'));

    await card().locator('.hrms-ats-card-name').click();
    await page.waitForTimeout(2500);
    const modal = page.locator('[data-testid="application-modal"]');
    const text = await modal.innerText();
    H.check('answers grouped under the form sections', /Education & Certification/i.test(text) && /MA Linguistics/.test(text), text.slice(0, 120));
    H.check('multi answer shown whole, not split', /IELTS Training, PTE Training/.test(text));
    H.check('scale shows its polarity', /4 \/ 5 \(1 = Very Low/.test(text));

    // ── Shortlist via the modal ───────────────────────────────────────────
    await modal.locator('[data-testid="stage-select"]').selectOption('Shortlisted');
    H.check('password popup sits on top of the application popup', await H.stagePopupOnTop(page));
    await H.confirmStageMove(page);
    await page.waitForTimeout(3000);
    H.check('shortlist persisted', (await H.readDoc('hrms_candidates', id)).status === 'Shortlisted');
    await H.go(page, '/hrms/recruitment', 7000);
    H.check('shortlist survives reload on screen', (await column()) === 'stage-Shortlisted', await column().catch(() => 'missing'));

    // ── The popups a stage move opens must not hide behind the application popup ──
    for (const [stage, title] of [['Interview', 'Schedule Candidate Interview'], ['Offer', 'Extend Employment Offer']]) {
      await card().locator('.hrms-ats-card-name').click();
      await page.locator('[data-testid="application-modal"] [data-testid="stage-select"]').selectOption(stage);
      await H.confirmStageMove(page);
      const heading = page.locator(`h3:has-text("${title}")`);
      await heading.waitFor({ timeout: 15000 });
      H.check(`${stage} popup sits on top of the application popup`, await H.isOnTop(heading));
      await H.go(page, '/hrms/recruitment', 7000); // leaves the stage unchanged: nothing was confirmed
    }

    // ── Advance with the arrow ────────────────────────────────────────────
    await card().locator('button[title="Advance candidate to next stage"]').click();
    await H.finishStageMove(page, 'Interview');
    for (let i = 0; i < 30 && (await H.readDoc('hrms_candidates', id)).status !== 'Interview'; i++) await page.waitForTimeout(500); // poll the save, not a fixed pause
    H.check('arrow advance persisted', (await H.readDoc('hrms_candidates', id)).status === 'Interview');

    // ── Reject the seeded demo applicant ──────────────────────────────────
    await page.locator('[data-testid="candidate-APP-DEMO-02"] button[title="Reject candidate"]').click();
    await H.confirmRejection(page);
    await page.waitForTimeout(3000);
    H.check('reject persisted', (await H.readDoc('hrms_candidates', 'APP-DEMO-02')).status === 'Rejected');
    H.check('rejected leaves the board', (await page.locator('[data-testid="candidate-APP-DEMO-02"]').count()) === 0);
    H.check('rejected listed below the board', /Imran Khan/.test(await page.locator('[data-testid="rejected-list"]').innerText()));

    // ── Hire → employee + onboarding ──────────────────────────────────────
    await card().locator('.hrms-ats-card-name').click();
    await page.waitForTimeout(1500);
    await page.locator('[data-testid="stage-select"]').selectOption('Joined');
    await H.confirmStageMove(page);
    await page.waitForTimeout(5000);
    H.check('joined persisted', (await H.readDoc('hrms_candidates', id)).status === 'Joined');
    const hire = await H.readDoc('hrms_onboarding', `cand-${id}`);
    H.check('onboarding checklist created', !!hire && hire.status === 'In Progress', JSON.stringify(hire && hire.status));
    H.check('onboarding starts with nothing ticked', hire && !hire.documents.offerLetter.signed && !hire.itSetup.email.created);
    const emps = (await H.readAll('hrms_employees')).filter((e) => e.name === NAME);
    H.check('exactly one employee record created', emps.length === 1, `found ${emps.length}`);

    await H.go(page, '/hrms/onboarding', 6000);
    H.check('new hire visible in onboarding', (await page.innerText('body')).includes(NAME));

    // Tick a checklist step. These handlers once captured the saved value
    // inside a React updater — the tick showed, nothing was written.
    await page.click('button:has-text("New Hires")');
    await page.waitForTimeout(800);
    await page.locator('.hrms-ob-hire-head', { hasText: NAME }).click();
    await page.waitForTimeout(800);
    await page.locator('.hrms-ob-check-row', { hasText: 'Offer / Appointment Letter' }).locator('input[type="checkbox"]').click();
    await page.waitForTimeout(3000);
    const ticked = await H.readDoc('hrms_onboarding', `cand-${id}`);
    H.check('checklist tick persisted', ticked && ticked.documents.offerLetter.signed === true);

    // ── Offboarding: start an exit for Habiba, set F&F amount ─────────────
    await H.go(page, '/hrms/offboarding', 6000);
    await page.click('button:has-text("Start Exit")');
    await page.waitForTimeout(1000);
    const exitModal = page.locator('.hrms-modal-overlay');
    const habibaValue = await exitModal.locator('label:has-text("Employee") option', { hasText: 'Habiba' }).first().getAttribute('value');
    await exitModal.locator('label:has-text("Employee") select').selectOption(habibaValue);
    await exitModal.locator('label:has-text("Resignation date") input').fill('2026-09-01');
    await exitModal.locator('label:has-text("Notice days") input').fill('30');
    await exitModal.locator('label:has-text("Reason") input').fill('Relocating');
    await exitModal.locator('button:has-text("Start exit")').click();
    await page.waitForTimeout(4000);
    const exits = (await H.readAll('hrms_offboarding')).filter((c) => /Habiba/.test(c.employeeName));
    H.check('exit case persisted', exits.length === 1, `found ${exits.length}`);
    const exit = exits[0] || {};
    H.check('last working day = resignation + notice', exit.lastWorkingDate === '2026-10-01', exit.lastWorkingDate);
    H.check('F&F amount not invented', exit.fnfAmount === null, String(exit.fnfAmount));

    // The amount now comes from the F&F statement popup: what it shows is what must land in Firestore.
    await page.click('button:has-text("F&F statement")');
    const saveFnf = page.locator('button:has-text("as F&F amount")');
    const shown = Number((await saveFnf.innerText()).replace(/[^\d.]/g, ''));
    await saveFnf.click();
    await page.waitForTimeout(3000);
    const savedFnf = (await H.readDoc('hrms_offboarding', exit.id)).fnfAmount;
    H.check('F&F amount saved as shown on the statement', typeof savedFnf === 'number' && Math.abs(savedFnf - shown) < 1, `${savedFnf} vs ${shown}`);

    H.check('no request reached the live project', leaks.length === 0, leaks.join(' '));
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await browser.close();
  }
  process.exit(H.summary('careers-ats') ? 0 : 1);
}

run();
