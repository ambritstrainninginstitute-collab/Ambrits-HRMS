/**
 * 15 different applicants on EACH of the client's two forms (30 total), signed out, headless.
 * Every applicant gets different name/phone/email/choices/scale/text. Then checks Firestore (candidate, answers, files)
 * and the hiring board (15 cards per form, no duplicates, answers differ per applicant).
 * Needs: npm run emulator (with storage) + dev:emulator (same as demo-real-forms.cjs).
 */
const path = require('path');
const { chromium } = require('playwright');
const H = require('./harness.cjs');

const URL = H.APP_URL;
const FIX = path.join(__dirname, 'fixtures');
const N = Number(process.env.N || 15);
const FIRST = ['Ayesha', 'Imran', 'Fatima', 'Rahul', 'Sana', 'Karthik', 'Zainab', 'Vikram', 'Nida', 'Arjun', 'Meera', 'Tariq', 'Pooja', 'Salman', 'Divya'];
const LAST = ['Siddiqui', 'Khan', 'Begum', 'Reddy', 'Parveen', 'Rao', 'Sultana', 'Naidu', 'Fathima', 'Kumar', 'Iyer', 'Ali', 'Sharma', 'Mirza', 'Nair'];
const AREAS = ['Mehdipatnam', 'Tolichowki', 'Banjara Hills', 'Attapur', 'Gachibowli', 'Charminar', 'Malakpet', 'Kukatpally', 'Nampally', 'Secunderabad', 'Madhapur', 'Mallepally', 'Langar Houz', 'Shaikpet', 'Manikonda'];
const person = (kind, i) => ({
  name: `${FIRST[i]} ${LAST[i]} ${kind[0].toUpperCase()}${i + 1}`,
  phone: `98${kind === 'trainer' ? 7 : 6}${String(1000000 + i * 7919).slice(-7)}`,
  email: `bulk.${kind}${i + 1}@example.com`,
  area: AREAS[i], age: String(22 + i), tag: `${kind}-${i + 1}`,
});

// Fill every question on the current page; choices and text vary with applicant index i.
async function fillPage(page, p, i) {
  for (const field of await page.locator('.gf-q').all()) {
    const label = (await field.innerText()).split('\n')[0];
    if (await field.locator('input[type="file"]').count()) {
      const f = /photo/i.test(label) ? 'dummy.png' : 'dummy.pdf';
      await field.locator('input[type="file"]').setInputFiles(path.join(FIX, f));
    } else if (await field.locator('input[type="radio"]').count()) {
      const r = field.locator('input[type="radio"]');
      await r.nth(i % (await r.count())).check();
    } else if (await field.locator('input[type="checkbox"]').count() > 1) {
      const b = field.locator('input[type="checkbox"]');
      const c = await b.count();
      await b.nth(i % c).check();
      if (i % 2) await b.nth((i + 2) % c).check();
      const other = field.locator('label.apply-opt:has-text("Other") input[type="text"]');
      if (i % 3 === 0 && await other.count()) await other.fill(`Other-${i}`);
    } else if (await field.locator('input[type="checkbox"]').count() === 1) {
      await field.locator('input[type="checkbox"]').check();
    } else if (await field.locator('textarea').count()) {
      await field.locator('textarea').fill(`Answer ${p}.${i}: ${LAST[i]} experience, ${i + 1} years, notice ${i * 5} days.`);
    } else if (await field.locator('input[type="text"]').count()) {
      const me = P.cur;
      const v = /full name/i.test(label) ? me.name : /mobile|whatsapp/i.test(label) ? me.phone : /email/i.test(label) ? me.email
        : /location|city/i.test(label) ? me.area : /^age/i.test(label) ? me.age : /salary/i.test(label) ? `${20000 + i * 1500}`
        : `${label.slice(0, 18)} ${me.tag}`;
      await field.locator('input[type="text"]').first().fill(v);
    }
  }
}
const P = { cur: null };

(async () => {
  H.reseed();
  const browser = await chromium.launch({ headless: true });
  const hr = await (await browser.newContext({ serviceWorkers: 'block' })).newPage();
  const ids = {};
  try {
    await hr.goto(URL + '/', { waitUntil: 'domcontentloaded' });
    await hr.waitForTimeout(3000);
    await hr.fill('input[placeholder*="mail" i], input[type="text"]', 'admin@ambrits.test');
    await hr.fill('input[type="password"]', 'TestAdmin123!');
    await hr.click('button[type="submit"]');
    await hr.waitForTimeout(7000);

    for (const [title, tpl, dept, want] of [['Admission Counselor', 'admin_counselor', 'Student Counseling & Admissions', 30], ['IELTS Trainer', 'trainer', 'Academic Faculty', 31]]) {
      await hr.goto(URL + '/hrms/recruitment/forms', { waitUntil: 'domcontentloaded' });
      await hr.waitForTimeout(5000);
      await hr.click('button:has-text("New Form")');
      const m = hr.locator('.hrms-modal-overlay');
      await m.locator('label:has-text("Role / form title") input').fill(title);
      await m.locator('label:has-text("Department") input').fill(dept);
      await m.locator('label:has-text("Start from") select').selectOption(tpl);
      await hr.waitForTimeout(1500);
      await m.locator('button:has-text("Create as draft")').click();
      await hr.waitForTimeout(2500);
      await hr.locator('.hrms-job-item', { hasText: title }).first().locator('button:has-text("Open form")').click();
      await hr.waitForTimeout(2000);
      const doc = (await H.readAll('hrms_job_postings')).find((j) => j.title === title) || {};
      ids[tpl] = doc.id;
      const n = (doc.sections || []).flatMap((s) => s.questions).length;
      H.check(`"${title}" form created, open, ${want} questions`, doc.status === 'published' && n === want, `status=${doc.status} q=${n}`);
    }

    for (const tpl of ['admin_counselor', 'trainer']) {
      const kind = tpl === 'trainer' ? 'trainer' : 'admin';
      for (let i = 0; i < N; i++) {
        P.cur = person(kind, i);
        const ctx = await browser.newContext({ serviceWorkers: 'block' });
        const ap = await ctx.newPage();
        const errs = [];
        ap.on('pageerror', (e) => errs.push(e.message));
        try {
          await ap.goto(`${URL}/apply/${ids[tpl]}`, { waitUntil: 'domcontentloaded' });
          await ap.waitForSelector('[data-testid="apply-progress"]', { timeout: 20000 });
          const total = Number(((await ap.locator('[data-testid="apply-progress"]').innerText()).match(/of (\d+)/) || [])[1]);
          for (let p = 1; p <= total; p++) {
            await fillPage(ap, p, i);
            await ap.click(p < total ? 'button:has-text("Next")' : 'button[type="submit"], .gf-btn:last-of-type');
            await ap.waitForTimeout(p < total ? 500 : 3000);
          }
          await ap.waitForSelector('[data-testid="apply-done"]', { timeout: 30000 });
          H.check(`${kind} #${i + 1} (${P.cur.name}) submitted`, errs.length === 0, errs.join('|'));
        } catch (e) {
          H.check(`${kind} #${i + 1} (${P.cur.name}) submitted`, false, `${e.message.split('\n')[0]} | ${await ap.locator('.apply-error').innerText().catch(() => '')}`);
        }
        await ctx.close();
      }
    }

    // Firestore: every applicant stored once, with their own data, answers and files.
    const cands = await H.readAll('hrms_candidates');
    for (const [tpl, kind] of [['admin_counselor', 'admin'], ['trainer', 'trainer']]) {
      const mine = cands.filter((c) => c.jobId === ids[tpl]);
      H.check(`${kind}: ${N} applications stored`, mine.length === N, `found ${mine.length}`);
      H.check(`${kind}: names, phones and emails all unique and correct`, new Set(mine.map((c) => c.name)).size === N && new Set(mine.map((c) => c.phone)).size === N
        && Array.from({ length: N }, (_, i) => person(kind, i)).every((p) => mine.some((c) => c.name === p.name && c.phone === p.phone)), mine.map((c) => c.name).join(', ').slice(0, 200));
      const nonFile = (await H.readAll('hrms_job_postings')).find((j) => j.id === ids[tpl]).sections.flatMap((x) => x.questions).filter((q) => q.type !== 'file').length;
      let ansOk = 0; let filesOk = 0; const sigs = new Set();
      for (const c of mine) {
        const r = (await H.readDoc('hrms_application_answers', c.id))?.responses || [];
        const f = (await H.readDoc('hrms_application_files', c.id))?.files || {};
        if (r.length >= nonFile) ansOk++;
        if (f.photo?.path && (f.resume?.path || f.cv?.path || Object.keys(f).length >= 2)) filesOk++;
        sigs.add(JSON.stringify(r.map((x) => x.answer)));
      }
      H.check(`${kind}: every application has its full answer set`, ansOk === N, `${ansOk}/${N}`);
      H.check(`${kind}: every application has CV + photo stored`, filesOk === N, `${filesOk}/${N}`);
      H.check(`${kind}: answers differ between applicants (not copies)`, sigs.size === N, `${sigs.size} distinct`);
    }

    // Hiring board: counts per form and one popup per form.
    await hr.goto(URL + '/hrms/recruitment', { waitUntil: 'domcontentloaded' });
    await hr.waitForTimeout(7000);
    const cards = await hr.locator('[data-testid^="candidate-"]').count();
    H.check(`hiring board shows at least all ${N * 2} cards`, cards >= N * 2, `cards=${cards}`);
    // Every one of the applicants, by name, must be a visible card under the right job (position text on the card).
    for (const [tpl, kind, title] of [['admin_counselor', 'admin', 'Admission Counselor'], ['trainer', 'trainer', 'IELTS Trainer']]) {
      const bad = [];
      for (let i = 0; i < N; i++) {
        const p = person(kind, i);
        const c = cands.find((x) => x.jobId === ids[tpl] && x.name === p.name);
        const card = c && hr.locator(`[data-testid="candidate-${c.id}"]`);
        const txt = card && (await card.count()) === 1 ? await card.innerText() : '';
        if (!txt.includes(p.name) || !txt.includes(title)) bad.push(`${p.name} -> ${txt.replace(/\s+/g, ' ').slice(0, 60) || 'NO CARD'}`);
      }
      H.check(`${kind}: all ${N} applicants visible on the board by name under "${title}"`, bad.length === 0, bad.join(' | '));
    }
    for (const tpl of ['admin_counselor', 'trainer']) {
      const c = cands.find((x) => x.jobId === ids[tpl] && x.name === person(tpl === 'trainer' ? 'trainer' : 'admin', 7).name);
      const name = hr.locator(`[data-testid="candidate-${c?.id}"] .hrms-ats-card-name`);
      await name.scrollIntoViewIfNeeded();
      await name.click();
      // The popup loads that person's answers after it opens; wait for them (up to 12 s) instead of a fixed 1.2 s.
      const want = `${tpl === 'trainer' ? 'trainer' : 'admin'}-8`;
      for (let t = 0; t < 24 && !(await hr.locator('[data-testid="application-modal"]').innerText().catch(() => '')).includes(want); t++) await hr.waitForTimeout(500);
      const modal = await hr.locator('[data-testid="application-modal"]').innerText();
      H.check(`${tpl}: popup of applicant #8 shows their own data`, modal.includes(c.name) && modal.includes(`${tpl === 'trainer' ? 'trainer' : 'admin'}-8`), modal.slice(0, 120).replace(/\n/g, ' '));
      await hr.mouse.click(5, 5); // click the dim overlay to close
      await hr.waitForTimeout(500);
    }
    const ok = H.summary('bulk-applicants');
    await browser.close();
    process.exit(ok ? 0 : 1);
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
    H.summary('bulk-applicants');
    await browser.close();
    process.exit(1);
  }
})();
