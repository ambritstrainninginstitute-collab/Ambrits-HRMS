/**
 * Application popup on phones. [grey-box][layout]
 * HR opens a received application on a 390 px and a 320 px wide screen: nothing may run off the right edge
 * (header name / role / email, every question and answer), the page must not scroll sideways, and Close must
 * stay reachable. Emulator only.
 */
const H = require('./harness.cjs');
const { doc, setDoc, Timestamp } = require('firebase/firestore');

const ANSWERS = {
  fullName: 'Mohammed Abdul Rahman Siddiqui',
  email: 'mohammed.abdulrahman.siddiqui.trainer@examplemail.com',
  mobile: '9876543210',
  address: 'H.No 12-2-831/84/A, 3rd Floor, Sudha Nilayam Apartments, Opposite Metro Pillar 52, Mehdipatnam, Hyderabad, Telangana 500028',
  dob: '1994-03-18',
  degree: 'M.A. English Literature, Osmania University',
  certs: 'IELTS Academic Trainer, PTE Academic Certified Trainer, Cambridge CELTA, TOEFL iBT Certified Instructor',
  salary: '45000',
  notice: 'Can join within 15 days of the offer letter',
  nolinebreaks: 'Supercalifragilisticexpialidocious_Supercalifragilisticexpialidocious_Supercalifragilisticexpialidocious',
};

(async () => {
  H.reseed();
  const admin = await H.db(); const now = new Date();
  const q = (id, label, type = 'short') => ({ id, label, type, required: true });
  const sections = [
    { id: 's1', title: 'Personal Information', questions: [q('fullName', 'Your Full Name'), q('email', 'Email Address'), q('mobile', 'Mobile Number'), q('address', 'Current residential address (area, city, state and PIN code)', 'long'), q('dob', 'Date of birth')] },
    { id: 's2', title: 'Education & Certification', questions: [q('degree', 'Highest qualification'), q('certs', 'Which of these certifications do you hold? (IELTS / PTE / TOEFL / Duolingo trainer certification)', 'long'), q('nolinebreaks', 'An answer with no spaces at all')] },
    { id: 's3', title: 'Availability & Salary', questions: [q('salary', 'Expected monthly salary (in INR)'), q('notice', 'Notice period / earliest joining date')] },
  ];
  await setDoc(doc(admin, 'hrms_job_postings', 'mob-job'), { title: 'Trainer Pre-Screening Form — Ambrits Training Hub', status: 'published', screeningSet: '', sections, postedDate: '2026-10-12', createdAt: now, updatedAt: now, publishedAt: now });
  const id = 'mob-cand';
  await setDoc(doc(admin, 'hrms_candidates', id), { name: 'Mohammed Abdul Rahman Siddiqui', email: ANSWERS.email, phone: '9876543210', position: 'Trainer Pre-Screening Form — Ambrits Training Hub', jobId: 'mob-job', screeningSet: '', documents: ['cv', 'photo'], status: 'Applied', source: 'Careers Site', submittedAt: Timestamp.now() });
  const responses = sections.flatMap((sec) => sec.questions.map((qq) => ({ questionId: qq.id, section: sec.title, question: qq.label, answer: ANSWERS[qq.id] })));
  await setDoc(doc(admin, 'hrms_application_answers', id), { applicationId: id, jobId: 'mob-job', submittedAt: Timestamp.now(), responses });
  await setDoc(doc(admin, 'hrms_application_files', id), { applicationId: id, jobId: 'mob-job', submittedAt: Timestamp.now(), files: {
    cv: { question: 'Upload your CV', name: 'cv.pdf', path: 'careers_uploads/mob-cand/cv.pdf', type: 'application/pdf', size: 1000 },
    photo: { question: 'Your photo', name: 'photo.jpg', path: 'careers_uploads/mob-cand/photo.jpg', type: 'image/jpeg', size: 1000 } } });

  const a = await H.openApp({ as: 'admin' }); const p = a.page; const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const until = async (fn, ms = 20000) => { const t = Date.now(); for (;;) { try { if (await fn()) return true; } catch { /* retry */ } if (Date.now() - t > ms) return false; await p.waitForTimeout(400); } };

  const VIEWPORTS = [[320, 800], [375, 667], [390, 844], [430, 932], [360, 800], [412, 915], [844, 390], [800, 360], [768, 1024], [1024, 768], [1366, 768], [1920, 1080]];
  for (const [w, height] of VIEWPORTS) {
    const width = `${w}x${height}`;
    await p.setViewportSize({ width: w, height });
    await H.go(p, '/hrms/recruitment', 5000);
    const name = p.locator('[data-testid="candidate-mob-cand"] .hrms-ats-card-name').first();
    await name.waitFor({ timeout: 60000 });
    await name.click();
    await p.waitForSelector('[data-testid="application-modal"]', { timeout: 15000 });
    await until(async () => (await p.locator('[data-testid="application-modal"] .hrms-table').count()) > 0);
    await p.waitForTimeout(800);

    const m = p.locator('[data-testid="application-modal"]');
    const info = await p.evaluate(() => {
      const modal = document.querySelector('[data-testid="application-modal"]');
      const box = modal.getBoundingClientRect();
      const out = [];
      // every piece of text-bearing content must end inside the popup
      for (const el of modal.querySelectorAll('h3, h4, p, a, strong, td, label, select, button, span')) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.right > box.right + 1 || r.left < box.left - 1) out.push(`${el.tagName}.${(el.className || '').toString().slice(0, 24)} "${(el.innerText || '').slice(0, 30)}" right=${Math.round(r.right)}>${Math.round(box.right)}`);
      }
      // the popup is the top layer at its own edges (no drawer / bar over it) and sits inside the viewport
      const midY = box.top + Math.min(box.height, innerHeight - box.top) / 2;
      const onTop = [box.left + 4, box.right - 4].every((x) => modal.contains(document.elementFromPoint(x, midY)));
      const inView = box.left >= -1 && box.right <= innerWidth + 1 && box.top >= -1;
      const fonts = [...modal.querySelectorAll('.hrms-table td:last-child strong')].map((s) => parseFloat(getComputedStyle(s).fontSize));
      return { sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth, overflowers: out.slice(0, 5), tableMin: getComputedStyle(modal.querySelector('.hrms-table')).minWidth, onTop, inView, minFont: Math.min(...fonts) };
    });
    H.check(`${width}px: page does not scroll sideways`, !info.sideways);
    H.check(`${width}px: popup is on top and inside the screen`, info.onTop && info.inView, JSON.stringify(info));
    H.check(`${width}px: answer text is at least 13px (${info.minFont})`, info.minFont >= 13);
    H.check(`${width}px: nothing in the popup runs past its right edge`, info.overflowers.length === 0, info.overflowers.join(' | '));
    H.check(`${width}px: answers table is not forced wide (min-width ${info.tableMin})`, info.tableMin === '0px');

    // the full name, role line and email are readable in the header (they wrap, never get cut)
    const head = await m.locator('.hrms-card-head-row').innerText();
    H.check(`${width}px: header shows the whole name, role and email`, /Mohammed Abdul Rahman Siddiqui/.test(head) && /Trainer Pre-Screening Form/.test(head) && /mohammed\.abdulrahman\.siddiqui\.trainer@examplemail\.com/.test(head));

    // every answer is there in full
    const body = await m.innerText();
    H.check(`${width}px: every answer is present in full`, [ANSWERS.address, ANSWERS.certs, ANSWERS.notice, ANSWERS.nolinebreaks].every((t) => body.replace(/\s+/g, ' ').includes(t)));

    // Close stays reachable without scrolling to the very end
    if (w > 640) await m.locator('button:has-text("Close")').last().scrollIntoViewIfNeeded(); // pinned only on phones; reachable by scrolling elsewhere
    const closeBox = await m.locator('button:has-text("Close")').last().boundingBox();
    const vh = p.viewportSize().height;
    H.check(`${width}px: Close button is on screen while the answers are long`, !!closeBox && closeBox.y >= 0 && closeBox.y + closeBox.height <= vh + 1, JSON.stringify(closeBox));
    await p.screenshot({ path: `${process.env.TEMP || '.'}/application-mobile-${width}.png` });
    await m.locator('button:has-text("Close")').last().click();
    await until(async () => (await p.locator('[data-testid="application-modal"]').count()) === 0);
  }

  // desktop is unchanged: two columns, question beside answer
  await p.setViewportSize({ width: 1280, height: 800 });
  await H.go(p, '/hrms/recruitment', 5000);
  await p.locator('[data-testid="candidate-mob-cand"] .hrms-ats-card-name').first().click();
  await p.waitForSelector('[data-testid="application-modal"] .hrms-table', { timeout: 15000 });
  const sideBySide = await p.evaluate(() => { const tr = document.querySelector('[data-testid="application-modal"] .hrms-table tr'); const [a, b] = tr.querySelectorAll('td'); return b.getBoundingClientRect().left > a.getBoundingClientRect().left + 20; });
  H.check('desktop: question and answer still sit side by side', sideBySide);
  H.check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await a.browser.close();
  process.exit(H.summary('application-mobile') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
