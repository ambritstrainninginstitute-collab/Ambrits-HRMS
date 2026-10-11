/**
 * The public application form under real-world abuse. [black-box][grey-box][negative][aggressive]
 * Every case is the applicant's side (signed out, in a browser); each one reads the database afterwards.
 *  V  bad / good emails and phones, blank names, required fields           H  hidden-field bot trap
 *  F  bad files through the real file picker                               S  link tags (Meta ad, ?src=)
 *  D  double / rapid submit, no internet at submit, no internet at upload  X  script text, Arabic, Telugu, emoji, long text
 *  L  closed / draft / wrong link                                          M  6 phone / in-app-browser setups, full applications
 *  P  8 applicants at the same moment                                      B  Back keeps answers
 * Emulator only.
 */
const { devices, chromium } = require('playwright');
const { doc, setDoc } = require('firebase/firestore');
const H = require('./harness.cjs');

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF');
const now = new Date();
const page1 = [
  { id: 'fullName', type: 'short', label: 'Full name', required: true },
  { id: 'email', type: 'short', label: 'Email address', required: true },
  { id: 'mobile', type: 'short', label: 'Mobile number', required: true },
  { id: 'whatsapp', type: 'short', label: 'WhatsApp number' },
  { id: 'city', type: 'short', label: 'City' },
];
const mkSections = (withFiles) => [
  { id: 's1', title: 'About you', questions: page1 },
  { id: 's2', title: 'More', questions: [
    { id: 'about', type: 'paragraph', label: 'Tell us about yourself' },
    ...(withFiles ? [{ id: 'cv', type: 'file', label: 'Upload your CV', required: true }, { id: 'photo', type: 'file', label: 'Passport photo' }] : []),
    { id: 'declaration', type: 'checkbox', label: 'I confirm the details are true', required: true },
  ] },
];
const job = (title, status, withFiles) => ({
  title, formTitle: '', description: '', department: '', location: '', employmentType: '', openings: 1, priority: 'Active',
  responsibilities: [], requirements: [], benefits: [], screeningSet: '', sections: mkSections(withFiles), intro: [], declaration: '',
  theme: { color: '#3C6B4C', background: '#ECF0ED', nextLabel: 'Next', backLabel: 'Back', submitLabel: 'Submit' },
  postedDate: '2026-10-11', status, publishedAt: now, createdAt: now, updatedAt: now,
});

const Q = (p, label) => p.locator('.gf-q', { hasText: label }).first();
const txt = (p, label, v) => Q(p, label).locator('input[type="text"], textarea').first().fill(v);
const next = (p) => p.locator('.apply-nav button.gf-btn').last().click();
const err = async (p) => ((await p.locator('p.apply-error').count()) ? (await p.locator('p.apply-error').first().innerText()) : '');
const pageNo = async (p) => Number(((await p.locator('.gf-pageof').innerText().catch(() => '')).match(/Page (\d+)/) || [])[1]);
const good = (n) => ({ name: `Applicant ${n}`, email: `app${n}@example.com`, mobile: `98765${String(10000 + n).slice(-5)}` });

async function fillPage1(p, d) {
  await txt(p, 'Full name', d.name); await txt(p, 'Email address', d.email); await txt(p, 'Mobile number', d.mobile);
  if (d.whatsapp) await txt(p, 'WhatsApp number', d.whatsapp);
  if (d.city) await txt(p, 'City', d.city);
}
async function fillPage2(p, d, withFiles) {
  if (d.about) await txt(p, 'Tell us about yourself', d.about);
  if (withFiles) {
    await Q(p, 'Upload your CV').locator('input[type="file"]').setInputFiles({ name: 'cv.pdf', mimeType: 'application/pdf', buffer: PDF });
    await Q(p, 'Passport photo').locator('input[type="file"]').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: PNG });
  }
  await Q(p, 'I confirm').locator('input[type="checkbox"]').check();
}
async function applyFull(p, d, withFiles, { submit = true } = {}) {
  await fillPage1(p, d); await next(p); await p.waitForSelector('text=Tell us about yourself');
  await fillPage2(p, d, withFiles);
  if (submit) await p.locator('button[type="submit"]').click();
}
const cardsBy = (email) => H.readWhere('hrms_candidates', 'email', '==', email);
const until = async (fn, ms = 20000) => { const t = Date.now(); for (;;) { try { const v = await fn(); if (v) return v; } catch { /* retry */ } if (Date.now() - t > ms) return false; await new Promise((r) => setTimeout(r, 400)); } };
const done = (p, ms = 25000) => p.locator('[data-testid="apply-done"]').waitFor({ timeout: ms }).then(() => true).catch(() => false);

(async () => {
  H.reseed();
  const fs = await H.db();
  await setDoc(doc(fs, 'hrms_job_postings', 'res-main'), job('Resilience Role (files)', 'published', true));
  await setDoc(doc(fs, 'hrms_job_postings', 'res-nofile'), job('Resilience Role (no files)', 'published', false));
  await setDoc(doc(fs, 'hrms_job_postings', 'res-closed'), job('Closed Role', 'closed', false));
  await setDoc(doc(fs, 'hrms_job_postings', 'res-draft'), job('Draft Role', 'draft', false));

  const browser = await chromium.launch();
  const open = async (jobId = 'res-nofile', { ctxOpts = {}, init, query = '' } = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, serviceWorkers: 'block', ...ctxOpts });
    if (init) await ctx.addInitScript(init);
    const p = await ctx.newPage();
    const errors = []; p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(`${H.APP_URL}/apply/${jobId}${query}`, { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('.gf-q', { timeout: 40000 });
    return { ctx, p, errors };
  };

  try {
    // ── V. validation tables ──
    const badEmails = ['plain', '@x.com', 'a@b', 'a b@c.com', 'a@@b.com', 'a@b.', 'x', 'a@b.c', 'name@', '@', 'a@ b.com', 'mail.example.com'];
    const goodEmails = ['a@b.co', 'first.last@example.com', 'x+y@mail.example.org', 'UPPER@CASE.COM', 'n1@d1.in', ' padded@example.com '];
    const badPhones = ['12345', 'abc', '98765abcde', '+', '()', '98765 123', '1234567890123456', '98765.12345', '9876512345!', '--', 'phone', '0'];
    const goodPhones = ['9876512345', '98765 12345', '+91 98765 12345', '+91-98765-12345', '09876512345', '(040) 2345 6789'];
    {
      const { ctx, p } = await open();
      const tryNext = async (over) => { await p.goto(`${H.APP_URL}/apply/res-nofile`, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('.gf-q'); await fillPage1(p, { ...good(1), ...over }); await next(p); await p.waitForTimeout(250); return { err: await err(p), pg: await pageNo(p) }; };
      let bad = 0, bad2 = 0, okE = 0, okP = 0;
      for (const e of badEmails) { const r = await tryNext({ email: e }); if (r.pg === 1 && /valid email/i.test(r.err)) bad++; else console.log('  email not refused:', JSON.stringify(e), r); }
      H.check(`V ${badEmails.length} bad emails are refused with a clear message`, bad === badEmails.length, `${bad}/${badEmails.length}`);
      for (const e of goodEmails) { const r = await tryNext({ email: e }); if (r.pg === 2) okE++; else console.log('  good email refused:', JSON.stringify(e), r); }
      H.check(`V ${goodEmails.length} good emails go through`, okE === goodEmails.length, `${okE}/${goodEmails.length}`);
      for (const v of badPhones) { const r = await tryNext({ mobile: v }); if (r.pg === 1 && /valid mobile/i.test(r.err)) bad2++; else console.log('  phone not refused:', JSON.stringify(v), r); }
      H.check(`V ${badPhones.length} bad mobile numbers are refused`, bad2 === badPhones.length, `${bad2}/${badPhones.length}`);
      for (const v of goodPhones) { const r = await tryNext({ mobile: v }); if (r.pg === 2) okP++; else console.log('  good phone refused:', JSON.stringify(v), r); }
      H.check(`V ${goodPhones.length} good mobile numbers go through`, okP === goodPhones.length, `${okP}/${goodPhones.length}`);
      const wa = await tryNext({ whatsapp: 'not a number' });
      H.check('V a bad WhatsApp number is refused too', wa.pg === 1 && /WhatsApp/i.test(wa.err), wa.err);
      const waOk = await tryNext({ whatsapp: '' });
      H.check('V an empty optional WhatsApp number is fine', waOk.pg === 2);
      for (const [label, over] of [['empty name', { name: '' }], ['spaces-only name', { name: '    ' }], ['empty email', { email: '' }], ['empty mobile', { mobile: '' }], ['spaces-only mobile', { mobile: '   ' }]]) {
        const r = await tryNext(over);
        H.check(`V required: ${label} stays on page 1`, r.pg === 1 && /Please answer/i.test(r.err), r.err);
      }
      await ctx.close();
    }

    // ── F. files through the picker ──
    {
      const { ctx, p } = await open('res-main');
      await fillPage1(p, good(2)); await next(p); await p.waitForSelector('text=Tell us about yourself');
      const pick = async (name, mimeType, buffer) => { await Q(p, 'Upload your CV').locator('input[type="file"]').setInputFiles({ name, mimeType, buffer }); await p.waitForTimeout(250); return (await Q(p, 'Upload your CV').innerText()); };
      H.check('F an 11 MB file is refused with a message', /over 10 MB/i.test(await pick('big.pdf', 'application/pdf', Buffer.alloc(11 * 1024 * 1024, 1))));
      for (const [n, m] of [['run.exe', 'application/x-msdownload'], ['clip.mp4', 'video/mp4'], ['pic.heic', 'image/heic'], ['page.html', 'text/html'], ['pic.webp', 'image/webp'], ['a.zip', 'application/zip']]) {
        H.check(`F ${n} is refused as the wrong type`, /PDF, DOCX, JPG or PNG only/i.test(await pick(n, m, Buffer.from('xx'))));
      }
      H.check('F a normal PDF is accepted', /✓ cv\.pdf/.test(await pick('cv.pdf', 'application/pdf', PDF)));
      H.check('F a 9 MB PDF is accepted', /✓ nine\.pdf/.test(await pick('nine.pdf', 'application/pdf', Buffer.alloc(9 * 1024 * 1024, 1))));
      await Q(p, 'I confirm').locator('input[type="checkbox"]').check();
      await p.locator('button[type="submit"]').click();
      H.check('F the application with a 9 MB CV is saved', await done(p, 60000));
      const c = (await cardsBy(good(2).email))[0];
      const f = c && (await H.readDoc('hrms_application_files', c.id));
      H.check('F the CV is recorded with its real size', !!f && f.files.cv && f.files.cv.size === 9 * 1024 * 1024, JSON.stringify(f && f.files));
      await ctx.close();
    }

    // ── D. double and rapid submit ──
    {
      const d = good(3); const { ctx, p } = await open('res-nofile');
      await applyFull(p, d, false, { submit: false });
      await p.evaluate(() => { const b = document.querySelector('button[type="submit"]'); for (let i = 0; i < 6; i++) b.click(); });
      H.check('D six instant clicks still show one confirmation', await done(p));
      await p.waitForTimeout(2500);
      H.check('D and exactly ONE application is saved', (await cardsBy(d.email)).length === 1, `${(await cardsBy(d.email)).length}`);
      await ctx.close();
    }
    {
      const d = good(4); const { ctx, p } = await open('res-nofile');
      await applyFull(p, d, false, { submit: false });
      await p.locator('button[type="submit"]').dblclick();
      H.check('D a double-click shows one confirmation', await done(p));
      await p.waitForTimeout(2500);
      H.check('D and exactly ONE application is saved (double-click)', (await cardsBy(d.email)).length === 1, `${(await cardsBy(d.email)).length}`);
      await ctx.close();
    }

    // ── D. no internet at the moment of Submit (form without files) ──
    {
      const d = good(5); const { ctx, p } = await open('res-nofile', { init: () => { window.__applyCommitTimeoutMs = 3000; } });
      await applyFull(p, d, false, { submit: false });
      await ctx.setOffline(true);
      await p.locator('button[type="submit"]').click();
      await p.waitForSelector('p.apply-error', { timeout: 15000 });
      H.check('D offline: the applicant is told the internet is slow (no endless spinner)', /internet is slow/i.test(await err(p)), await err(p));
      H.check('D offline: the button is usable again', !(await p.locator('button[type="submit"]').isDisabled()));
      H.check('D offline: nothing is saved yet', (await cardsBy(d.email)).length === 0);
      await ctx.setOffline(false);
      await p.waitForTimeout(1500);
      await p.locator('button[type="submit"]').click();
      H.check('D back online: pressing Submit again shows the confirmation', await done(p, 40000));
      await until(async () => (await cardsBy(d.email)).length >= 1, 20000);
      await p.waitForTimeout(2500);
      H.check('D back online: exactly ONE application exists, never two', (await cardsBy(d.email)).length === 1, `${(await cardsBy(d.email)).length}`);
      await ctx.close();
    }
    // ── D. no internet while the CV uploads ──
    {
      const d = good(6); const { ctx, p } = await open('res-main', { init: () => { window.__applyUploadRetryMs = 3000; } });
      await applyFull(p, d, true, { submit: false });
      await ctx.setOffline(true);
      await p.locator('button[type="submit"]').click();
      await p.waitForSelector('p.apply-error', { timeout: 30000 });
      H.check('D offline upload: a clear message, not 10 minutes of spinner', /internet is slow|Could not submit/i.test(await err(p)), await err(p));
      await ctx.setOffline(false);
      await p.waitForTimeout(1500);
      await p.locator('button[type="submit"]').click();
      H.check('D upload retry: confirmation after the connection returns', await done(p, 60000));
      await p.waitForTimeout(2500);
      const cards = await cardsBy(d.email);
      H.check('D upload retry: exactly ONE application with its files', cards.length === 1 && !!(await H.readDoc('hrms_application_files', cards[0].id))?.files?.cv, `${cards.length}`);
      await ctx.close();
    }

    // ── H. bot trap ──
    {
      const d = good(7); const { ctx, p } = await open('res-nofile');
      await applyFull(p, d, false, { submit: false });
      await p.evaluate(() => { const i = document.querySelector('input[name="hp-field"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, 'http://spam.example'); i.dispatchEvent(new Event('input', { bubbles: true })); });
      await p.locator('button[type="submit"]').click();
      H.check('H a bot sees a normal confirmation', await done(p));
      await p.waitForTimeout(2500);
      H.check('H but nothing is stored', (await cardsBy(d.email)).length === 0);
      const visible = await p.evaluate(() => { const i = document.querySelector('input[name="hp-field"]'); return i ? i.getBoundingClientRect().left : null; });
      await ctx.close();
      const again = await open('res-nofile');
      const left = await again.p.evaluate(() => document.querySelector('input[name="hp-field"]').getBoundingClientRect().left);
      H.check('H the trap field is off-screen for people', left < -1000, `left=${left}`);
      await again.ctx.close();
    }

    // ── S. link tags ──
    for (const [n, query, want] of [[8, '?fbclid=IwAR0abc', 'Meta ad (auto-detected)'], [9, '?src=meta&utm_campaign=oct-trainers', 'meta / oct-trainers'], [10, '', null], [11, '?src=%3Cscript%3E', 'script']]) {
      const d = good(n); const { ctx, p } = await open('res-nofile', { query });
      await applyFull(p, d, false);
      await done(p);
      const c = await until(async () => (await cardsBy(d.email))[0]);
      const resp = c ? ((await H.readDoc('hrms_application_answers', c.id))?.responses || []) : [];
      const tag = resp.find((r) => r.questionId === '_source')?.answer || null;
      H.check(`S link ${query || '(no tag)'} is recorded as ${want === null ? 'nothing' : `"${want}"`}`, tag === want, String(tag));
      await ctx.close();
    }

    // ── X. script text, Arabic, Telugu, emoji, long text ──
    const longText = 'Long answer. '.repeat(400); // ~5,200 characters
    const weird = {
      name: '<img src=x onerror="window.__xss=1">', city: '"><script>window.__xss=2</script>',
      about: `مرحبا بكم — తెలుగు పరీక్ష 😀 ${longText}`, email: 'x.y+z@example.com', mobile: '+91 98765 55555',
    };
    {
      const { ctx, p } = await open('res-nofile');
      await applyFull(p, weird, false);
      H.check('X an application full of script text, Arabic, Telugu and emoji is accepted', await done(p));
      const c = await until(async () => (await cardsBy(weird.email))[0]);
      const resp = c ? ((await H.readDoc('hrms_application_answers', c.id))?.responses || []) : [];
      const ans = (id) => resp.find((r) => r.questionId === id)?.answer;
      H.check('X every character is stored exactly (script, Arabic, Telugu, emoji)', ans('fullName') === weird.name && ans('city') === weird.city && ans('about') === weird.about, `about=${String(ans('about')).length} chars`);
      H.check('X a 5,000+ character answer is stored whole', String(ans('about')).length === weird.about.length, `${String(ans('about')).length}`);
      await ctx.close();
      const hr = await H.openApp({ as: 'admin' });
      const pg = hr.page; const errors = []; pg.on('pageerror', (e) => errors.push(e.message));
      await H.go(pg, '/hrms/recruitment', 7000);
      const name = pg.locator(`[data-testid="candidate-${c.id}"] .hrms-ats-card-name`);
      await name.scrollIntoViewIfNeeded(); await name.click(); await pg.waitForTimeout(2500);
      const modal = pg.locator('[data-testid="application-modal"]');
      const text = await modal.innerText();
      H.check('X HR sees the script text as plain text', text.includes('<img src=x') && text.includes('<script>'), text.slice(0, 80));
      H.check('X no script ran while HR looked at it', (await pg.evaluate(() => window.__xss)) === undefined && !errors.length, errors.join('|'));
      H.check('X Arabic and Telugu show in the popup', /مرحبا/.test(text) && /తెలుగు/.test(text));
      await hr.browser.close();
    }

    // ── B. Back keeps answers ──
    {
      const { ctx, p } = await open('res-nofile');
      await fillPage1(p, { ...good(12), city: 'Hyderabad' }); await next(p); await p.waitForSelector('text=Tell us about yourself');
      await p.locator('button.gf-btn-text').click(); await p.waitForTimeout(300);
      H.check('B Back keeps what was typed', (await Q(p, 'Full name').locator('input').inputValue()) === good(12).name && (await Q(p, 'City').locator('input').inputValue()) === 'Hyderabad');
      await ctx.close();
    }

    // ── L. closed / draft / wrong link ──
    for (const [id, want] of [['res-closed', /no longer accepting|incorrect/i], ['res-draft', /no longer accepting|incorrect/i], ['does-not-exist', /no longer accepting|incorrect/i]]) {
      const ctx = await browser.newContext({ serviceWorkers: 'block' }); const p = await ctx.newPage();
      await p.goto(`${H.APP_URL}/apply/${id}`, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(3500);
      const body = await p.innerText('body');
      H.check(`L ${id}: a polite message and no form`, want.test(body) && (await p.locator('.gf-q').count()) === 0, body.slice(0, 80).replace(/\s+/g, ' '));
      await ctx.close();
    }

    // ── M. phones and in-app browsers, full application each ──
    const UA = {
      fbIos: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/400.0.0.0;FBBV/1;FBDV/iPhone14,5;FBMD/iPhone;FBSN/iOS;FBSV/16.0;FBSS/3;FBCR/;FBID/phone;FBLC/en_US;FBOP/5]',
      igIos: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/20A362 Instagram 250.0.0.17.113 (iPhone14,5; iOS 16_0; en_US; en-US; scale=3.00; 1170x2532; 394552025)',
      fbAndroid: 'Mozilla/5.0 (Linux; Android 12; Pixel 6 Build/SD1A.210817.036; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/110.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/400.0.0.0;]',
    };
    const strip = ({ defaultBrowserType, ...o }) => o;
    const setups = [
      ['iPhone 13', strip(devices['iPhone 13'])], ['Pixel 7', strip(devices['Pixel 7'])],
      ['small phone 320x568', { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, userAgent: strip(devices['Pixel 7']).userAgent }],
      ['Facebook app (iPhone)', { ...strip(devices['iPhone 13']), userAgent: UA.fbIos }],
      ['Instagram app (iPhone)', { ...strip(devices['iPhone 13']), userAgent: UA.igIos }],
      ['Facebook app (Android)', { ...strip(devices['Pixel 7']), userAgent: UA.fbAndroid }],
    ];
    for (const [i, [name, o]] of setups.entries()) {
      const d = good(20 + i); const { ctx, p, errors } = await open('res-main', { ctxOpts: o, query: '?fbclid=ad' });
      const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      await applyFull(p, d, true);
      const ok = await done(p, 40000);
      const c = await until(async () => (await cardsBy(d.email))[0]);
      const files = c ? (await H.readDoc('hrms_application_files', c.id))?.files : null;
      H.check(`M ${name}: fits the screen, applies, saves card + files`, over <= 1 && ok && !!c && !!files?.cv && !!files?.photo && !errors.length, `overflow=${over} done=${ok} files=${files && Object.keys(files)} errors=${errors[0] || '-'}`);
      await ctx.close();
    }

    // ── P. 8 applicants at the same moment ──
    {
      const ds = Array.from({ length: 8 }, (_, i) => good(40 + i));
      const run = async (d) => { const { ctx, p } = await open('res-nofile'); await applyFull(p, d, false); const ok = await done(p, 60000); await ctx.close(); return ok; };
      const oks = await Promise.all(ds.map(run));
      H.check('P 8 browsers applying together all see the confirmation', oks.every(Boolean), oks.join(','));
      await new Promise((r) => setTimeout(r, 3000));
      const counts = await Promise.all(ds.map(async (d) => (await cardsBy(d.email)).length));
      H.check('P and all 8 applications are saved, none lost, none doubled', counts.every((c) => c === 1), counts.join(','));
    }
  } catch (e) {
    H.check('suite ran without throwing', false, e.stack || e.message);
  } finally {
    await browser.close();
    process.exit(H.summary('apply-resilience') ? 0 : 1);
  }
})();
