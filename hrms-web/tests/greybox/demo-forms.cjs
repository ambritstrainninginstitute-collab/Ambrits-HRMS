/**
 * Live demo (not a test): opens a VISIBLE browser and walks the form flow
 * slowly so a person can watch — build a form, open it, fill it as an
 * applicant, see it in the hiring board. Windows stay open for 15 minutes.
 * Run: node tests/greybox/demo-forms.cjs  (emulator + dev:emulator running)
 */
const { chromium } = require('playwright');
const URL = process.env.GREYBOX_URL || 'http://localhost:3000';
const TITLE = 'Demo: IELTS Trainer';
const say = (m) => console.log(`[demo] ${m}`);

(async () => {
  const browser = await chromium.launch({ headless: false, slowMo: 250, args: ['--start-maximized'] });
  const hrCtx = await browser.newContext({ viewport: null, serviceWorkers: 'block' });
  const hr = await hrCtx.newPage();
  const type = (loc, t) => loc.pressSequentially(t, { delay: 40 });

  say('Logging in as HR');
  await hr.goto(URL + '/', { waitUntil: 'domcontentloaded' });
  await hr.waitForTimeout(3000);
  await hr.fill('input[placeholder*="mail" i], input[type="text"]', 'admin@ambrits.test');
  await hr.fill('input[type="password"]', 'TestAdmin123!');
  await hr.click('button[type="submit"]');
  await hr.waitForTimeout(7000);

  say('Recruitment → Application Forms → New Form');
  await hr.goto(URL + '/hrms/recruitment/forms', { waitUntil: 'domcontentloaded' });
  await hr.waitForTimeout(6000);
  await hr.click('button:has-text("New Form")');
  const m = hr.locator('.hrms-modal-overlay');
  await type(m.locator('label:has-text("Role / form title") input'), TITLE);
  await type(m.locator('label:has-text("Department") input'), 'Academic Faculty');

  say('Adding a choice question and a CV upload');
  await m.locator('button:has-text("+ Question")').first().click();
  await type(m.locator('input[aria-label="Question text"]').last(), 'Preferred shift');
  await m.locator('select[aria-label="Question type"]').last().selectOption('choice');
  const opts = m.locator('textarea[aria-label="Options"]').last();
  await type(opts, 'Morning'); await opts.press('Enter'); await type(opts, 'Evening');
  await m.locator('button:has-text("+ Question")').first().click();
  await type(m.locator('input[aria-label="Question text"]').last(), 'Years of teaching experience');
  await m.locator('button:has-text("Create as draft")').click();
  await hr.waitForTimeout(3000);

  say('Opening the form and copying its link');
  const card = hr.locator('.hrms-job-item', { hasText: TITLE }).first();
  await card.scrollIntoViewIfNeeded();
  await card.locator('button:has-text("Open form")').click();
  await hr.waitForTimeout(2500);
  await card.locator('button:has-text("Copy form link")').click();
  await hr.waitForTimeout(1000);
  const link = await hr.locator('.toast-body').first().innerText();
  say(`Form link: ${link}`);

  say('Applicant (signed out, new window) opens the link and applies');
  const appCtx = await browser.newContext({ viewport: null, serviceWorkers: 'block' });
  const ap = await appCtx.newPage();
  await ap.goto(link, { waitUntil: 'domcontentloaded' });
  await ap.waitForTimeout(3000);
  await type(ap.locator('label:has-text("Full Name") input'), 'Sara Demo');
  await type(ap.locator('label:has-text("Email Address") input'), 'sara.demo@example.com');
  await type(ap.locator('label:has-text("Mobile Number") input'), '9876543210');
  await ap.locator('label.apply-opt', { hasText: 'Evening' }).locator('input').check();
  await type(ap.locator('label:has-text("Years of teaching experience") input'), '4');
  await ap.click('button:has-text("Submit application")');
  await ap.waitForTimeout(3000);

  say('Back to HR: the application is in the hiring board');
  await hr.bringToFront();
  await hr.goto(URL + '/hrms/recruitment', { waitUntil: 'domcontentloaded' });
  await hr.waitForTimeout(6000);
  const cardName = hr.locator('.hrms-ats-card-name', { hasText: 'Sara Demo' }).first();
  await cardName.scrollIntoViewIfNeeded();
  await cardName.click();

  say('Done. Both windows stay open 15 minutes — click around freely.');
  await hr.waitForTimeout(15 * 60 * 1000);
  await browser.close();
})().catch((e) => { console.error('[demo] stopped:', e.message); });
