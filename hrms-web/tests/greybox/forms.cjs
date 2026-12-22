/**
 * Application forms, end to end — the flow the client runs:
 * HR builds a form in HRMS → opens it → copies its link (pasted on the
 * website's Apply button) → a signed-out applicant fills it → it lands in the
 * hiring board → HR hides a question / duplicates / closes the form.
 *
 * Inputs are typed with real keystrokes: Playwright's fill() does not fire
 * React's onChange on controlled inputs, so a filled form looks complete and
 * submits empty (that is how an earlier version of this test passed falsely).
 */
const { chromium } = require('playwright');
const H = require('./harness.cjs');

const TITLE = `Greybox Counselor ${Date.now()}`;
const type = (loc, text) => loc.pressSequentially(text, { delay: 3 });
const formDoc = async () => (await H.readAll('hrms_job_postings')).find((j) => j.title === TITLE) || {};

async function run() {
  H.reseed();
  const hr = await H.openApp({ as: 'admin' });
  const pubBrowser = await chromium.launch();
  const pub = await (await pubBrowser.newContext({ serviceWorkers: 'block' })).newPage();
  const page = hr.page;

  try {
    // ── 1. Build the form ────────────────────────────────────────────────
    await H.go(page, '/hrms/recruitment/forms', 8000);
    await page.click('button:has-text("New Form")');
    await page.waitForTimeout(800);
    const m = page.locator('.hrms-modal-overlay');
    await type(m.locator('label:has-text("Role / form title") input'), TITLE);
    await m.locator('button:has-text("Add question")').first().click(); // was "+ Question" before the Google-Forms-style builder (9df6ce5)
    await type(m.locator('input[aria-label="Question text"]').last(), 'Preferred shift');
    await m.locator('select[aria-label="Question type"]').last().selectOption('choice');
    // The builder now edits options one per input ("Add option"), not in a single textarea.
    // A new choice question starts with one pre-filled "Option 1": overwrite it, then add the second.
    const first = m.locator('input.gform-option-input').last();
    await first.fill('');
    await type(first, 'Morning');
    await m.locator('button:has-text("Add option")').last().click();
    await type(m.locator('input.gform-option-input').last(), 'Evening');
    await m.locator('button:has-text("Create as draft")').click();
    await page.waitForTimeout(3500);

    let f = await formDoc();
    const qs = (f.sections || []).flatMap((s) => s.questions);
    const shift = qs.find((q) => q.label === 'Preferred shift') || {};
    H.check('form saved with its own questions', qs.length === 4, `questions=${qs.length}`);
    H.check('locked contact fields kept', ['fullName', 'email', 'mobile'].every((id) => qs.some((q) => q.id === id)));
    H.check('choice options saved clean', JSON.stringify(shift.options) === '["Morning","Evening"]', JSON.stringify(shift.options));
    H.check('new form is a draft', f.status === 'draft', f.status);

    // ── 2. Open it and copy the link ─────────────────────────────────────
    const card = page.locator('.hrms-job-item', { hasText: TITLE });
    await card.locator('button:has-text("Open form")').click();
    await page.waitForTimeout(3000);
    H.check('open persisted', (await formDoc()).status === 'published');
    await card.locator('button:has-text("Copy form link")').click();
    await page.waitForTimeout(800);
    const link = await page.locator('.toast-body').first().innerText();
    H.check('form link points at /apply/<formId>', link.endsWith(`/apply/${f.id}`), link);

    // ── 3. A signed-out applicant applies through the link ───────────────
    await pub.goto(`${H.APP_URL}/apply/${f.id}`, { waitUntil: 'domcontentloaded' });
    await pub.waitForTimeout(4000);
    H.check('public page shows the form, no login', (await pub.innerText('body')).includes('Preferred shift'));
    await type(pub.locator('label:has-text("Full Name") input'), 'Greybox Applicant');
    await type(pub.locator('label:has-text("Email Address") input'), 'forms@example.com');
    await type(pub.locator('label:has-text("Mobile Number") input'), '9000000077');
    await pub.locator('label.apply-opt', { hasText: 'Evening' }).locator('input').check();
    await pub.click('button:has-text("Submit application")');
    await pub.waitForTimeout(4000);
    H.check('applicant sees the confirmation', (await pub.locator('[data-testid="apply-done"]').count()) === 1);

    const apps = (await H.readAll('hrms_candidates')).filter((c) => c.jobId === f.id);
    H.check('application saved once', apps.length === 1, `found ${apps.length}`);
    const app = apps[0] || {};
    const resp = (await H.readDoc('hrms_application_answers', app.id))?.responses || [];
    H.check('answers saved with question text', resp.some((r) => r.questionId === shift.id && r.answer === 'Evening' && r.question), JSON.stringify(resp));
    H.check('contact fields lifted onto the record', app.name === 'Greybox Applicant' && app.phone === '9000000077');

    // ── 4. It lands in the hiring board with the form's own labels ───────
    await H.go(page, '/hrms/recruitment', 7000);
    await page.locator(`[data-testid="candidate-${app.id}"] .hrms-ats-card-name`).click();
    await page.waitForTimeout(1200);
    const modal = await page.locator('[data-testid="application-modal"]').innerText();
    H.check('hiring board shows the answer under its question', /Preferred shift\s+Evening/.test(modal), modal.slice(0, 200));
    await page.keyboard.press('Escape');
    await page.locator('[data-testid="application-modal"] button:has-text("Close")').click();

    // ── 5. Hide a question once applications exist ───────────────────────
    await H.go(page, '/hrms/recruitment/forms', 7000);
    await H.jobAction(card, 'Edit');
    await page.waitForTimeout(1000);
    await page.locator(`[data-testid="q-${shift.id}"] button:has-text("Hide")`).click();
    await page.locator('.hrms-modal-overlay button:has-text("Save changes")').click();
    await page.waitForTimeout(3000);
    f = await formDoc();
    const hidden = (f.sections || []).flatMap((s) => s.questions).find((q) => q.id === shift.id) || {};
    H.check('question hidden, not deleted', hidden.hidden === true);
    await pub.goto(`${H.APP_URL}/apply/${f.id}`, { waitUntil: 'domcontentloaded' });
    await pub.waitForTimeout(3000);
    H.check('hidden question gone from the public form', !(await pub.innerText('body')).includes('Preferred shift'));

    // ── 6. Duplicate, then close ─────────────────────────────────────────
    await H.jobAction(card, 'Duplicate');
    await page.waitForTimeout(3000);
    const copy = (await H.readAll('hrms_job_postings')).find((j) => j.title === `${TITLE} (copy)`) || {};
    H.check('duplicate is a separate draft with the same questions',
      copy.status === 'draft' && copy.id !== f.id && (copy.sections || []).flatMap((s) => s.questions).length === 4);

    await H.jobAction(card.filter({ hasText: 'Open — accepting' }), 'Close form');
    await page.waitForTimeout(3000);
    await pub.reload({ waitUntil: 'domcontentloaded' });
    await pub.waitForTimeout(3000);
    H.check('closed form refuses applicants', (await pub.innerText('body')).includes('no longer accepting'));

    H.check('no request reached the live project', hr.leaks.length === 0, hr.leaks.join(' '));
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await hr.browser.close();
    await pubBrowser.close();
  }
  process.exit(H.summary('forms') ? 0 : 1);
}

run();
