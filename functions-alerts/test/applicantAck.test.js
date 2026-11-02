'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildApplicantAck, ackKey, ackDue } = require('../applicantAck');

const c = { name: 'Asha Rao', email: ' Asha@Example.com ', position: 'IELTS Trainer' };

test('fills the name and role, lowercases and trims the address', () => {
  const m = buildApplicantAck(c);
  assert.equal(m.to, 'asha@example.com');
  assert.match(m.body, /Dear Asha Rao,/);
  assert.match(m.subject, /IELTS Trainer/);
  assert.doesNotMatch(m.body + m.subject, /\{\{/);
});

test('no or bad email means no mail', () => {
  assert.equal(buildApplicantAck({ name: 'X', email: '' }), null);
  assert.equal(buildApplicantAck({ name: 'X', email: 'not-an-email' }), null);
  assert.equal(buildApplicantAck(null), null);
});

test('HR-edited template wins; unknown tokens vanish instead of showing', () => {
  const m = buildApplicantAck(c, { subject: 'Hi {{candidateName}}', body: 'Role {position} {{rejectionReason}} {{nope}}' });
  assert.equal(m.subject, 'Hi Asha Rao');
  assert.equal(m.body, 'Role IELTS Trainer  ');
});

test('a very long name or role cannot blow up the mail', () => {
  const m = buildApplicantAck({ ...c, name: 'N'.repeat(5000), position: 'P'.repeat(5000) });
  assert.ok(m.subject.length <= 200 && m.body.length <= 8000);
});

test('one thank-you per address per day, and case or spaces do not make a new address', () => {
  assert.equal(ackKey('Asha@Example.com'), ackKey('  asha@example.COM '));
  assert.notEqual(ackKey('asha@example.com'), ackKey('bilal@example.com'));
  const t0 = 1_000_000_000_000;
  assert.equal(ackDue(0, t0), true); // never thanked
  assert.equal(ackDue(t0, t0 + 60_000), false); // a minute later: no
  assert.equal(ackDue(t0, t0 + 23 * 3600_000), false);
  assert.equal(ackDue(t0, t0 + 24 * 3600_000), true);
});

test('a template HR typed with spaces in the braces still fills, never shows a raw token', () => {
  const m = buildApplicantAck(c, { subject: 'Hi {{ candidateName }}', body: 'Role {{ position }} {{ nope }}' });
  assert.equal(m.subject, 'Hi Asha Rao');
  assert.equal(m.body, 'Role IELTS Trainer ');
});
