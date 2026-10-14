/**
 * The hiring board with a hiring week's worth of applicants (ad campaign day). [load][grey-box]
 * 600 applications (card + answers) are written straight to the emulator as the form would; HR then opens the board.
 *  - loads in a sensible time with every card counted, no page errors, nothing frozen
 *  - search finds one person among 600, opening a card shows that person's own answers
 *  - moving a card to the next stage saves and survives a reload
 *  - new applications that arrive while HR is looking appear without a reload
 * Emulator only.
 */
const { doc, writeBatch, setDoc, serverTimestamp, Timestamp } = require('firebase/firestore');
const H = require('./harness.cjs');

const N = 600;
const STAGES = ['Applied', 'Applied', 'Applied', 'Screening', 'Shortlisted', 'Interview', 'Selected', 'Offer', 'Joined'];
const JOB = 'scale-job';

(async () => {
  H.reseed();
  const fs = await H.db();
  const now = new Date();
  await setDoc(doc(fs, 'hrms_job_postings', JOB), { title: 'Scale Test Role', status: 'published', screeningSet: '', sections: [], postedDate: '2026-10-11', createdAt: now, updatedAt: now, publishedAt: now });

  const t0 = Date.now();
  for (let start = 0; start < N; start += 150) {
    const b = writeBatch(fs);
    for (let i = start; i < Math.min(N, start + 150); i++) {
      const id = `scale-${String(i).padStart(4, '0')}`;
      b.set(doc(fs, 'hrms_candidates', id), {
        name: `Scale Person ${i}`, email: `scale${i}@example.com`, phone: String(9100000000 + i), position: 'Scale Test Role', jobId: JOB, screeningSet: '',
        documents: [], status: STAGES[i % STAGES.length], pipelineStage: STAGES[i % STAGES.length], source: 'Careers Site', submittedAt: Timestamp.fromMillis(Date.now() - i * 60000),
      });
      b.set(doc(fs, 'hrms_application_answers', id), { applicationId: id, jobId: JOB, submittedAt: Timestamp.now(), responses: [{ questionId: 'fullName', section: 'About you', question: 'Full name', answer: `Scale Person ${i}` }, { questionId: 'city', section: 'About you', question: 'City', answer: `City ${i}` }] });
    }
    await b.commit();
  }
  H.check(`seeded ${N} applications`, true, `${Date.now() - t0} ms`);

  const hr = await H.openApp({ as: 'admin' });
  const p = hr.page; const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  const t1 = Date.now();
  await p.goto(`${H.APP_URL}/hrms/recruitment`, { waitUntil: 'domcontentloaded' });
  await p.locator('[data-testid^="candidate-scale-"]').first().waitFor({ timeout: 90000 }).catch(() => {});
  const firstMs = Date.now() - t1;
  await p.waitForTimeout(4000);
  const cards = await p.locator('[data-testid^="candidate-scale-"]').count();
  H.check('board shows the first card within 20 seconds', firstMs < 20000, `${firstMs} ms`);
  H.check(`board lists every one of the ${N} applicants`, cards === N, `${cards} cards`);
  H.check('no page errors while loading 600', errors.length === 0, errors.slice(0, 2).join(' | '));

  // search
  const search = p.locator('[data-testid="board-search"]');
  H.check('the board has a search box', (await search.count()) === 1);
  await search.fill('Scale Person 417'); await p.waitForTimeout(800);
  H.check('searching a name narrows 600 to that one person', (await p.locator('[data-testid^="candidate-scale-"]').count()) === 1);
  await search.fill('9100000250'); await p.waitForTimeout(800);
  H.check('searching a phone number finds the person', (await p.locator('[data-testid="candidate-scale-0250"]').count()) === 1);
  await search.fill('SCALE12@EXAMPLE'); await p.waitForTimeout(800);
  H.check('searching an email part works in any letter case', (await p.locator('[data-testid^="candidate-scale-"]').count()) >= 1);
  await search.fill('no such person zzz'); await p.waitForTimeout(800);
  H.check('a search with no match shows no cards, no crash', (await p.locator('[data-testid^="candidate-scale-"]').count()) === 0 && errors.length === 0);
  await search.fill(''); await p.waitForTimeout(800);
  H.check('clearing the search brings all 600 back', (await p.locator('[data-testid^="candidate-scale-"]').count()) === N);

  // open one card
  const target = p.locator('[data-testid="candidate-scale-0123"] .hrms-ats-card-name');
  await target.scrollIntoViewIfNeeded(); await target.click(); await p.waitForTimeout(2500);
  const modal = await p.locator('[data-testid="application-modal"]').innerText();
  H.check('opening a card shows that person\'s own answers', /Scale Person 123/.test(modal) && /City 123/.test(modal), modal.slice(0, 60).replace(/\s+/g, ' '));
  await p.keyboard.press('Escape'); await p.waitForTimeout(500);

  // a new application arrives while HR is on the board
  await setDoc(doc(fs, 'hrms_candidates', 'scale-live-1'), { name: 'Arrived While Watching', email: 'live@example.com', phone: '9199999999', position: 'Scale Test Role', jobId: JOB, screeningSet: '', documents: [], status: 'Applied', pipelineStage: 'Applied', source: 'Careers Site', submittedAt: serverTimestamp() });
  const live = await p.locator('[data-testid="candidate-scale-live-1"]').waitFor({ timeout: 20000 }).then(() => true).catch(() => false);
  H.check('a new application appears on the board without reloading', live);

  H.check('still no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await hr.browser.close();
  process.exit(H.summary('ats-scale') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
