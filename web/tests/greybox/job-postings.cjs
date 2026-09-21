/**
 * Job postings — HR creates a vacancy, publishes it, closes it.
 *
 * This is the collection the careers website will read, so the checks that
 * matter are the ones about status: a new vacancy must land as a DRAFT (an
 * unfinished role must never appear on a public page), and only an explicit
 * Publish may flip it. The suite drives the real modal rather than calling
 * addJobPosting() directly, because the draft default lives in the UI path.
 */
const H = require('./harness.cjs');

const RECRUITMENT = '/hrms/recruitment';
const TITLE = `Greybox Trainer ${Date.now()}`;

const jobsByTitle = async (title) => (await H.readAll('hrms_job_postings')).filter(j => j.title === title);

async function run() {
  H.reseed();
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });

  try {
    await H.go(page, RECRUITMENT, 8000);
    // Read the job list, not the page: candidate chips lower down carry the
    // same role names, so a body-wide match would pass with zero vacancies.
    // Badges are uppercased by CSS and innerText reflects that — match loosely.
    const list = await page.innerText('.hrms-job-list');

    // Seeded baseline: one published, one draft. Both are visible to HR.
    H.check('seeded published vacancy is listed', /IELTS Speaking Evaluator/i.test(list));
    H.check('seeded draft vacancy is listed for HR', /Academic Counselor/i.test(list));
    H.check('draft carries the Draft badge', /draft/i.test(list));
    H.check('published carries the live badge', /live on careers page/i.test(list));

    // ── Create ────────────────────────────────────────────────────────────
    await page.click('button:has-text("New Vacancy")');
    await page.waitForTimeout(1200);
    const modal = page.locator('.hrms-modal-overlay');
    H.check('new vacancy modal opens', await modal.count() > 0);

    // Scope every selector to the overlay: a bare input selector also matches
    // the page search box sitting behind it, and Playwright then times out on
    // "intercepts pointer events".
    await modal.locator('label:has-text("Job title") input').fill(TITLE);
    await modal.locator('label:has-text("Department") input').fill('Overseas & PTE Faculty');
    await modal.locator('label:has-text("Summary") textarea').fill('Drive PTE speaking batches.');
    await modal.locator('label:has-text("Responsibilities") textarea').fill('Run daily batches\nScore mock tests');
    // Without a screening form the save must be refused — an applicant would
    // otherwise land on a vacancy with no questions to answer.
    await page.click('button:has-text("Create as draft")');
    await page.waitForTimeout(2500);
    H.check('save refused without a screening form', (await jobsByTitle(TITLE)).length === 0);

    await modal.locator('label:has-text("Screening form") select').selectOption('trainer');
    await page.click('button:has-text("Create as draft")');
    await page.waitForTimeout(4000);

    let saved = await jobsByTitle(TITLE);
    H.check('vacancy persisted to hrms_job_postings', saved.length === 1, `found ${saved.length}`);
    const job = saved[0] || {};
    H.check('new vacancy defaults to draft', job.status === 'draft', `status=${job.status}`);
    H.check('never auto-published', job.status !== 'published');
    H.check('multi-line field saved as an array',
      Array.isArray(job.responsibilities) && job.responsibilities.length === 2,
      JSON.stringify(job.responsibilities));
    H.check('screening form saved on the vacancy', job.screeningSet === 'trainer', `screeningSet=${job.screeningSet}`);
    const sets = await H.readAll('hrms_screening_sets');
    H.check('both question sets seeded', ['admin_counselor', 'trainer'].every(id => sets.some(x => x.id === id)), sets.map(x => x.id).join(','));
    H.check('department saved', job.department === 'Overseas & PTE Faculty', job.department);

    // ── Publish ───────────────────────────────────────────────────────────
    await H.go(page, RECRUITMENT, 6000);
    const card = page.locator('.hrms-job-item', { hasText: TITLE });
    await card.locator('button:has-text("Publish")').first().click();
    await page.waitForTimeout(3500);

    saved = await jobsByTitle(TITLE);
    H.check('publish persisted', saved[0] && saved[0].status === 'published', `status=${saved[0] && saved[0].status}`);
    H.check('publishedAt stamped on first publish', !!(saved[0] && saved[0].publishedAt));

    // ── Close ─────────────────────────────────────────────────────────────
    await H.go(page, RECRUITMENT, 6000);
    const live = page.locator('.hrms-job-item', { hasText: TITLE });
    await live.locator('button:has-text("Close")').first().click();
    await page.waitForTimeout(3500);

    saved = await jobsByTitle(TITLE);
    H.check('close persisted', saved[0] && saved[0].status === 'closed', `status=${saved[0] && saved[0].status}`);

    H.check('no request reached the live project', leaks.length === 0, leaks.join(' '));
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await browser.close();
  }

  process.exit(H.summary('job-postings') ? 0 : 1);
}

run();
