'use strict';
// Pure hash/verify for the ATS stage password. No firebase imports so it unit-tests alone.
const crypto = require('crypto');

const MIN_LENGTH = 8;
const KEYLEN = 64;

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  return { salt: salt.toString('hex'), hash: crypto.scryptSync(String(pw), salt, KEYLEN).toString('hex') };
}

function verifyPassword(pw, rec) {
  try {
    if (typeof pw !== 'string' || !pw || !rec || typeof rec.salt !== 'string' || typeof rec.hash !== 'string') return false;
    const want = Buffer.from(rec.hash, 'hex');
    if (!rec.salt || want.length !== KEYLEN) return false;
    return crypto.timingSafeEqual(crypto.scryptSync(pw, Buffer.from(rec.salt, 'hex'), KEYLEN), want);
  } catch { return false; }
}

// Message never includes the password.
function validateNewPassword(pw) {
  if (typeof pw !== 'string' || pw.length < MIN_LENGTH) throw new Error(`Password must be at least ${MIN_LENGTH} characters.`);
}

module.exports = { hashPassword, verifyPassword, validateNewPassword, MIN_LENGTH };
