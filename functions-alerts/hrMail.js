'use strict';
// Pure, testable mail helpers for the HR mailbox (Hostinger SMTP). No network and no Firebase here on purpose —
// index.js owns the transport and the secret. Mirrors applicationAlert.js: everything is a plain function so it
// runs under `node --test` with nodemailer's JSON transport (no real send). See test/hrMail.test.js.

// One plain address. Commas and the like would let nodemailer read one "to" as a list, or a quoted name as a different domain.
const EMAIL_RE = /^[^\s@,;:<>"'()[\]\\]+@[^\s@,;:<>"'()[\]\\]+\.[^\s@,;:<>"'()[\]\\]+$/;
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

const escapeHtml = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

function interpolate(template, data) {
  if (!template) return '';
  return String(template).replace(/\{\{?(\w+)\}?\}/g, (match, key) => {
    return data[key] !== undefined ? String(data[key]) : match;
  });
}

// Asset: formal official corporate allocation notice, no attachment. Supports optional customTemplate overrides.
function assetTemplate(asset = {}, customTemplate = null) {
  const name = clip(asset.name, 120) || 'an asset';
  const custodian = clip(asset.custodianName, 80) || 'there';
  const rows = [
    ['Asset', clip(asset.name, 120)],
    ['Category', clip(asset.category, 60)],
    ['Serial no.', clip(asset.serialNumber, 80)],
    ['Asset tag', clip(asset.assetTag || asset.assetId, 80)],
    ['Assigned on', clip(asset.assignedDate, 40)],
    ['Notes', clip(asset.notes, 200)],
  ].filter(([, v]) => v);

  const data = {
    custodian_name: custodian,
    asset_name: name,
    asset_id: clip(asset.assetTag || asset.assetId, 80),
    category: clip(asset.category, 60),
    serial_number: clip(asset.serialNumber, 80),
    assigned_date: clip(asset.assignedDate, 40) || new Date().toISOString().slice(0, 10),
    notes: clip(asset.notes, 200),
  };

  const defaultSubject = `Official Notice: Asset Allocation & Custody Handover — ${name}`;
  const defaultHeading = 'AMBRITS TRAINING HUB';
  const defaultSubheading = 'Official Notice • Asset Allocation & Custody Handover';
  const defaultIntro = 'This is an official communication confirming that the following company asset has been formally provisioned and allocated to your custody for official business purposes:';
  const defaultTerms = `CUSTODIAN RESPONSIBILITIES & OFFICIAL USE POLICY:
1. Official Purpose: This equipment is the exclusive property of Ambrits Training Hub and is provided solely for legitimate, authorized official work.
2. Safeguarding & Care: You are required to handle this equipment with care, maintaining it in good condition and protecting it against loss, theft, damage, or unauthorized use.
3. Defect & Incident Reporting: Please inspect the asset promptly upon receipt. Any defect, malfunction, or security incident must be reported to IT / HR operations within 48 hours.
4. Surrender & Return: In the event of role transfer, asset replacement, or end of employment, this asset and all issued accessories must be promptly returned in proper working order.`;
  const defaultFooter = `For any questions or technical support, contact HR at hr@ambrits.com.

Sincerely,
Asset Management & HR Operations
Ambrits Training Hub`;

  const subject = customTemplate?.subject ? clip(interpolate(customTemplate.subject, data), 200) : defaultSubject;
  const heading = customTemplate?.heading ? clip(interpolate(customTemplate.heading, data), 120) : defaultHeading;
  const subheading = customTemplate?.subheading ? clip(interpolate(customTemplate.subheading, data), 140) : defaultSubheading;
  const intro = customTemplate?.intro ? interpolate(customTemplate.intro, data) : defaultIntro;
  const terms = customTemplate?.terms ? interpolate(customTemplate.terms, data) : defaultTerms;
  const footer = customTemplate?.footer ? interpolate(customTemplate.footer, data) : defaultFooter;

  const text = `${heading}\n${subheading}\n\n`
    + `Dear ${custodian},\n\n`
    + `${intro}\n\n`
    + rows.map(([k, v]) => `${k}: ${v}`).join('\n') + `\n\n`
    + `${terms}\n\n`
    + `${footer}`;

  const tableRowsHtml = rows
    .map(([k, v]) => `<tr>
      <td style="padding: 10px 14px; font-weight: 600; color: #4a5568; background-color: #f8fafc; border-bottom: 1px solid #edf2f7; width: 35%;">${escapeHtml(k)}</td>
      <td style="padding: 10px 14px; color: #1a202c; border-bottom: 1px solid #edf2f7;">${escapeHtml(v)}</td>
    </tr>`)
    .join('');

  const introHtml = escapeHtml(intro).replace(/\n/g, '<br>');
  const termsHtml = escapeHtml(terms).replace(/\n/g, '<br>');
  const footerHtml = escapeHtml(footer).replace(/\n/g, '<br>');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f6f8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #2d3748; line-height: 1.6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f6f8; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;" cellspacing="0" cellpadding="0">
          <tr>
            <td style="background-color: #0a4ca3; padding: 24px 32px; text-align: left;">
              <h1 style="margin: 0; font-size: 18px; font-weight: 700; color: #ffffff; letter-spacing: 0.3px;">${escapeHtml(heading)}</h1>
              <p style="margin: 4px 0 0 0; font-size: 13px; color: #dbeafe; letter-spacing: 0.2px;">${escapeHtml(subheading)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding: 32px;">
              <p style="margin: 0 0 16px 0; font-size: 15px; color: #1a202c;">
                Dear <strong>${escapeHtml(custodian)}</strong>,
              </p>
              <p style="margin: 0 0 20px 0; font-size: 14px; color: #4a5568; line-height: 1.6;">
                ${introHtml}
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden; margin-bottom: 24px; font-size: 13px;">
                <tbody>
                  ${tableRowsHtml}
                </tbody>
              </table>
              <div style="background-color: #f0f7ff; border-left: 4px solid #0a4ca3; border-radius: 4px; padding: 16px; margin-bottom: 24px;">
                <h2 style="margin: 0 0 10px 0; font-size: 13px; font-weight: 700; color: #0a4ca3; text-transform: uppercase; letter-spacing: 0.5px;">Custodian Responsibilities &amp; Care Policy</h2>
                <div style="font-size: 12.5px; color: #2d3748; line-height: 1.6;">
                  ${termsHtml}
                </div>
              </div>
              <div style="margin: 0 0 24px 0; font-size: 13px; color: #4a5568; line-height: 1.6;">
                ${footerHtml}
              </div>
            </td>
          </tr>
          <tr>
            <td style="background-color: #f8fafc; padding: 16px 32px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 11px; color: #a0aec0;">
              This is an automated official notification sent by Ambrits HRMS.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}

function buildAssetMail({ from, replyTo, to, asset, template }) {
  const t = assertEmail(to);
  const { subject, text, html } = assetTemplate(asset, template);
  return { from, replyTo, to: t, subject, text, html };
}

// Plain text only: no caller-supplied html. This mail is sent from the company mailbox, so an arbitrary-HTML endpoint would
// let a stolen admin session send phishing that looks official.
function buildCandidateMail({ from, replyTo, to, subject, body }) {
  const t = assertEmail(to);
  return {
    from,
    replyTo,
    to: t,
    subject: clip(subject, MAX_SUBJECT) || 'Update regarding your application at Ambrits Training Hub',
    text: String(body || '').slice(0, MAX_BODY) || 'Notification regarding your application at Ambrits Training Hub.',
  };
}

// One entry point. Throws invalid-argument for an unknown kind.
function buildMail({ from, replyTo, kind, payload = {} }) {
  if (kind === 'letter') return buildLetterMail({ ...payload, from, replyTo }); // the sender is ours, never the caller's
  if (kind === 'asset_assigned') return buildAssetMail({ from, replyTo, to: payload.to, asset: payload.asset, template: payload.template });
  // A payslip with its PDF attached keeps the payslip permission (payroll) and goes out like a letter; without a PDF it is the plain notice.
  if (kind === 'payslip' && payload.pdfBase64) return buildLetterMail({ ...payload, from, replyTo });
  if (kind === 'candidate_email' || kind === 'ats_email' || kind === 'payslip') return buildCandidateMail({ ...payload, from, replyTo });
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

// Generates the raw RFC822 MIME message buffer using nodemailer's stream transport (zero external tools).
async function renderRawMessage(message) {
  const nodemailer = require('nodemailer');
  const transport = nodemailer.createTransport({ streamTransport: true, buffer: true });
  const info = await transport.sendMail(message);
  return info.message;
}

// Saves an email directly into the Hostinger IMAP "Sent" folder with \Seen flag (never touches Inbox).
// Uses pure Node.js TLS with standard IMAP RFC 3501 APPEND.
const tls = require('tls');

function appendToImapSent({ user, pass, rawBuffer, host = 'imap.hostinger.com', port = 993, timeoutMs = 15000 }) {
  if (!rawBuffer || !rawBuffer.length || !user || !pass) return Promise.resolve(false);

  return new Promise((resolve) => {
    let finished = false;
    let socket = null;
    const finish = (ok, err) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      if (socket) { try { socket.destroy(); } catch (_) {} }
      if (err) console.warn('[IMAP Sent Append Warning]:', err && err.message);
      resolve(Boolean(ok));
    };

    const timer = setTimeout(() => finish(false, new Error('IMAP append timed out')), timeoutMs);

    try {
      socket = tls.connect(Number(port) || 993, host, { servername: host }, async () => {
        try {
          let buffer = '';
          const lineResolvers = [];

          socket.on('data', (chunk) => {
            buffer += chunk.toString('latin1');
            while (true) {
              const idx = buffer.indexOf('\r\n');
              if (idx === -1) break;
              const line = buffer.slice(0, idx);
              buffer = buffer.slice(idx + 2);
              if (lineResolvers.length) {
                lineResolvers.shift()(line);
              }
            }
          });

          const readLine = () => new Promise((res) => lineResolvers.push(res));

          // 1. Wait for server greeting
          let line = await readLine();
          while (!line.startsWith('* OK')) {
            line = await readLine();
          }

          // 2. Authenticate
          const cleanUser = user.replace(/["\\]/g, '\\$&');
          const cleanPass = pass.replace(/["\\]/g, '\\$&');
          socket.write(`A001 LOGIN "${cleanUser}" "${cleanPass}"\r\n`);

          line = await readLine();
          while (!line.startsWith('A001 OK')) {
            if (line.startsWith('A001 NO') || line.startsWith('A001 BAD')) {
              return finish(false, new Error(`Login rejected: ${line}`));
            }
            line = await readLine();
          }

          // 3. Append to INBOX.Sent (Hostinger default) with fallback to Sent
          let tagCounter = 2;
          const tryMailbox = async (mailbox) => {
            const tag = `A${String(tagCounter++).padStart(3, '0')}`;
            socket.write(`${tag} APPEND "${mailbox}" (\\Seen) {${rawBuffer.length}}\r\n`);

            let resp = await readLine();
            while (!resp.startsWith('+')) {
              if (resp.startsWith(`${tag} NO`) || resp.startsWith(`${tag} BAD`)) {
                return { ok: false, err: resp };
              }
              resp = await readLine();
            }

            socket.write(rawBuffer);
            socket.write('\r\n');

            resp = await readLine();
            while (!resp.startsWith(`${tag} OK`)) {
              if (resp.startsWith(`${tag} NO`) || resp.startsWith(`${tag} BAD`)) {
                return { ok: false, err: resp };
              }
              resp = await readLine();
            }
            return { ok: true };
          };

          let result = await tryMailbox('INBOX.Sent');
          if (!result.ok) {
            console.warn('[IMAP] INBOX.Sent failed, trying Sent:', result.err);
            result = await tryMailbox('Sent');
          }

          if (result.ok) {
            socket.write('A999 LOGOUT\r\n');
            return finish(true, null);
          } else {
            return finish(false, new Error(`APPEND rejected on INBOX.Sent and Sent: ${result.err}`));
          }
        } catch (e) {
          finish(false, e);
        }
      });

      socket.setTimeout(timeoutMs);
      socket.on('timeout', () => finish(false, new Error('IMAP socket timeout')));
      socket.on('error', (e) => finish(false, e));
    } catch (e) {
      finish(false, e);
    }
  });
}

module.exports = {
  EMAIL_RE, MAX_ATTACH_BYTES,
  assertEmail, base64Bytes, assetTemplate,
  buildLetterMail, buildAssetMail, buildMail,
  isAuthError, sendWithRetry,
  renderRawMessage, appendToImapSent,
};
