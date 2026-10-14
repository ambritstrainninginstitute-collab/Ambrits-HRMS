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
    H.check('published carries the live badge', /open — accepting/i.test(list));

    // ── Create ────────────────────────────────────────────────────────────
    await page.click('button:has-text("New Form")');
    await page.waitForTimeout(1200);
    const modal = page.locator('.hrms-modal-overlay');
    H.check('new vacancy modal opens', await modal.count() > 0);

    // Scope every selector to the overlay: a bare input selector also matches
    // the page search box sitting behind it, and Playwright then times out on
    // "intercepts pointer events".
    await modal.locator('label:has-text("Role / form title") input').fill(TITLE);
    await modal.locator('label:has-text("Department") input').fill('Overseas & PTE Faculty');
    await modal.locator('label:has-text("Summary") textarea').fill('Drive PTE speaking batches.');
    await modal.locator('label:has-text("Responsibilities") textarea').fill('Run daily batches\nScore mock tests');
    // Start from the trainer template: the form gets its own copy of its questions.
    await modal.locator('label:has-text("Start from") select').selectOption('trainer');
    await page.waitForTimeout(1500);

    // ── Employment type is a list HR can extend, not a fixed dropdown ────
    const picker = modal.locator('[data-testid="employment-types"]');
    const chips = () => picker.locator('button[role="radio"]').allInnerTexts();
    const chosen = () => picker.locator('button[role="radio"][aria-checked="true"]').allInnerTexts();
    const start = await chips();
    H.check('employment type offers Full-Time, Part-Time and Work From Home',
      ['Full-Time', 'Part-Time', 'Work From Home'].every((t) => start.includes(t)), start.join(','));
    H.check('a new form starts on the first type', (await chosen()).join() === 'Full-Time', (await chosen()).join());
    await picker.locator('button[role="radio"]', { hasText: 'Work From Home' }).click();
    H.check('tapping a type selects it', (await chosen()).join() === 'Work From Home', (await chosen()).join());
    await picker.locator('input').fill('Night Shift');
    await picker.locator('input').press('Enter');
    await page.waitForTimeout(600);
    H.check('Enter in the add box adds and selects the type without submitting the form',
      (await chosen()).join() === 'Night Shift' && (await modal.count()) > 0 && (await jobsByTitle(TITLE)).length === 0,
      `chosen=${(await chosen()).join()} jobs=${(await jobsByTitle(TITLE)).length}`);
    await picker.locator('input').fill('night   shift');
    await picker.locator('.hrms-type-add button').click();
    H.check('adding the same type again (other case) does not duplicate it',
      (await chips()).filter((t) => t.toLowerCase() === 'night shift').length === 1, (await chips()).join(','));
    await picker.locator('input').fill('Weekend Batch');
    await picker.locator('.hrms-type-add button').click();
    H.check('a typed type is added and selected', (await chosen()).join() === 'Weekend Batch', (await chosen()).join());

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
    H.check('template recorded on the form', job.screeningSet === 'trainer', `screeningSet=${job.screeningSet}`);
    H.check('form owns a copy of the template questions', (job.sections || []).flatMap((x) => x.questions).length === 31);
    const sets = await H.readAll('hrms_screening_sets');
    H.check('both question sets seeded', ['admin_counselor', 'trainer'].every(id => sets.some(x => x.id === id)), sets.map(x => x.id).join(','));
    H.check('department saved', job.department === 'Overseas & PTE Faculty', job.department);
    H.check('the form saved the chosen employment type', job.employmentType === 'Weekend Batch', job.employmentType);
    const cfg = await H.readDoc('hrms_settings', 'config');
    H.check('added types are kept in settings for every future form',
      !!cfg && ['Night Shift', 'Weekend Batch', 'Work From Home'].every((t) => (cfg.employmentTypes || []).includes(t)),
      JSON.stringify(cfg && cfg.employmentTypes));

    // ── Publish ───────────────────────────────────────────────────────────
    await H.go(page, RECRUITMENT, 6000);
    const card = page.locator('.hrms-job-item', { hasText: TITLE });
    await card.locator('button:has-text("Open form")').first().click();
    await page.waitForTimeout(3500);

    saved = await jobsByTitle(TITLE);
    H.check('publish persisted', saved[0] && saved[0].status === 'published', `status=${saved[0] && saved[0].status}`);
    H.check('publishedAt stamped on first publish', !!(saved[0] && saved[0].publishedAt));

    // ── Close ─────────────────────────────────────────────────────────────
    await H.go(page, RECRUITMENT, 6000);
    const live = page.locator('.hrms-job-item', { hasText: TITLE });
    await live.locator('button:has-text("Close form")').first().click();
    await page.waitForTimeout(3500);

    saved = await jobsByTitle(TITLE);
    H.check('close persisted', saved[0] && saved[0].status === 'closed', `status=${saved[0] && saved[0].status}`);

    // ── Removing a type from the list never touches forms that already use it ──
    await H.go(page, RECRUITMENT, 6000);
    await page.click('button:has-text("New Form")');
    await page.waitForTimeout(1200);
    const modal2 = page.locator('.hrms-modal-overlay');
    const picker2 = modal2.locator('[data-testid="employment-types"]');
    const chipOf = (t) => picker2.locator('.hrms-type-chip', { hasText: t });
    await chipOf('Night Shift').locator('.hrms-type-x').click();
    await chipOf('Weekend Batch').locator('.hrms-type-x').click();
    await page.waitForTimeout(1500);
    const cfg2 = await H.readDoc('hrms_settings', 'config');
    H.check('a removed type leaves the saved list',
      !!cfg2 && !cfg2.employmentTypes.includes('Night Shift') && !cfg2.employmentTypes.includes('Weekend Batch') && cfg2.employmentTypes.includes('Part-Time'),
      JSON.stringify(cfg2 && cfg2.employmentTypes));
    H.check('the selected type has no remove button', (await chipOf('Full-Time').locator('.hrms-type-x').count()) === 0);
    await modal2.locator('.hrms-job-form-close').click();

    await H.go(page, RECRUITMENT, 6000);
    await page.locator('.hrms-job-item', { hasText: TITLE }).locator('button:has-text("Edit")').first().click();
    await page.waitForTimeout(1500);
    const picker3 = page.locator('.hrms-modal-overlay [data-testid="employment-types"]');
    H.check('an old form still shows and keeps its type after HR removed it from the list',
      (await picker3.locator('button[role="radio"][aria-checked="true"]').allInnerTexts()).join() === 'Weekend Batch');
    H.check('that type cannot be removed while the form uses it',
      (await picker3.locator('.hrms-type-chip', { hasText: 'Weekend Batch' }).locator('.hrms-type-x').count()) === 0);
    await page.locator('.hrms-modal-overlay .hrms-job-form-close').click();

    // The public form shows whatever type the form carries.
    await H.go(page, `/apply/${job.id}?preview=1`, 4000);
    H.check('the public form shows the employment type', /Weekend Batch/.test(await page.innerText('body')));

    H.check('no request reached the live project', leaks.length === 0, leaks.join(' '));
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await browser.close();
  }

  process.exit(H.summary('job-postings') ? 0 : 1);
}

run();
