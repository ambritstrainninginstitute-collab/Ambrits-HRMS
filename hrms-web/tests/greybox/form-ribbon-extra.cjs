/**
 * Ribbon form, extra cases. [black-box][grey-box][regression]
 * A) custom theme (dark + pale colour) on laptop and 390px phone: colours applied, text readable, no sideways scroll, form submits.
 * B) default theme stays Ribbon green; empty logo / banner-only does not break the banner.
 * C) form created from the Admin/Counselor template through the editor: own copy of questions, public page, full apply.
 * D) editor aggressive: 500-char titles, 51 questions, quotes/<script>/emoji/Arabic/Telugu, empty + duplicate titles, rapid add/delete/reorder,
 *    long option chips on a phone; markup escaped, saved data reloads identically.
 * Emulator only.
 */
const { chromium, devices } = require('playwright');
const { doc, setDoc } = require('firebase/firestore');
const H = require('./harness.cjs');

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF');
const TEXT = [[/full name/i, 'Ayesha Siddiqui'], [/whatsapp|mobile/i, '9876512345'], [/email/i, 'ayesha.extra@example.com']];
const { defaultBrowserType, ...PHONE } = devices['iPhone 13']; // 390 px wide

async function fillPage(page) {
  for (const field of await page.locator('.gf-q').all()) {
    const label = (await field.innerText()).split('\n')[0];
    if (await field.locator('input[type="file"]').count()) {
      const photo = /photo/i.test(label);
      await field.locator('input[type="file"]').setInputFiles({ name: photo ? 'me.png' : 'doc.pdf', mimeType: photo ? 'image/png' : 'application/pdf', buffer: photo ? PNG : PDF });
    } else if (await field.locator('input[type="radio"]').count()) {
      await field.locator('input[type="radio"]').nth(0).check();
    } else if (await field.locator('input[type="checkbox"]').count() > 1) {
      const boxes = field.locator('input[type="checkbox"]'); await boxes.nth(0).check(); await boxes.nth(1).check();
    } else if (await field.locator('input[type="checkbox"]').count() === 1) {
      await field.locator('input[type="checkbox"]').check();
    } else if (await field.locator('textarea').count()) {
      await field.locator('textarea').fill('Short answer for the test.');
    } else if (await field.locator('input[type="text"]').count()) {
      await field.locator('input[type="text"]').first().fill((TEXT.find(([re]) => re.test(label)) || [null, 'Helping students succeed'])[1]);
    }
  }
}
// Fill every page and submit; true when the thank-you shows.
async function applyAll(page) {
  for (let i = 0; i < 20; i++) {
    await fillPage(page);
    const sub = page.locator('.apply-nav button[type="submit"]');
    if (await sub.count()) {
      await sub.click();
      await page.waitForSelector('[data-testid="apply-done"], p.apply-error', { timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(800);
      return (await page.locator('[data-testid="apply-done"]').count()) === 1;
    }
    await page.locator('.apply-nav .gf-btn').click(); await page.waitForTimeout(500);
  }
  return false;
}

// ── colour helpers ──
const rgbOf = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgbStr = (hex) => `rgb(${rgbOf(hex).join(', ')})`;
const nums = (s) => (String(s).match(/[\d.]+/g) || []).slice(0, 3).map(Number);
const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// The banner is white text over its gradient plus a 22% dark overlay: worst contrast over the first stop, the middle stop and the right edge.
const bandWorst = (img) => {
  const st = (img.match(/rgb\([^)]*\)|color\(srgb [^)]*\)/g) || []).map((t) => (t[0] === 'r' ? nums(t) : nums(t.replace('color(srgb', '')).map((v) => v * 255)));
  const lerp = (x, y, k) => x.map((v, i) => v + (y[i] - v) * k);
  return Math.min(...[st[0], st[1], lerp(st[1], st[2], 0.63)].map((c) => ratio([255, 255, 255], c.map((v, i) => v * 0.78 + [3, 30, 14][i] * 0.22))));
};

const probe = (page) => page.evaluate(() => {
  const cs = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e) : null; };
  const btn = cs('.gf-btn'), pill = cs('.gf-steps li.on'), band = cs('.gf-band'), pg = cs('.gf-page');
  const logo = document.querySelector('.gf-logo');
  return {
    btnBg: btn?.backgroundColor, btnFg: btn?.color, pillBg: pill?.backgroundColor, pillFg: pill?.color,
    bandImg: band?.backgroundImage || '', pageBg: pg?.backgroundColor, themed: document.querySelector('.gf-page')?.hasAttribute('data-themed'),
    over: document.documentElement.scrollWidth - window.innerWidth,
    cardOver: (document.querySelector('.gf-main')?.scrollWidth || 0) - (document.querySelector('.gf-main')?.clientWidth || 0),
    logoOk: logo ? logo.complete && logo.naturalWidth > 0 : null, chipmark: !!document.querySelector('.gf-chipmark'),
    h1h: document.querySelector('.gf-band h1')?.getBoundingClientRect().height || 0, band: !!document.querySelector('.gf-band'),
    injected: document.querySelectorAll('.gf-page script, .gf-page img[src="x"]').length, pwn: window.__pwn,
  };
});

const SMALL = () => [
  { id: 'about', title: 'About you', questions: [
    { id: 'fullName', label: 'Full Name', type: 'short', required: true },
    { id: 'email', label: 'Email Address', type: 'short', required: true },
    { id: 'mobile', label: 'Mobile Number', type: 'short', required: true }] },
  { id: 'prefs', title: 'Preferences', questions: [
    { id: 'shift', label: 'Preferred shift', type: 'choice', required: true, options: ['Morning', 'Evening'] },
    { id: 'skills', label: 'Skills', type: 'multi', required: true, options: ['Speaking', 'Writing', 'Maths'] }] },
];

const mkJob = (fs, id, over) => {
  const now = new Date();
  return setDoc(doc(fs, 'hrms_job_postings', id), {
    title: `Ribbon ${id}`, formTitle: '', description: '', department: 'Ops', location: '', employmentType: 'Full-Time', openings: 1, priority: 'Active',
    responsibilities: [], requirements: [], benefits: [], screeningSet: '', sections: SMALL(), intro: [], declaration: '', theme: {},
    postedDate: '2026-10-05', status: 'published', publishedAt: now, createdAt: now, updatedAt: now, ...over,
  });
};

const candidatesOf = async (jobId) => (await H.readAll('hrms_candidates')).filter((c) => c.jobId === jobId);

(async () => {
  H.reseed();
  const fs = await H.db();
  const browser = await chromium.launch();
  const errs = [];
  const open = async (viewport) => {
    const ctx = await browser.newContext(viewport === 'phone' ? { ...PHONE, serviceWorkers: 'block' } : { viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
    const page = await ctx.newPage(); page.on('pageerror', (e) => errs.push(e.message));
    return page;
  };
  const visit = async (page, id) => { await page.goto(`${H.APP_URL}/apply/${id}`, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('.gf-q', { timeout: 30000 }); await page.waitForTimeout(500); };

  try {
    // ═══ A) custom theme ═══
    const DARK = '#7B1FA2', DARK_BG = '#FFF3E0', PALE = '#FFD54F';
    await mkJob(fs, 'theme-dark', { theme: { color: DARK, background: DARK_BG, logoUrl: '/logo.png' } });
    await mkJob(fs, 'theme-pale', { theme: { color: PALE, background: DARK_BG } });
    for (const [vp, n] of [['laptop', 1], ['phone', 2]]) {
      const p = await open(vp); await visit(p, 'theme-dark');
      const r = await probe(p);
      H.check(`${vp}: custom colour on the Next button`, r.btnBg === rgbStr(DARK), r.btnBg);
      H.check(`${vp}: custom colour on the current step pill`, r.pillBg === rgbStr(DARK), r.pillBg);
      H.check(`${vp}: custom colour in the banner`, r.bandImg.includes(rgbStr(DARK)), r.bandImg.slice(0, 80));
      H.check(`${vp}: custom page background`, r.pageBg === rgbStr(DARK_BG), r.pageBg);
      H.check(`${vp}: button and pill text readable (4.5:1)`, ratio(nums(r.btnFg), nums(r.btnBg)) >= 4.5 && ratio(nums(r.pillFg), nums(r.pillBg)) >= 4.5,
        `btn ${ratio(nums(r.btnFg), nums(r.btnBg)).toFixed(1)} pill ${ratio(nums(r.pillFg), nums(r.pillBg)).toFixed(1)}`);
      H.check(`${vp}: banner headline readable (3:1)`, bandWorst(r.bandImg) >= 3);
      H.check(`${vp}: no sideways scroll`, r.over <= 1 && r.cardOver <= 1, `page ${r.over}px card ${r.cardOver}px`);
      H.check(`${vp}: custom logo loads`, r.logoOk === true);
      H.check(`${vp}: themed form submits`, await applyAll(p));
      H.check(`${vp}: application saved`, (await candidatesOf('theme-dark')).length === n, `n=${(await candidatesOf('theme-dark')).length}`);
      await p.context().close();
    }
    {
      const p = await open('laptop'); await visit(p, 'theme-pale');
      const r = await probe(p);
      H.check('pale colour: button text readable (4.5:1)', ratio(nums(r.btnFg), nums(r.btnBg)) >= 4.5, `${ratio(nums(r.btnFg), nums(r.btnBg)).toFixed(1)} fg=${r.btnFg} bg=${r.btnBg}`);
      H.check('pale colour: current step text readable (4.5:1)', ratio(nums(r.pillFg), nums(r.pillBg)) >= 4.5, `${ratio(nums(r.pillFg), nums(r.pillBg)).toFixed(1)}`);
      H.check('pale colour: banner headline readable (3:1)', bandWorst(r.bandImg) >= 3, bandWorst(r.bandImg).toFixed(1));
      await p.context().close();
    }

    // ═══ B) default theme and logo removal ═══
    await mkJob(fs, 'theme-default', { theme: {} });
    await mkJob(fs, 'theme-nologo', { theme: { logoUrl: '' } });
    await mkJob(fs, 'theme-bannerOnly', { theme: { logoUrl: '', bannerUrl: '/logo.png' } });
    {
      const p = await open('laptop'); await visit(p, 'theme-default');
      const r = await probe(p);
      H.check('default theme stays Ribbon green', !r.themed && r.btnBg === rgbStr('#0D4D28') && r.pillBg === rgbStr('#0D4D28'), `${r.themed} ${r.btnBg}`);
      await visit(p, 'theme-nologo'); const n = await probe(p);
      H.check('empty logo: banner renders with the fallback mark', n.band && n.chipmark && n.logoOk === true && n.h1h > 20, JSON.stringify({ b: n.band, c: n.chipmark, l: n.logoOk, h: n.h1h }));
      await visit(p, 'theme-bannerOnly'); const b = await probe(p);
      H.check('banner image and no logo: banner renders, no second logo', b.band && !b.chipmark && b.h1h > 20 && b.over <= 1, JSON.stringify({ c: b.chipmark, h: b.h1h, o: b.over }));
      await p.context().close();
    }

    // ═══ C) form from the ADMIN template, through the editor ═══
    const tpl = await H.readDoc('hrms_screening_sets', 'admin_counselor');
    const HR = await H.openApp({ as: 'admin' }); const hp = HR.page; hp.on('pageerror', (e) => errs.push('HR ' + e.message));
    const ATITLE = `Admin Ribbon ${Date.now()}`;
    await H.go(hp, '/hrms/recruitment', 7000);
    await hp.click('button:has-text("New Form")'); await hp.waitForTimeout(1200);
    let modal = hp.locator('.hrms-modal-overlay');
    await modal.locator('label:has-text("Role / form title") input').fill(ATITLE);
    await modal.locator('label:has-text("Start from") select').selectOption('admin_counselor');
    await hp.waitForTimeout(1500);
    await hp.click('button:has-text("Create as draft")'); await hp.waitForTimeout(4000);
    let aj = (await H.readAll('hrms_job_postings')).find((j) => j.title === ATITLE) || {};
    const tplQ = tpl.sections.flatMap((s) => s.questions);
    H.check('admin form owns a copy of the template questions', JSON.stringify(aj.sections) === JSON.stringify(tpl.sections) && aj.screeningSet === 'admin_counselor', `${(aj.sections || []).flatMap((s) => s.questions).length}/${tplQ.length}`);
    await setDoc(doc(fs, 'hrms_job_postings', aj.id), { status: 'published' }, { merge: true });
    await setDoc(doc(fs, 'hrms_screening_sets', 'admin_counselor'), { sections: tpl.sections.map((s, i) => (i ? s : { ...s, title: 'TEMPLATE CHANGED' })) }, { merge: true });
    {
      const p = await open('laptop'); await visit(p, aj.id);
      const r = await probe(p);
      H.check('admin form: Ribbon page renders with its own copy (later template edit does not leak in)',
        r.band && !(await p.locator('.gf-steps').innerText()).includes('TEMPLATE CHANGED') && (await p.locator('.gf-steps li').count()) === tpl.sections.length, `steps=${await p.locator('.gf-steps li').count()}`);
      H.check('admin form: laptop fits, default Ribbon green', r.over <= 1 && r.btnBg === rgbStr('#0D4D28'), `${r.over} ${r.btnBg}`);
      H.check('admin form: full apply works', await applyAll(p), await p.locator('p.apply-error').innerText().catch(() => ''));
      const saved = (await candidatesOf(aj.id))[0] || {};
      const resp = (await H.readDoc('hrms_application_answers', saved.id))?.responses || [];
      H.check('admin application saved with answers', saved.name === 'Ayesha Siddiqui' && saved.screeningSet === 'admin_counselor' && resp.length >= 10, `${saved.name} ${resp.length}`);
      await p.context().close();
    }
    await hp.close(); await HR.browser.close();

    // ═══ D) editor aggressive ═══
    const HR2 = await H.openApp({ as: 'admin' }); const ep = HR2.page; ep.on('pageerror', (e) => errs.push('Editor ' + e.message));
    const ETITLE = `Edge <i>Form</i> & "q" ${Date.now()}`;
    const words = (n) => { let s = ''; for (let i = 0; s.length < n; i++) s += `word${i} `; return s.slice(0, n - 1) + 'x'; };
    const SPEC = {
      long: words(500), unbroken: 'U'.repeat(500),
      quotes: `He said "hi" & 'bye' <b>bold</b> \`tick\` \\ back`, script: '<script>window.__pwn=1</script>', img: '<img src=x onerror="window.__pwn=1">',
      emoji: '🎉 Résumé ✓ 😀', arabic: 'ما هو اسمك الكامل؟', telugu: 'మీ పేరు ఏమిటి?',
    };
    const LONGOPT = 'Option text that keeps going and going so the pill has to wrap on a very small phone screen without pushing the page wider';
    const LABELS = [SPEC.long, SPEC.unbroken, SPEC.quotes, SPEC.script, SPEC.img, SPEC.emoji, SPEC.arabic, SPEC.telugu, '', 'Same title', 'Same title', 'Same title', 'Long choice', 'Dup multi'];
    while (LABELS.length < 46) LABELS.push(`Filler ${LABELS.length}`);
    const EMPTY = LABELS.indexOf(''), CHOICE = 12, MULTI = 13;

    await H.go(ep, '/hrms/recruitment', 7000);
    await ep.click('button:has-text("New Form")'); await ep.waitForTimeout(1200);
    modal = ep.locator('.hrms-modal-overlay');
    await modal.locator('label:has-text("Role / form title") input').fill(ETITLE);
    const cards = modal.locator('.gform-q-card');
    const base = await cards.count(); // 3 locked questions
    const addQ = modal.locator('.gform-add-q-btn').first();
    for (let i = 0; i < 46; i++) await addQ.click();
    // rapid add / delete / reorder with no waits
    for (let i = 0; i < 5; i++) await addQ.click();
    for (let i = 0; i < 5; i++) await cards.last().locator('button[title="Delete question"]').click();
    for (let i = 0; i < 4; i++) await cards.last().locator('button[title="Move up"]').click();
    for (let i = 0; i < 4; i++) await cards.nth(base).locator('button[title="Move down"]').click();
    await modal.locator('.gform-add-section-btn').click();
    const addQ2 = modal.locator('.gform-add-q-btn').last();
    await addQ2.click(); await addQ2.click();
    await modal.locator('button[title="Move section up"]').nth(1).click();
    await modal.locator('button[title="Move section down"]').nth(0).click();
    await modal.locator('.gform-section-title-input').nth(1).fill('Tést <b>sec</b> 🎉');
    H.check('editor survives rapid add/delete/reorder with the right count', (await cards.count()) === base + 46 + 2, `cards=${await cards.count()}`);

    await cards.nth(base + CHOICE).locator('select.gform-type-select').selectOption('choice');
    await cards.nth(base + MULTI).locator('select.gform-type-select').selectOption('multi');
    const setOpts = async (card, opts) => {
      for (let i = 1; i < opts.length; i++) await card.locator('.gform-add-option-btn').click();
      for (let i = 0; i < opts.length; i++) await card.locator('.gform-option-input').nth(i).fill(opts[i]);
    };
    await setOpts(cards.nth(base + CHOICE), [LONGOPT, 'U'.repeat(120), 'Short']);
    await setOpts(cards.nth(base + MULTI), ['Yes', 'Yes', 'Maybe', 'M'.repeat(200)]);
    for (let i = 0; i < LABELS.length; i++) if (i !== EMPTY) await cards.nth(base + i).locator('.gform-q-label-input').fill(LABELS[i]);
    // the 2 questions in section 2
    await cards.nth(base + 46).locator('.gform-q-label-input').fill('Section two A');
    await cards.nth(base + 47).locator('.gform-q-label-input').fill('Section two B');

    await ep.click('button:has-text("Create as draft")'); await ep.waitForTimeout(2500);
    const byTitle = async () => (await H.readAll('hrms_job_postings')).filter((j) => j.title === ETITLE);
    H.check('an empty question title blocks the save', (await byTitle()).length === 0 && (await modal.count()) > 0);
    await cards.nth(base + EMPTY).locator('.gform-q-label-input').fill('Was empty');
    LABELS[EMPTY] = 'Was empty';
    const expLabels = await modal.locator('.gform-q-label-input').evaluateAll((els) => els.map((e) => e.value));
    await ep.click('button:has-text("Create as draft")'); await ep.waitForTimeout(4000);
    const saved = await byTitle(); const job = saved[0] || {};
    const flat = (job.sections || []).flatMap((s) => s.questions);
    H.check('edge form saved once', saved.length === 1, `n=${saved.length}`);
    H.check('51 questions saved with every title exactly as typed', flat.length === base + 48 && JSON.stringify(flat.map((q) => q.label)) === JSON.stringify(expLabels), `n=${flat.length}`);
    H.check('500-char titles kept whole', flat.some((q) => q.label === SPEC.long) && flat.some((q) => q.label === SPEC.unbroken));
    H.check('options saved as typed (duplicates and 200-char kept)', JSON.stringify(flat.find((q) => q.label === 'Dup multi')?.options) === JSON.stringify(['Yes', 'Yes', 'Maybe', 'M'.repeat(200)]));
    const before = JSON.stringify(job.sections);

    // reload: the editor shows the same data, and saving untouched changes nothing
    await H.go(ep, '/hrms/recruitment', 6000);
    await ep.locator('.hrms-job-item', { hasText: 'Edge' }).locator('button:has-text("Edit")').first().click(); await ep.waitForTimeout(1800);
    const m2 = ep.locator('.hrms-modal-overlay');
    const after = await m2.locator('.gform-q-label-input').evaluateAll((els) => els.map((e) => e.value));
    H.check('reloaded editor shows identical titles', JSON.stringify(after) === JSON.stringify(expLabels), `${after.length}`);
    H.check('title is escaped in the editor', (await m2.locator('label:has-text("Role / form title") input').inputValue()) === ETITLE);
    H.check('no script ran in the editor', (await ep.evaluate(() => window.__pwn)) === undefined && (await m2.locator('script, img[src="x"]').count()) === 0);
    await ep.setViewportSize({ width: 390, height: 844 }); await ep.waitForTimeout(600);
    const eo = await ep.evaluate(() => { const m = document.querySelector('.hrms-job-form-modal'); return { page: document.documentElement.scrollWidth - innerWidth, modal: m ? m.scrollWidth - m.clientWidth : -1 }; });
    H.check('editor on a 390px phone: modal does not overflow', eo.modal <= 1, `modal ${eo.modal}px page ${eo.page}px`);
    await ep.setViewportSize({ width: 1280, height: 720 });
    await ep.click('button:has-text("Save changes")'); await ep.waitForTimeout(3500);
    H.check('saving without changes leaves the form identical', JSON.stringify(((await byTitle())[0] || {}).sections) === before);
    await HR2.browser.close();

    // public page of the edge form on a phone
    await setDoc(doc(fs, 'hrms_job_postings', job.id), { status: 'published' }, { merge: true });
    const mp = await open('phone'); await visit(mp, job.id);
    const r = await probe(mp);
    H.check('phone: heading shows the title as plain text', (await mp.locator('h1').innerText()).trim() === ETITLE);
    H.check('phone: nothing injected and no script ran', r.injected === 0 && r.pwn === undefined, `injected=${r.injected}`);
    H.check('phone: 49 questions on page 1, no sideways scroll', (await mp.locator('.gf-q').count()) === base + 46 && r.over <= 1 && r.cardOver <= 1, `q=${await mp.locator('.gf-q').count()} page ${r.over}px card ${r.cardOver}px`);
    const labOf = (t) => mp.locator('.gf-q', { hasText: t }).first();
    H.check('phone: markup shown as text', (await labOf('<script>').innerText()).includes('<script>window.__pwn=1</script>') && (await mp.locator('.gf-q img[src="x"]').count()) === 0);
    H.check('phone: Arabic, Telugu and emoji render', (await mp.locator('.gf-main').innerText()).includes(SPEC.arabic) && (await mp.locator('.gf-main').innerText()).includes(SPEC.telugu) && (await mp.locator('.gf-main').innerText()).includes(SPEC.emoji));
    const chips = mp.locator('.gf-q--multi .apply-opt');
    H.check('phone: duplicate option text shows every option', (await chips.count()) === 4, `chips=${await chips.count()}`);
    const wide = await mp.evaluate(() => [...document.querySelectorAll('.gf-main *')].filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1 && getComputedStyle(e).opacity !== '0').map((e) => e.className || e.tagName).slice(0, 5));
    H.check('phone: no element sticks out of the screen', wide.length === 0, wide.join(','));
    H.check('phone: edge form submits', await applyAll(mp), await mp.locator('p.apply-error').innerText().catch(() => ''));
    const app = (await candidatesOf(job.id))[0] || {};
    const resp = (await H.readDoc('hrms_application_answers', app.id))?.responses || [];
    H.check('answers saved with the exact question text', resp.length === base + 48 && resp.some((x) => x.question === SPEC.script) && resp.some((x) => x.question === SPEC.long), `n=${resp.length}`);
    await mp.context().close();

    H.check('no uncaught page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  } catch (err) {
    H.check('suite ran without throwing', false, err.message);
  } finally {
    await browser.close();
    process.exit(H.summary('form-ribbon-extra') ? 0 : 1);
  }
})();
