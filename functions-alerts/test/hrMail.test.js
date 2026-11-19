'use strict';
// Unit tests for the pure mail module. No network: a fake transport records what would be sent.
// Run: node --test test/hrMail.test.js   (same runner as applicationAlert.test.js)
const test = require('node:test');
const assert = require('node:assert');
const { buildMail, buildLetterMail, assetTemplate, assertEmail, sendWithRetry, renderRawMessage, appendToImapSent, MAX_ATTACH_BYTES } = require('../hrMail');

const FROM = 'Ambrits Training Hub <hr@ambrits.com>';
const REPLY = 'hr@ambrits.com';
const pdf = () => Buffer.from('%PDF-1.4 fake').toString('base64');

test('letter: builds a message with the PDF attached', () => {
  const m = buildMail({ from: FROM, replyTo: REPLY, kind: 'letter', payload: { to: 'a@b.com', subject: 'Your Offer Letter', body: 'Hello', pdfBase64: pdf(), fileName: 'Offer.pdf' } });
  assert.equal(m.to, 'a@b.com');
  assert.equal(m.from, FROM);
  assert.equal(m.bcc, undefined);
  assert.equal(m.subject, 'Your Offer Letter');
  assert.equal(m.attachments.length, 1);
  assert.equal(m.attachments[0].contentType, 'application/pdf');
  assert.ok(Buffer.isBuffer(m.attachments[0].content));
});

test('letter: blank subject/body fall back to safe defaults', () => {
  const m = buildLetterMail({ from: FROM, replyTo: REPLY, to: 'a@b.com', subject: '', body: '', pdfBase64: pdf(), fileName: '' });
  assert.match(m.subject, /Ambrits/);
  assert.match(m.text, /attached/);
  assert.equal(m.attachments[0].filename, 'Letter.pdf');
});

test('letter: rejects a bad email, a missing attachment, and an oversize attachment', () => {
  assert.throws(() => buildLetterMail({ from: FROM, to: 'nope', pdfBase64: pdf() }), /invalid-recipient/);
  assert.throws(() => buildLetterMail({ from: FROM, to: 'a@b.com' }), /missing-attachment/);
  const big = 'A'.repeat(Math.ceil((MAX_ATTACH_BYTES + 1) * 4 / 3));
  assert.throws(() => buildLetterMail({ from: FROM, to: 'a@b.com', pdfBase64: big }), /attachment-too-large/);
});

test('asset: template lists only the fields present, no attachment', () => {
  const t = assetTemplate({ name: 'Dell Laptop', category: 'Hardware', serialNumber: 'SN-9', assetId: 'AST-1234', assignedDate: '2026-10-13', custodianName: 'Safa' });
  assert.match(t.subject, /Dell Laptop/);
  assert.match(t.text, /Safa/);
  assert.match(t.text, /Serial no\.: SN-9/);
  assert.match(t.text, /Asset tag: AST-1234/);
  assert.match(t.text, /Official Purpose:/);
  assert.match(t.text, /Safeguarding & Care:/);
  assert.match(t.html, /AMBRITS TRAINING HUB/);
  assert.match(t.html, /#0a4ca3/);
  assert.match(t.html, /Custodian Responsibilities/);
  const m = buildMail({ from: FROM, replyTo: REPLY, kind: 'asset_assigned', payload: { to: 'a@b.com', asset: { name: 'Book' } } });
  assert.equal(m.attachments, undefined);
  assert.equal(m.to, 'a@b.com');
  assert.equal(m.bcc, undefined);
  assert.ok(m.html && m.html.includes('Book'));
});

test('asset: missing optional fields are skipped, not printed empty', () => {
  const t = assetTemplate({ name: 'Marker set' });
  assert.doesNotMatch(t.text, /Serial no\./);
  assert.doesNotMatch(t.text, /Category:/);
  assert.doesNotMatch(t.html, /Serial no\./);
});

test('asset: escapes HTML in untrusted inputs', () => {
  const t = assetTemplate({ name: '<script>alert(1)</script>', custodianName: 'Jane & John' });
  assert.doesNotMatch(t.html, /<script>/);
  assert.match(t.html, /&lt;script&gt;/);
  assert.match(t.html, /Jane &amp; John/);
});

test('unknown kind is rejected', () => {
  assert.throws(() => buildMail({ from: FROM, kind: 'spam', payload: {} }), /unknown-kind/);
});

test('assertEmail trims and validates', () => {
  assert.equal(assertEmail('  a@b.com '), 'a@b.com');
  assert.throws(() => assertEmail('a@b'), /invalid-recipient/);
});

test('sendWithRetry: retries once on a transient error, then succeeds', async () => {
  let calls = 0;
  const transport = { sendMail: async () => { calls += 1; if (calls === 1) throw Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' }); return { messageId: 'ok-2' }; } };
  const info = await sendWithRetry(transport, { to: 'a@b.com' });
  assert.equal(calls, 2);
  assert.equal(info.messageId, 'ok-2');
});

test('sendWithRetry: never retries an auth failure (would lock the mailbox)', async () => {
  let calls = 0;
  const transport = { sendMail: async () => { calls += 1; throw Object.assign(new Error('bad login'), { code: 'EAUTH' }); } };
  await assert.rejects(() => sendWithRetry(transport, { to: 'a@b.com' }), /bad login/);
  assert.equal(calls, 1);
});

test('renderRawMessage: generates RFC822 MIME Buffer with required headers', async () => {
  const m = buildMail({ from: FROM, replyTo: REPLY, kind: 'asset_assigned', payload: { to: 'a@b.com', asset: { name: 'Book' } } });
  const buf = await renderRawMessage(m);
  assert.ok(Buffer.isBuffer(buf));
  const raw = buf.toString();
  assert.match(raw, /From: Ambrits Training Hub <hr@ambrits.com>/);
  assert.match(raw, /To: a@b.com/);
  assert.match(raw, /Subject:.*Official_Notice/);
});

test('appendToImapSent: gracefully returns false if missing buffer or credentials', async () => {
  const resEmpty = await appendToImapSent({ user: '', pass: '', rawBuffer: null });
  assert.equal(resEmpty, false);
});

test('asset: dynamic template interpolates placeholders properly', () => {
  const custom = {
    subject: 'Welcome to your new {{asset_name}} ({{asset_id}})',
    heading: 'CUSTOM ACADEMY ASSET DESK',
    subheading: 'Asset Handover Confirmation',
    intro: 'Hi {{custodian_name}}, please take good care of {{asset_name}} in category {{category}}.',
    terms: 'Custom terms: No unauthorized software.',
    footer: 'Custom footer: Contact help@example.com'
  };
  const m = buildMail({
    from: FROM,
    replyTo: REPLY,
    kind: 'asset_assigned',
    payload: {
      to: 'custodian@example.com',
      asset: { name: 'MacBook Pro', assetId: 'AST-9999', category: 'Hardware', custodianName: 'Habiba' },
      template: custom
    }
  });
  assert.equal(m.subject, 'Welcome to your new MacBook Pro (AST-9999)');
  assert.match(m.text, /CUSTOM ACADEMY ASSET DESK/);
  assert.match(m.text, /Hi Habiba, please take good care of MacBook Pro/);
  assert.match(m.text, /Custom terms: No unauthorized software/);
  assert.match(m.html, /CUSTOM ACADEMY ASSET DESK/);
  assert.match(m.html, /Hi Habiba/);
});

test('candidate: builds notification email without attachment', () => {
  const m = buildMail({
    from: FROM,
    replyTo: REPLY,
    kind: 'candidate_email',
    payload: {
      to: 'candidate@example.com',
      subject: 'Shortlisted for Faculty',
      body: 'Congratulations, you have been shortlisted.',
    }
  });
  assert.equal(m.to, 'candidate@example.com');
  assert.equal(m.from, FROM);
  assert.equal(m.subject, 'Shortlisted for Faculty');
  assert.match(m.text, /Congratulations/);
  assert.equal(m.attachments, undefined);
});


test('candidate: caller-supplied html is never forwarded (mail goes out from hr@ambrits.com, plain text only)', () => {
  const m = buildMail({
    from: FROM,
    replyTo: REPLY,
    kind: 'ats_email',
    payload: { to: 'candidate@example.com', subject: 'Hi', body: 'Plain body', html: '<a href="https://evil.example">Pay the fee</a>' },
  });
  assert.equal(m.html, undefined);
  assert.equal(m.text, 'Plain body');
});

test('payslip: plain notice to the employee, no attachment', () => {
  const m = buildMail({ from: FROM, replyTo: REPLY, kind: 'payslip', payload: { to: 'staff@example.com', subject: 'Payslip for October 2026', body: 'Net pay: Rs. 100' } });
  assert.equal(m.to, 'staff@example.com');
  assert.equal(m.subject, 'Payslip for October 2026');
  assert.match(m.text, /Net pay/);
  assert.equal(m.attachments, undefined);
});

test('a payslip with its PDF attached goes out with the attachment, still as a payslip', () => {
  const pdf = Buffer.from('%PDF-1.1 test').toString('base64');
  const m = buildMail({ from: FROM, replyTo: REPLY, kind: 'payslip', payload: { to: 'staff@example.com', subject: 'Payslip for October 2026', body: 'Net pay: Rs. 100', pdfBase64: pdf, fileName: 'Payslip.pdf' } });
  assert.equal(m.attachments.length, 1);
  assert.equal(m.attachments[0].contentType, 'application/pdf');
  assert.equal(m.subject, 'Payslip for October 2026');
});
