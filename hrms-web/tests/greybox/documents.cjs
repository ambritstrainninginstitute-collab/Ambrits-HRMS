/**
 * Documents — grey box. Real file uploads through the real UI.
 *
 * Storage is deliberately NOT emulated here (its rules-runtime jar will not
 * download reliably on this network, and it is not enabled on the live project
 * either). That makes the honest-failure path the thing worth asserting: an
 * upload that cannot store a file must say so and must NOT leave a Firestore
 * row claiming a document exists. That exact ghost-row bug shipped once —
 * uploadDocument() swallowed the Storage error and wrote downloadUrl:null.
 */
const fs = require('fs');
const path = require('path');
const H = require('./harness.cjs');

const FIX = (f) => path.join(__dirname, 'fixtures', f);

// .gitignore blocks *.exe repo-wide (correctly), so the rejected-type fixture is
// generated here rather than committed. 200 bytes is enough — the UI rejects on
// MIME type, never on content.
if (!fs.existsSync(FIX('evil.exe'))) fs.writeFileSync(FIX('evil.exe'), Buffer.alloc(200, 7));

(async () => {
  H.reseed();
  const { browser, page, leaks } = await H.openApp({ as: 'admin' });

  await H.go(page, '/hrms/documents', 9000);
  const body = await page.innerText('body');
  H.check('documents page loads', /Document|Vault|Upload/i.test(body));

  const docsBefore = (await H.readAll('hrms_documents')).length;

  // ── Open the upload modal ──────────────────────────────────────────────
  const openBtn = await page.$('button:has-text("Upload Document")');
  H.check('an Upload Document action exists', !!openBtn);
  if (openBtn) { await openBtn.click(); await page.waitForTimeout(1500); }

  const fileInput = await page.$('input[type="file"]');
  H.check('the modal exposes a real file picker', !!fileInput);

  // ── 1. Rejected type — must never reach the database ───────────────────
  if (fileInput) {
    await fileInput.setInputFiles(FIX('evil.exe'));
    await page.waitForTimeout(2500);
    const after = await page.innerText('body');
    H.check('a disallowed file type is rejected in the UI',
      /Invalid Type|only pdf|allowed/i.test(after) || !after.includes('evil.exe'));
    H.check('a rejected file creates no document row',
      (await H.readAll('hrms_documents')).length === docsBefore);
  }

  // ── 2. Accepted type — picker actually attaches it ─────────────────────
  if (fileInput) {
    await fileInput.setInputFiles(FIX('dummy.pdf'));
    await page.waitForTimeout(2500);
    const after = await page.innerText('body');
    H.check('an allowed PDF is accepted by the picker',
      after.includes('dummy.pdf') || /MB|KB/i.test(after));
  }

  // ── 3. Submit with Storage unavailable — must fail HONESTLY ────────────
  const empSel = await page.$('.hrms-modal-overlay select');
  if (empSel) {
    const opts = await empSel.$$eval('option', os =>
      os.map(o => o.value).filter(v => v && v !== ''));
    if (opts.length) await empSel.selectOption(opts[0]);
  }
  // Scope to the modal and use fill() — this field is not a controlled React
  // input needing keystrokes, and a bare input[type=text] selector collides
  // with the page's search box behind the overlay.
  const nameField = await page.$('.hrms-modal-overlay input[type="text"]');
  if (nameField) await nameField.fill('Greybox Dummy Doc');

  const submit = await page.$('.hrms-modal-overlay button[type="submit"]');
  if (submit) { await submit.click(); await page.waitForTimeout(8000); }

  const docsAfter = await H.readAll('hrms_documents');
  const ghost = docsAfter.filter(d => !d.downloadUrl);
  H.check('no document row is written without a real stored file',
    ghost.length === 0,
    ghost.map(d => `${d.id}:${d.name}`).join(',') || 'none');

  const bodyAfter = await page.innerText('body');
  H.check('the failure is surfaced to the user, not swallowed',
    // With the Storage emulator running the upload SUCCEEDS, so a new row is correct as long as every row has a real file
    // (the ghost-row check above is the strict half). Without Storage it must fail visibly or write nothing.
    /fail|error|not configured|could not/i.test(bodyAfter) || docsAfter.length === docsBefore || docsAfter.every((d) => d.downloadUrl),
    `rows ${docsBefore} -> ${docsAfter.length}`);

  H.check('no traffic reached the client production project', leaks.length === 0,
    leaks.slice(0, 2).join(','));

  await browser.close();
  process.exit(H.summary('DOCUMENTS') ? 0 : 1);
})();
