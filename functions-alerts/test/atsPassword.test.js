'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { hashPassword, verifyPassword, validateNewPassword, MIN_LENGTH } = require('../atsPassword');

const PW = 'correct-horse-9';

test('hash then verify is true; wrong is false', () => {
  const rec = hashPassword(PW);
  assert.ok(rec.salt && rec.hash);
  assert.equal(verifyPassword(PW, rec), true);
  assert.equal(verifyPassword(PW + 'x', rec), false);
});

test('empty / undefined / junk never verify and never throw', () => {
  const rec = hashPassword(PW);
  for (const bad of ['', undefined, null, 42, {}]) assert.equal(verifyPassword(bad, rec), false);
  for (const badRec of [undefined, null, {}, { salt: 'x' }, { salt: '', hash: '' }, { salt: 'zz', hash: 'zz' }, { salt: rec.salt, hash: 'ab' }, 'str']) {
    assert.equal(verifyPassword(PW, badRec), false);
  }
});

test('same password gives different salt and hash', () => {
  const a = hashPassword(PW), b = hashPassword(PW);
  assert.notEqual(a.salt, b.salt);
  assert.notEqual(a.hash, b.hash);
});

test('min length enforced', () => {
  assert.equal(MIN_LENGTH, 8);
  assert.throws(() => validateNewPassword('short7!'), Error);
  assert.throws(() => validateNewPassword(''), Error);
  assert.throws(() => validateNewPassword(undefined), Error);
  assert.doesNotThrow(() => validateNewPassword('12345678'));
});

test('error messages never contain the password', () => {
  for (const pw of ['short7!', 'abc', '   ']) {
    try { validateNewPassword(pw); assert.fail('should throw'); } catch (e) { assert.ok(!e.message.includes(pw.trim() || '\u0000')); assert.ok(!e.message.includes(pw) || pw.trim() === ''); }
  }
});
