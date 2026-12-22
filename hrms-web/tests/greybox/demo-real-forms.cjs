/**
 * Live demo + verification with the client's REAL forms (not a quick test).
 * Visible browser, slow enough to watch:
 *   1. HR creates "Admission Counselor" and "IELTS Trainer" forms from the
 *      client's two Google-Form templates (30 and 31 questions), opens both.
 *   2. An applicant (signed out) fills the 7-page counselor form page by page —
 *      checkboxes, "Other", the 1–5 scale, CV + photo uploads — and submits.
 *   3. HR sees it in the hiring board, answers grouped by page, opens the CV.
 * Each step is also checked against Firestore and printed as PASS/FAIL.
 * Needs: npm run emulator (with storage) + npm run emulator:seed + dev:emulator.
 */
const path = require('path');
const { chromium } = require('playwright');
const H = require('./harness.cjs');

const URL = H.APP_URL;
const FIX = path.join(__dirname, 'fixtures');
const HEADLESS = process.env.DEMO_HEADLESS === '1';
const say = (m) => console.log(`[demo] ${m}`);

// Realistic values for the short-answer questions, matched on the label.
const TEXT = [
  [/full name/i, 'Ayesha Siddiqui'], [/mobile|whatsapp/i, '9876512345'], [/email/i, 'ayesha.demo@example.com'],
  [/location|city/i, 'Tolichowki, Hyderabad'], [/^age/i, '27'], [/salary/i, '25,000 per month'],
  [/qualification/i, 'MA English'], [/score/i, 'IELTS 7.5'],
];

// Fill every question on the current page, the way a person would.
async function fillPage(page) {
  for (const field of await page.locator('.gf-q').all()) {
    const label = (await field.innerText()).split('\n')[0];
    if (await field.locator('input[type="file"]').count()) {
      await field.locator('input[type="file"]').setInputFiles(path.join(FIX, /photo/i.test(label) ? 'dummy.png' : 'dummy.pdf'));
    } else if (await field.locator('input[type="radio"]').count()) {
      const radios = field.locator('input[type="radio"]');
      await radios.nth(Math.min(3, (await radios.count()) - 1) === 3 && /rate|how good/i.test(label) ? 3 : 0).check();
    } else if (await field.locator('input[type="checkbox"]').count() > 1) {
      const boxes = field.locator('input[type="checkbox"]');
      await boxes.nth(0).check(); await boxes.nth(1).check();
      const other = field.locator('label.apply-opt:has-text("Other") input[type="text"]');
      if (await other.count()) await other.pressSequentially('Front desk', { delay: 30 });
    } else if (await field.locator('input[type="checkbox"]').count() === 1) {
      await field.locator('input[type="checkbox"]').check(); // declaration tick box
    } else if (await field.locator('textarea').count()) {
      await field.locator('textarea').pressSequentially('No long breaks; I have been consistent in my previous role.', { delay: 10 });
    } else if (await field.locator('input[type="text"]').count()) {
      const v = (TEXT.find(([re]) => re.test(label)) || [null, 'Helping students succeed'])[1];
      await field.locator('input[type="text"]').first().pressSequentially(v, { delay: 20 });
    }
  }
}

(async () => {
  H.reseed();
  const browser = await chromium.launch({ headless: HEADLESS, slowMo: HEADLESS ? 0 : 120, args: ['--start-maximized'] });
  const hr = await (await browser.newContext({ viewport: null, serviceWorkers: 'block' })).newPage();
  try {
    say('HR logs in');
    await hr.goto(URL + '/', { waitUntil: 'domcontentloaded' });
    await hr.waitForTimeout(3000);
    await hr.fill('input[placeholder*="mail" i], input[type="text"]', 'admin@ambrits.test');
    await hr.fill('input[type="password"]', 'TestAdmin123!');
    await hr.click('button[type="submit"]');
    await hr.waitForTimeout(7000);

    const ids = {};
    for (const [title, tpl, dept] of [
      ['Admission Counselor', 'admin_counselor', 'Student Counseling & Admissions'],
      ['IELTS Trainer', 'trainer', 'Academic Faculty'],
    ]) {
      say(`Creating "${title}" from the client's ${tpl} form`);
      await hr.goto(URL + '/hrms/recruitment/forms', { waitUntil: 'domcontentloaded' });
      await hr.waitForTimeout(6000);
      await hr.click('button:has-text("New Form")');
      const m = hr.locator('.hrms-modal-overlay');
      await m.locator('label:has-text("Role / form title") input').pressSequentially(title, { delay: 40 });
      await m.locator('label:has-text("Department") input').pressSequentially(dept, { delay: 20 });
      await m.locator('label:has-text("Start from") select').selectOption(tpl);
      await hr.waitForTimeout(2000);
      if (tpl === 'admin_counselor') {
        // Branding: placeholder logo + banner, and a renamed Submit button.
        await m.locator('input[aria-label="Logo"]').setInputFiles(path.join(FIX, 'logo.svg'));
        await m.locator('input[aria-label="Banner image"]').setInputFiles(path.join(FIX, 'banner.svg'));
        await hr.waitForTimeout(3000);
        await m.locator('input[aria-label="Submit button"]').pressSequentially('Apply now', { delay: 40 });
      }
      await m.locator('[data-testid="form-editor"]').scrollIntoViewIfNeeded();
      await hr.waitForTimeout(1500); // let the viewer see the imported questions
      await m.locator('button:has-text("Create as draft")').click();
      await hr.waitForTimeout(3000);
      const card = hr.locator('.hrms-job-item', { hasText: title }).first();
      await card.locator('button:has-text("Open form")').click();
      await hr.waitForTimeout(2500);
      const doc = (await H.readAll('hrms_job_postings')).find((j) => j.title === title) || {};
      const n = (doc.sections || []).flatMap((s) => s.questions).length;
      ids[tpl] = doc.id;
      H.check(`"${title}" saved with all ${tpl === 'trainer' ? 31 : 30} client questions`, n === (tpl === 'trainer' ? 31 : 30), `questions=${n}`);
      H.check(`"${title}" is open`, doc.status === 'published', doc.status);
      if (tpl === 'admin_counselor') H.check('logo, banner and button name saved on the form', !!(doc.theme?.logoUrl && doc.theme?.bannerUrl) && doc.theme?.submitLabel === 'Apply now', JSON.stringify(doc.theme));
    }

    say('Applicant opens the counselor form link (signed out, new window)');
    const ap = await (await browser.newContext({ viewport: null, serviceWorkers: 'block' })).newPage();
    await ap.goto(`${URL}/apply/${ids.admin_counselor}`, { waitUntil: 'domcontentloaded' });
    await ap.waitForTimeout(3000);
    // naturalWidth > 0 = the image actually loaded (a CSP block leaves a broken icon).
    const loaded = await ap.evaluate(() => ['img.gf-banner', 'img.gf-logo'].map((q) => document.querySelector(q)?.naturalWidth || 0));
    H.check('public form shows the banner and logo (loaded)', loaded.every((w) => w > 0), JSON.stringify(loaded));
    H.check('job details shown in the form header', /Student Counseling/.test(await ap.locator('.gf-head').innerText()));
    const total = Number(((await ap.locator('[data-testid="apply-progress"]').innerText()).match(/of (\d+)/) || [])[1]);
    H.check('form is split into the client\'s 7 pages', total === 7, `pages=${total}`);

    await ap.click('button:has-text("Next")'); // try to skip page 1 empty
    H.check('cannot skip a page with required answers', /Please answer/.test(await ap.locator('.apply-error').innerText()));

    for (let p = 1; p <= total; p++) {
      say(`Filling page ${p} of ${total}`);
      await fillPage(ap);
      await ap.waitForTimeout(600);
      await ap.click(p < total ? 'button:has-text("Next")' : 'button:has-text("Apply now")');
      await ap.waitForTimeout(p < total ? 1200 : 6000);
      // Next on the second-to-last page used to submit the form on the same click (the button turned into Submit mid-click),
      // so the last page opened with a red "Please answer" error before the applicant had seen it.
      if (p === total - 1) H.check('the last page opens clean, no error before the applicant has seen it', (await ap.locator('p.apply-error').count()) === 0, await ap.locator('p.apply-error').innerText().catch(() => ''));
    }
    H.check('applicant sees the confirmation', (await ap.locator('[data-testid="apply-done"]').count()) === 1,
      await ap.locator('.apply-error').innerText().catch(() => ''));

    const app = (await H.readAll('hrms_candidates')).find((c) => c.jobId === ids.admin_counselor) || {};
    H.check('application saved with contact fields', app.name === 'Ayesha Siddiqui' && app.phone === '9876512345', `${app.name} / ${app.phone}`);
    const resp = (await H.readDoc('hrms_application_answers', app.id))?.responses || [];
    const areas = resp.find((r) => r.questionId === 'areasWorked')?.answer;
    H.check('all answers saved in hrms_application_answers', resp.length >= 28, `answers=${resp.length}`);
    H.check('checkbox answer saved whole, with Other text', Array.isArray(areas) && areas.includes('Front desk'), JSON.stringify(areas));
    const files = (await H.readDoc('hrms_application_files', app.id))?.files || {};
    H.check('CV and photo in hrms_application_files', !!(files.resume?.path && files.photo?.path) && app.documents?.length === 2, JSON.stringify(files));

    say('Back to HR: the application in the hiring board');
    await hr.bringToFront();
    await hr.goto(URL + '/hrms/recruitment', { waitUntil: 'domcontentloaded' });
    await hr.waitForTimeout(6000);
    const name = hr.locator(`[data-testid="candidate-${app.id}"] .hrms-ats-card-name`);
    await name.scrollIntoViewIfNeeded();
    await name.click();
    await hr.waitForTimeout(1500);
    const modal = await hr.locator('[data-testid="application-modal"]').innerText();
    H.check('hiring board groups answers by the form\'s pages', /Work Experience/.test(modal) && /Skills & Abilities/.test(modal));

    say('Opening the uploaded CV');
    const [cvTab] = await Promise.all([
      hr.context().waitForEvent('page', { timeout: 15000 }).catch(() => null),
      hr.locator('[data-testid="application-modal"] button', { hasText: /resume|view cv/i }).first().click(),
    ]);
    H.check('HR can open the uploaded CV', !!cvTab, 'no tab opened');

    const ok = H.summary('demo-real-forms');
    if (!HEADLESS) { say('Done. Windows stay open 15 minutes — click around freely.'); await hr.waitForTimeout(15 * 60 * 1000); }
    await browser.close();
    process.exit(ok ? 0 : 1);
  } catch (err) {
    H.check('demo ran without throwing', false, err.message);
    H.summary('demo-real-forms');
    if (!HEADLESS) await hr.waitForTimeout(10 * 60 * 1000);
    await browser.close();
    process.exit(1);
  }
})();
