/**
 * The Trainer form, end to end, with a photo. [black-box][grey-box][regression]
 * An applicant (signed out) fills every page of the client's Trainer form, uploads CV + certificate + a real photo and submits;
 * HR then sees the application on the hiring board with the photo at the top of the popup. Also opens the form on a phone.
 * demo-real-forms.cjs covers the Counselor form; this is the Trainer one (tick-many questions, three uploads, tick-box declaration).
 * Emulator only (needs Storage).
 */
const { devices } = require('playwright');
const { chromium } = require('playwright');
const { doc, setDoc } = require('firebase/firestore');
const H = require('./harness.cjs');

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF');
const TEXT = [[/full name/i, 'Ayesha Siddiqui'], [/whatsapp|mobile/i, '9876512345'], [/email/i, 'ayesha.trainer@example.com'], [/location|city/i, 'Tolichowki, Hyderabad'],
  [/^age/i, '29'], [/salary/i, '35,000 per month'], [/qualification/i, 'MA English'], [/score/i, 'IELTS 8.0']];

async function fillPage(page) {
  for (const field of await page.locator('.gf-q').all()) {
    const label = (await field.innerText()).split('\n')[0];
    if (await field.locator('input[type="file"]').count()) {
      const photo = /photo/i.test(label);
      await field.locator('input[type="file"]').setInputFiles({ name: photo ? 'me.png' : 'doc.pdf', mimeType: photo ? 'image/png' : 'application/pdf', buffer: photo ? PNG : PDF });
    } else if (await field.locator('input[type="radio"]').count()) {
      const radios = field.locator('input[type="radio"]');
      await radios.nth(/rate|how comfortable/i.test(label) ? 3 : 0).check();
    } else if (await field.locator('input[type="checkbox"]').count() > 1) {
      const boxes = field.locator('input[type="checkbox"]'); await boxes.nth(0).check(); await boxes.nth(1).check();
    } else if (await field.locator('input[type="checkbox"]').count() === 1) {
      await field.locator('input[type="checkbox"]').check();
    } else if (await field.locator('textarea').count()) {
      await field.locator('textarea').fill('I teach through short speaking drills and weekly mock tests.');
    } else if (await field.locator('input[type="text"]').count()) {
      await field.locator('input[type="text"]').first().fill((TEXT.find(([re]) => re.test(label)) || [null, 'Helping students succeed'])[1]);
    }
  }
}

(async () => {
  H.reseed();
  const fs = await H.db();
  const tpl = await H.readDoc('hrms_screening_sets', 'trainer');
  const JOB = 'trainer-e2e', TITLE = 'Trainer Pre-Screening Form — Ambrits Training Hub';
  const now = new Date();
  await setDoc(doc(fs, 'hrms_job_postings', JOB), {
    title: TITLE, formTitle: '', description: '', department: '', location: '', employmentType: '', openings: 1, priority: 'Active',
    responsibilities: [], requirements: [], benefits: [], screeningSet: 'trainer', sections: tpl.sections, intro: tpl.intro, declaration: tpl.declaration,
    theme: { color: '#3C6B4C', background: '#ECF0ED', nextLabel: 'Next', backLabel: 'Back', submitLabel: 'Submit' },
    postedDate: '2026-10-05', status: 'published', publishedAt: now, createdAt: now, updatedAt: now,
  });

  const browser = await chromium.launch();
  try {
    // ── phone first: the form opens, fits the screen, and Next works ──
    const { defaultBrowserType, ...phone } = devices['iPhone 13'];
    const mob = await (await browser.newContext({ ...phone, serviceWorkers: 'block' })).newPage();
    await mob.goto(`${H.APP_URL}/apply/${JOB}`, { waitUntil: 'domcontentloaded' }); await mob.waitForSelector('.gf-q', { timeout: 30000 });
    const over = await mob.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    H.check('phone: the Trainer form fits the screen (no sideways scroll)', over <= 1, `overflow=${over}px`);
    await fillPage(mob); await mob.locator('.apply-nav .gf-btn').last().click(); await mob.waitForTimeout(800);
    H.check('phone: Next moves to page 2', /Page 2 of 6/.test(await mob.locator('[data-testid="apply-progress"]').innerText()));
    await mob.context().close();

    // ── applicant on a laptop, signed out ──
    const ap = await (await browser.newContext({ viewport: { width: 1200, height: 900 }, serviceWorkers: 'block' })).newPage();
    await ap.goto(`${H.APP_URL}/apply/${JOB}`, { waitUntil: 'domcontentloaded' }); await ap.waitForSelector('.gf-q', { timeout: 30000 });
    const total = Number(((await ap.locator('[data-testid="apply-progress"]').innerText()).match(/of (\d+)/) || [])[1]);
    H.check('the form is the client\'s 6 pages', total === 6, `pages=${total}`);
    H.check('heading is the client\'s own form title', (await ap.locator('h1').innerText()).trim() === TITLE);
    let photoNote = 0, otherUploads = 0, otherNote = 0;
    for (let p = 1; p <= total; p++) {
      for (const q of await ap.locator('.gf-q:has(input[type="file"])').all()) { // privacy sentence: under the photo question only, not CV / certificate
        const n = await q.locator('[data-testid="media-privacy"]').count();
        if (/photo/i.test((await q.innerText()).split('\n')[0])) photoNote += n; else { otherUploads++; otherNote += n; }
      }
      await fillPage(ap);
      await ap.click(p < total ? '.apply-nav .gf-btn' : 'button[type="submit"]');
      await ap.waitForTimeout(p < total ? 900 : 6000);
      if (p === total - 1) H.check('the last page opens clean (no error before it is seen)', (await ap.locator('p.apply-error').count()) === 0);
    }
    H.check('privacy sentence shows under the photo question', photoNote === 1, `photoNote=${photoNote}`);
    H.check('and not under the CV / certificate uploads', otherUploads >= 2 && otherNote === 0, `uploads=${otherUploads} withNote=${otherNote}`);
    H.check('applicant sees the confirmation', (await ap.locator('[data-testid="apply-done"]').count()) === 1, await ap.locator('p.apply-error').innerText().catch(() => ''));

    // ── what landed in the database ──
    const app = (await H.readAll('hrms_candidates')).find((c) => c.jobId === JOB) || {};
    H.check('application saved with name, phone (from WhatsApp) and position', app.name === 'Ayesha Siddiqui' && app.phone === '9876512345' && app.position === TITLE, `${app.name} / ${app.phone} / ${app.position}`);
    const resp = (await H.readDoc('hrms_application_answers', app.id))?.responses || [];
    const ans = (id) => resp.find((r) => r.questionId === id)?.answer;
    H.check('all 28 non-file answers saved', resp.length === 28, `answers=${resp.length}`);
    H.check('tick-many answers saved whole (certifications, own tests, shift)', ['certifications', 'tookTestSelf', 'shift'].every((id) => Array.isArray(ans(id)) && ans(id).length >= 1), JSON.stringify([ans('certifications'), ans('tookTestSelf'), ans('shift')]));
    H.check('the declaration tick is saved', ans('declaration') === true);
    const files = (await H.readDoc('hrms_application_files', app.id))?.files || {};
    H.check('CV, certificate and photo are all stored', !!(files.cv?.path && files.certificates?.path && files.photo?.path), Object.keys(files).join(','));

    // ── HR side ──
    const hr = await H.openApp({ as: 'admin' });
    await H.go(hr.page, '/hrms/recruitment', 7000);
    const name = hr.page.locator(`[data-testid="candidate-${app.id}"] .hrms-ats-card-name`);
    await name.scrollIntoViewIfNeeded(); await name.click(); await hr.page.waitForTimeout(3000);
    const modal = hr.page.locator('[data-testid="application-modal"]');
    const img = modal.locator('img.hrms-cand-photo');
    H.check('HR sees the candidate\'s photo at the top of the popup', (await img.count()) === 1 && await img.evaluate((i) => i.complete && i.naturalWidth > 0).catch(() => false));
    const text = await modal.innerText();
    H.check('answers are grouped by the form\'s pages', /Education & Certification/.test(text) && /Skill Assessment/.test(text) && /Availability & Salary/.test(text));
    // Buttons are named for the file, not the form's question: labelOf in RecruitmentModule.jsx.
    H.check('CV and certificate buttons are there', /View CV/.test(text) && /View certificate/.test(text), text.slice(-300));
    await hr.browser.close();
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await browser.close();
    process.exit(H.summary('trainer-apply') ? 0 : 1);
  }
})();
