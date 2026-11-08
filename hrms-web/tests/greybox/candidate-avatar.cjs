/**
 * Round candidate avatars (photo or initials) + the WhatsApp-style full photo. [black-box][grey-box][regression]
 * The client remembers candidates by face, so Past Candidates, the hiring board and the application popup show a round
 * picture beside the name; clicking it opens the photo big in the middle of the screen.
 * Seeds what the careers form writes (card + files doc + the picture in Storage), plus a PDF-only applicant, a walk-in,
 * an old-Google-Form import (private Drive photo link) and 40 more past candidates to prove photos load lazily.
 * Set AVATAR_SHOTS=<dir> to save screenshots there. Emulator only (needs the Storage emulator).
 */
const zlib = require('zlib');
const { initializeApp } = require('firebase/app');
const { getStorage, connectStorageEmulator, ref, uploadBytes, deleteObject } = require('firebase/storage');
const { doc, setDoc, deleteDoc } = require('firebase/firestore');
const H = require('./harness.cjs');

// A real w x h PNG (a face-like picture) so "bigger", "fits" and "really loaded" mean something.
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const n = Buffer.alloc(4); n.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([n, td, c]); };
const png = (w, h) => {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const head = ((x - w / 2) / (w * 0.25)) ** 2 + ((y - h * 0.38) / (h * 0.2)) ** 2 < 1;
      const body = ((x - w / 2) / (w * 0.42)) ** 2 + ((y - h * 0.95) / (h * 0.32)) ** 2 < 1;
      const [r, g, b] = head ? [224, 172, 105] : body ? [40, 90, 160] : [200 - Math.round(y / h * 90), 220 - Math.round(y / h * 60), 240];
      raw.set([r, g, b], y * (w * 3 + 1) + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
};
const PHOTO = png(300, 400);
const SMALL = png(24, 24);
const DRIVE = 'https://drive.google.com/open?id=TEST';

const MAIN = {
  photo: { id: 'avt-photo', name: 'Farah Photoson', initials: 'FP' },
  pdf: { id: 'avt-pdf', name: 'Peter Pdfman', initials: 'PP' },
  walk: { id: 'avt-walk', name: 'Wanda Walkin', initials: 'WW' },
  drive: { id: 'avt-drive', name: 'Dev Driveman', initials: 'DD' },
  board: { id: 'avt-board', name: 'Bela Boardman', initials: 'BB' },
};
const EXTRAS = Array.from({ length: 40 }, (_, i) => ({ id: `avt-x${String(i).padStart(2, '0')}`, name: `Extra Cand${String.fromCharCode(97 + (i / 26 | 0))}${String.fromCharCode(97 + (i % 26))}` }));
const IDS = [...Object.values(MAIN).map((m) => m.id), ...EXTRAS.map((e) => e.id)];

(async () => {
  H.reseed();
  const fs = await H.db();
  const app = initializeApp({ projectId: 'ambrits-attendance', apiKey: 'emu', appId: '1:1:web:1', storageBucket: 'ambrits-attendance.firebasestorage.app' }, 'greybox-avatar');
  const st = getStorage(app); connectStorageEmulator(st, '127.0.0.1', 9199);
  const uploaded = [];
  const put = async (id, fileName, type, bytes, key) => {
    const path = `careers_uploads/${id}/${fileName}`;
    await uploadBytes(ref(st, path), bytes, { contentType: type }); uploaded.push(path);
    await setDoc(doc(fs, 'hrms_application_files', id), { applicationId: id, jobId: 'none', submittedAt: new Date(), files: { [key]: { question: 'file', name: fileName, path, type, size: bytes.length } } });
  };
  const card = (id, name, extra) => setDoc(doc(fs, 'hrms_candidates', id), {
    name, email: `${id}@example.com`, phone: '9876500000', position: 'Avatar Test', jobId: 'none', screeningSet: 'admin_counselor',
    documents: [], status: 'No Response', source: 'Careers Site', submittedAt: new Date(), ...extra,
  });
  await put(MAIN.photo.id, 'photo-me.png', 'image/png', PHOTO, 'photo');
  // Past Candidates lists the newest first (rejection date, else application date; rating no longer lifts anyone). Farah is the
  // freshest rejection, so she is the first card and on screen when the list opens: the lazy-load and keyboard checks need that.
  await card(MAIN.photo.id, MAIN.photo.name, { documents: ['photo'], status: 'Rejected', rating: 5, rejectedAt: new Date(Date.now() + 6e4) });
  await put(MAIN.pdf.id, 'resume-cv.pdf', 'application/pdf', Buffer.from('%PDF-1.4 dummy'), 'resume');
  await card(MAIN.pdf.id, MAIN.pdf.name, { documents: ['resume'], status: 'Rejected', rating: 4 });
  await card(MAIN.walk.id, MAIN.walk.name, { source: 'Walk-in', walkInDate: H.todayKey(), rating: 3 });
  await card(MAIN.drive.id, MAIN.drive.name, { source: 'Old Google Form', status: 'Previous Applicant', driveFiles: { photo: [DRIVE] }, rating: 2 });
  await put(MAIN.board.id, 'photo-board.png', 'image/png', PHOTO, 'photo');
  await card(MAIN.board.id, MAIN.board.name, { documents: ['photo'], status: 'Applied' });
  // One at a time: parallel uploads to the Storage emulator hang.
  for (const [i, e] of EXTRAS.entries()) {
    await put(e.id, 'photo-x.png', 'image/png', SMALL, 'photo');
    await card(e.id, e.name, { documents: ['photo'], submittedAt: new Date(Date.now() - (i + 1) * 864e5) });
  }

  const adm = await H.openApp({ as: 'admin' }); const p = adm.page;
  await p.setViewportSize({ width: 1280, height: 800 });
  await p.context().route(/^https:\/\/drive\.google\.com\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'drive stub' })); // never reach Google
  const shot = async (name) => { if (process.env.AVATAR_SHOTS) await p.screenshot({ path: `${process.env.AVATAR_SHOTS}/${name}.png` }); };

  // What reaches Storage / Firestore for each seeded candidate (metadata = getDownloadURL, media = the picture itself).
  const meta = new Map(); const reads = new Map();
  p.on('request', (r) => {
    const u = r.url();
    const m = u.match(/\/v0\/b\/[^/]+\/o\/careers_uploads%2F(avt-[a-z0-9-]+)%2F/);
    if (m && r.method() === 'GET' && !/alt=media/.test(u)) meta.set(m[1], (meta.get(m[1]) || 0) + 1);
    for (const f of (r.postData() || '').matchAll(/hrms_application_files\/(avt-[a-z0-9-]+)/g)) reads.set(f[1], (reads.get(f[1]) || 0) + 1);
  });
  const loadedExtras = () => EXTRAS.filter((e) => meta.has(e.id)).length;
  const twice = () => [...meta].filter(([, n]) => n > 1).map(([id]) => id).concat([...reads].filter(([, n]) => n > 1).map(([id]) => id));

  const modal = p.locator('[data-testid="application-modal"]');
  const dialog = p.locator('[role="dialog"].hrms-lightbox');
  const pastCard = (id) => p.locator(`[data-testid="talent-pool-${id}"]`);
  const av = (id) => pastCard(id).locator('.hrms-avatar');
  const loaded = (sel) => p.waitForFunction((s) => { const i = document.querySelector(s); return !!i && i.complete && i.naturalWidth > 0; }, sel, { timeout: 15000 }).then(() => true, () => false);
  const noPopup = async () => (await modal.count()) === 0;
  const focusedIsAvatar = (id) => p.evaluate((i) => { const a = document.querySelector(`[data-testid="talent-pool-${i}"] .hrms-avatar`); return !!a && document.activeElement === a; }, id);

  try {
    await H.go(p, '/hrms/recruitment', 7000);

    // ── hiring board card (5) ──
    const boardAv = p.locator(`[data-testid="candidate-${MAIN.board.id}"] .hrms-avatar`);
    await boardAv.scrollIntoViewIfNeeded();
    const boardLoaded = await loaded(`[data-testid="candidate-${MAIN.board.id}"] .hrms-avatar img`);
    H.check('board: the Applied card shows a round photo avatar that really loaded',
      boardLoaded && (await boardAv.evaluate((e) => e.tagName + '|' + getComputedStyle(e).borderRadius)) === 'BUTTON|50%');
    await shot('board-card');
    await boardAv.click(); await p.waitForTimeout(500);
    H.check('board: clicking it opens the big photo, not the application popup', (await dialog.count()) === 1 && await noPopup());
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    H.check('board: Esc closes the photo', (await dialog.count()) === 0 && await noPopup());
    const boardInitials = p.locator('[data-testid="candidate-APP-DEMO-01"] .hrms-avatar');
    H.check('board: an applicant with no picture gets a plain silhouette with NO letters (not a button)',
      (await boardInitials.evaluate((e) => e.tagName + '|' + e.getAttribute('aria-hidden') + '|' + e.textContent.trim().length + '|' + e.querySelectorAll('svg').length)) === 'SPAN|true|0|1');

    // ── Past Candidates (1)(4) ──
    await p.locator('button:has-text("Past Candidates")').click(); await p.waitForTimeout(3000);
    const photoAv = av(MAIN.photo.id);
    await photoAv.scrollIntoViewIfNeeded(); // the list opens wherever the page was scrolled; photos load only for people on screen
    const isLoaded = await loaded(`[data-testid="talent-pool-${MAIN.photo.id}"] .hrms-avatar img`);
    const aBox = await photoAv.boundingBox(); const nBox = await pastCard(MAIN.photo.id).locator('.hrms-ats-card-name').boundingBox();
    H.check('past: the photo candidate has a round <img> avatar next to the name, loaded',
      isLoaded && (await photoAv.evaluate((e) => e.tagName + '|' + getComputedStyle(e).borderRadius)) === 'BUTTON|50%'
      && Math.abs(aBox.width - aBox.height) < 1 && aBox.width >= 44 && aBox.x + aBox.width <= nBox.x + 1 && Math.abs((aBox.y + aBox.height / 2) - (nBox.y + nBox.height / 2)) < 30,
      `${aBox.width}x${aBox.height}`);
    const kinds = [];
    for (const m of [MAIN.pdf, MAIN.walk, MAIN.drive]) {
      const a = av(m.id);
      kinds.push(`${await a.evaluate((e) => e.tagName)}:${await a.evaluate((e) => e.textContent.trim().length)}:${await a.locator('svg').count()}:${await a.locator('img').count()}`);
    }
    H.check('past: PDF-only, walk-in and old-form candidates get a silhouette with no letters', kinds.join(' ') === 'SPAN:0:1:0 SPAN:0:1:0 BUTTON:0:1:0', kinds.join(' '));
    H.check('past: the silhouettes are decoration (aria-hidden) except the Drive link',
      (await av(MAIN.pdf.id).getAttribute('aria-hidden')) === 'true' && (await av(MAIN.walk.id).getAttribute('aria-hidden')) === 'true' && (await av(MAIN.drive.id).getAttribute('aria-hidden')) === null);
    const colour = async (id) => av(id).evaluate((e) => getComputedStyle(e).backgroundColor);
    const col1 = [await colour(MAIN.pdf.id), await colour(MAIN.walk.id), await colour(MAIN.drive.id)];
    await shot('past-desktop');

    const firstMeta = loadedExtras();
    H.check('lazy: on first render only the people on screen load a photo (not all 40 below the fold)', firstMeta <= 10 && meta.has(MAIN.photo.id), `extras loaded: ${firstMeta}/40`);
    H.check('lazy: people with no picture (PDF-only, walk-in, old form) cause no Storage request at all', [MAIN.pdf, MAIN.walk, MAIN.drive].every((m) => !meta.has(m.id)));
    await p.mouse.move(640, 500);
    const lastExtra = av(EXTRAS[EXTRAS.length - 1].id);
    for (let i = 0; i < 80 && !(await lastExtra.evaluate((e) => { const r = e.getBoundingClientRect(); return r.top < innerHeight; }).catch(() => false)); i++) { await p.mouse.wheel(0, 500); await p.waitForTimeout(120); }
    // The app fetches 6 at a time and the Storage rules look the user up in Firestore for every read, so the emulator drains only ~2 photos a second:
    // wait for the real state (all 40 asked for) and stop the moment it is reached, not after a fixed 9 s.
    for (let i = 0; i < 200 && loadedExtras() < 40; i++) await p.waitForTimeout(300);
    H.check('lazy: scrolling down loads the rest, one photo per candidate', loadedExtras() === 40 && firstMeta < loadedExtras(),
      `extras loaded: ${loadedExtras()}/40, missing: ${EXTRAS.filter((e) => !meta.has(e.id)).map((e) => e.id).join(',')}`);
    // away and back: nothing is fetched again
    await p.locator('button:has-text("Pipeline")').first().click(); await p.waitForTimeout(800);
    await p.locator('button:has-text("Past Candidates")').click(); await p.waitForTimeout(2500);
    H.check('lazy: no candidate is fetched twice (Storage + hrms_application_files), even after leaving and returning', twice().length === 0, twice().join(',') || `${meta.size} photos, ${reads.size} file reads seen`);
    if (reads.size === 0) console.log('INFO  Firestore reads are not visible in request bodies here; Storage metadata requests are the evidence.');
    await p.evaluate(() => (document.scrollingElement || document.documentElement).scrollTo(0, 0));
    await p.locator('.hrms-main, main').first().evaluate((e) => e.scrollTo(0, 0)).catch(() => {});
    await photoAv.scrollIntoViewIfNeeded(); await p.waitForTimeout(400);

    // ── big photo (2) ──
    const close = { esc: () => p.keyboard.press('Escape'), x: () => dialog.locator('.hrms-lightbox-x').click(), backdrop: () => p.mouse.click(5, 5) };
    for (const how of ['esc', 'x', 'backdrop']) {
      await photoAv.click(); await p.waitForTimeout(500);
      if (how === 'esc') {
        const img = dialog.locator('img'); const ib = await img.boundingBox(); const vp = p.viewportSize();
        const dx = Math.abs(ib.x + ib.width / 2 - vp.width / 2) / vp.width; const dy = Math.abs(ib.y + ib.height / 2 - vp.height / 2) / vp.height;
        H.check('photo: opens a centred dialog (role, aria-modal, name), image fits the screen and is bigger than the avatar, caption has the name',
          (await dialog.count()) === 1 && (await dialog.getAttribute('aria-modal')) === 'true' && /Farah Photoson/.test(await dialog.getAttribute('aria-label'))
          && dx < 0.05 && dy < 0.05 && ib.x >= 0 && ib.y >= 0 && ib.x + ib.width <= vp.width && ib.y + ib.height <= vp.height && ib.width > aBox.width * 3
          && /Farah Photoson/.test(await dialog.locator('figcaption').innerText()) && await loaded('.hrms-lightbox img'),
          `image ${Math.round(ib.width)}x${Math.round(ib.height)} off-centre ${(dx * 100).toFixed(1)}%/${(dy * 100).toFixed(1)}%`);
        H.check('photo: the application popup did NOT open', await noPopup());
        await shot('lightbox-desktop');
        H.check('photo: focus moves to the close button', await p.evaluate(() => document.activeElement?.classList.contains('hrms-lightbox-x')));
      }
      await close[how](); await p.waitForTimeout(400);
      H.check(`photo: ${{ esc: 'Esc', x: 'the X', backdrop: 'a tap outside the photo' }[how]} closes it, no popup`, (await dialog.count()) === 0 && await noPopup());
      if (how === 'esc') H.check('photo: focus goes back to the avatar after closing', await focusedIsAvatar(MAIN.photo.id));
    }
    await photoAv.click(); await p.waitForTimeout(400);
    await dialog.locator('img').click(); await p.waitForTimeout(300);
    H.check('photo: tapping the photo itself keeps it open', (await dialog.count()) === 1);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);

    // ── inside the application popup ──
    await pastCard(MAIN.photo.id).locator('.hrms-ats-card-name').click(); await p.waitForTimeout(2500);
    const mAv = modal.locator('.hrms-avatar');
    H.check('popup: the header shows the same avatar (photo, loaded) beside the name',
      (await mAv.evaluate((e) => e.tagName)) === 'BUTTON' && await loaded('[data-testid="application-modal"] img.hrms-cand-photo') && /Farah Photoson/.test(await modal.innerText()));
    await mAv.click(); await p.waitForTimeout(500);
    const top = await p.evaluate(() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!e?.closest('.hrms-lightbox'); });
    H.check('popup: the big photo opens ON TOP of the popup', (await dialog.count()) === 1 && top);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    H.check('popup: Esc closes only the photo, the popup stays', (await dialog.count()) === 0 && (await modal.count()) === 1);
    await mAv.click(); await p.waitForTimeout(400); await p.mouse.click(5, 5); await p.waitForTimeout(400);
    H.check('popup: a tap outside closes only the photo, the popup stays', (await dialog.count()) === 0 && (await modal.count()) === 1);
    await modal.locator('button:has-text("Close")').click(); await p.waitForTimeout(500);

    // ── Drive + walk-in (3) ──
    const drive = av(MAIN.drive.id);
    const [pop] = await Promise.all([p.waitForEvent('popup', { timeout: 10000 }).catch(() => null), drive.click()]);
    await p.waitForTimeout(800);
    H.check('drive: the old-form avatar opens the Drive photo in a new tab', !!pop && pop.url().startsWith(DRIVE), pop ? pop.url() : 'no popup');
    H.check('drive: the new tab has no control over the app (noopener) and the avatar has a hint',
      !!pop && (await pop.evaluate(() => window.opener === null)) && /Google Drive/.test(await drive.getAttribute('title')) && /Google Drive/.test(await drive.getAttribute('aria-label')));
    H.check('drive: the card still lists exactly its Drive links as links (Photo), the avatar adds none', (await pastCard(MAIN.drive.id).locator('a[href^="https://drive.google.com/"]').allInnerTexts()).map((s) => s.trim()).join(',') === 'Photo');
    if (pop) await pop.close();
    H.check('drive: the application popup did not open', await noPopup());
    const pagesBefore = p.context().pages().length;
    await av(MAIN.walk.id).click(); await p.waitForTimeout(500);
    H.check('walk-in: the initials avatar is not a button or link and does nothing', (await av(MAIN.walk.id).evaluate((e) => e.tagName)) === 'SPAN'
      && (await dialog.count()) === 0 && await noPopup() && p.context().pages().length === pagesBefore);
    H.check('every silhouette is the same neutral grey (no per-name colours), also after a reload',
      await (async () => { await H.go(p, '/hrms/recruitment', 6000); await p.locator('button:has-text("Past Candidates")').click(); await p.waitForTimeout(1500);
        const now = [await colour(MAIN.pdf.id), await colour(MAIN.walk.id), await colour(MAIN.drive.id)];
        return JSON.stringify(now) === JSON.stringify(col1) && new Set(now).size === 1 && now[0] === 'rgb(203, 213, 225)'; })());

    // ── keyboard (7) ──
    // After the reload the avatar starts as a silhouette (not focusable) and becomes the button once its photo has loaded: wait for that, or Tab runs past it.
    await photoAv.scrollIntoViewIfNeeded(); await loaded(`[data-testid="talent-pool-${MAIN.photo.id}"] .hrms-avatar img`);
    await p.focus('select[aria-label="Position"]');
    let reached = false;
    for (let i = 0; i < 40 && !reached; i++) { await p.keyboard.press('Tab'); reached = await focusedIsAvatar(MAIN.photo.id); }
    H.check('keyboard: Tab reaches the avatar button, which says what it does',
      reached && /^View photo of Farah Photoson$/.test(await photoAv.getAttribute('aria-label')));
    await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    H.check('keyboard: Enter opens the photo', (await dialog.count()) === 1);
    await p.keyboard.press('Tab'); await p.waitForTimeout(100);
    H.check('keyboard: Tab stays inside the photo dialog', await p.evaluate(() => !!document.activeElement?.closest('.hrms-lightbox')));
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    H.check('keyboard: Esc closes it and focus is back on the avatar', (await dialog.count()) === 0 && await focusedIsAvatar(MAIN.photo.id));

    // ── phone width (6) ──
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(800);
    await photoAv.scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
    const pb = await photoAv.boundingBox();
    const over = await p.evaluate(() => {
      const list = document.querySelector('[data-testid="past-candidates"] .hrms-ats-scroll');
      const cards = [...document.querySelectorAll('[data-testid^="talent-pool-avt-"]')].slice(0, 6);
      return { list: list.scrollWidth - list.clientWidth, page: document.documentElement.scrollWidth - innerWidth, card: Math.max(...cards.map((c) => c.getBoundingClientRect().right)) - innerWidth };
    });
    H.check('phone: avatar is at least 44x44', pb.width >= 44 && pb.height >= 44, `${pb.width}x${pb.height}`);
    H.check('phone: the list has no sideways overflow', over.list <= 1 && over.card <= 1, JSON.stringify(over));
    await shot('past-phone');
    await photoAv.click(); await p.waitForTimeout(500);
    const ib = await dialog.locator('img').boundingBox(); const xb = await dialog.locator('.hrms-lightbox-x').boundingBox();
    H.check('phone: the big photo fits the screen and the X is reachable (>=44px, on screen)',
      ib.x >= 0 && ib.x + ib.width <= 390 && ib.y >= 0 && ib.y + ib.height <= 844 && xb.width >= 44 && xb.height >= 44 && xb.x >= 0 && xb.x + xb.width <= 390 && xb.y >= 0,
      `image ${Math.round(ib.width)}x${Math.round(ib.height)}, X ${xb.width}x${xb.height}`);
    await shot('lightbox-phone');
    await dialog.locator('.hrms-lightbox-x').tap().catch(() => dialog.locator('.hrms-lightbox-x').click());
    await p.waitForTimeout(400);
    H.check('phone: the X closes it', (await dialog.count()) === 0 && await noPopup());
  } catch (err) { H.check('suite ran without throwing', false, err.message.split('\n')[0]); }
  finally {
    for (const id of IDS) { await deleteDoc(doc(fs, 'hrms_candidates', id)).catch(() => {}); await deleteDoc(doc(fs, 'hrms_application_files', id)).catch(() => {}); }
    for (const path of uploaded) await deleteObject(ref(st, path)).catch(() => {});
    await adm.browser.close();
    process.exit(H.summary('candidate-avatar') ? 0 : 1);
  }
})().catch((e) => { console.error(e); process.exit(1); });
