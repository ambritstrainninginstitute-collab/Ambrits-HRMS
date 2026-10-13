'use strict';
// Pure, testable mail helpers for the HR mailbox (Hostinger SMTP). No network and no Firebase here on purpose —
// index.js owns the transport and the secret. Mirrors applicationAlert.js: everything is a plain function so it
// runs under `node --test` with nodemailer's JSON transport (no real send). See test/hrMail.test.js.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_SUBJECT = 200;
const MAX_BODY = 5000;
// The callable request limit is 10 MB. base64 is ~1.33x the bytes, plus the JSON envelope, so cap the raw PDF well under.
const MAX_ATTACH_BYTES = 7 * 1024 * 1024;

const clip = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const fail = (code, message) => { const e = new Error(message); e.code = code; return e; };

function assertEmail(to) {
  const t = String(to == null ? '' : to).trim();
  if (!EMAIL_RE.test(t)) throw fail('invalid-argument', 'invalid-recipient');
  return t;
}

// base64 string length -> decoded byte count (ignoring '=' padding is close enough for a size guard).
const base64Bytes = (b64) => Math.floor((String(b64 || '').length * 3) / 4);

// Letter: the browser already owns the per-kind subject/intro copy, so it passes subject + body. PDF is attached.
function buildLetterMail({ from, replyTo, to, subject, body, pdfBase64, fileName }) {
  const t = assertEmail(to);
  if (!pdfBase64) throw fail('invalid-argument', 'missing-attachment');
  if (base64Bytes(pdfBase64) > MAX_ATTACH_BYTES) throw fail('invalid-argument', 'attachment-too-large');
  return {
    from,
    replyTo,
    to: t,
    subject: clip(subject, MAX_SUBJECT) || 'A letter from Ambrits Training Hub',
    text: String(body || '').slice(0, MAX_BODY) || 'Please find your letter attached.',
    attachments: [{
      filename: clip(fileName, 120) || 'Letter.pdf',
      content: Buffer.from(String(pdfBase64), 'base64'),
      contentType: 'application/pdf',
    }],
  };
}

// Asset: fixed server-side template, no attachment. `asset` carries name/category/serial/tag/date; custodian name optional.
function assetTemplate(asset = {}) {
  const name = clip(asset.name, 120) || 'an asset';
  const rows = [
    ['Asset', clip(asset.name, 120)],
    ['Category', clip(asset.category, 60)],
    ['Serial no.', clip(asset.serialNumber, 80)],
    ['Asset tag', clip(asset.assetTag || asset.assetId, 80)],
    ['Assigned on', clip(asset.assignedDate, 40)],
  ].filter(([, v]) => v);
  return {
    subject: `Asset assigned to you: ${name}`,
    text: `Hello ${clip(asset.custodianName, 80) || 'there'},\n\n`
      + `The following asset has been assigned to you:\n\n`
      + rows.map(([k, v]) => `${k}: ${v}`).join('\n')
      + `\n\nPlease keep it safe and report any issue to HR.\n\n— Ambrits Training Hub`,
  };
}

function buildAssetMail({ from, replyTo, to, asset }) {
  const t = assertEmail(to);
  const { subject, text } = assetTemplate(asset);
  return { from, replyTo, to: t, subject, text };
}

// One entry point. Throws invalid-argument for an unknown kind.
function buildMail({ from, replyTo, kind, payload = {} }) {
  if (kind === 'letter') return buildLetterMail({ from, replyTo, ...payload });
  if (kind === 'asset_assigned') return buildAssetMail({ from, replyTo, to: payload.to, asset: payload.asset });
  throw fail('invalid-argument', 'unknown-kind');
}

// Login/auth failures are permanent — never retry them (a retry can lock the mailbox). Everything else gets one retry.
const isAuthError = (err) => Boolean(err && (err.code === 'EAUTH' || err.responseCode === 535));

async function sendWithRetry(transport, message) {
  try {
    return await transport.sendMail(message);
  } catch (err) {
    if (isAuthError(err)) throw err;
    return await transport.sendMail(message); // ponytail: one retry, no backoff — HR waits on this call
  }
}

module.exports = {
  EMAIL_RE, MAX_ATTACH_BYTES,
  assertEmail, base64Bytes, assetTemplate,
  buildLetterMail, buildAssetMail, buildMail,
  isAuthError, sendWithRetry,
};
