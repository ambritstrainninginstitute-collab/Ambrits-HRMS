'use strict';
// Login check for the HR mailbox. Logs in to the SMTP server and straight out — sends NO email.
// The password comes from env HR_MAIL_PASSWORD (never printed). Same host/port/user as index.js.
// Run from functions-alerts/:  see the PowerShell lines in the chat / context file.
const nodemailer = require('nodemailer');

const pass = String(process.env.HR_MAIL_PASSWORD || '').trim();
if (!pass) { console.error('HR_MAIL_PASSWORD is empty — nothing to test.'); process.exit(1); }

const cfg = {
  host: process.env.HR_MAIL_HOST || 'smtp.hostinger.com',
  port: Number(process.env.HR_MAIL_PORT || 465),
  secure: (process.env.HR_MAIL_SECURE || 'true') !== 'false',
  user: process.env.HR_MAIL_USER || 'hr@ambrits.com',
};

nodemailer.createTransport({ host: cfg.host, port: cfg.port, secure: cfg.secure, auth: { user: cfg.user, pass } })
  .verify()
  .then(() => { console.log(`LOGIN OK — ${cfg.user} @ ${cfg.host}:${cfg.port} (no email sent)`); process.exit(0); })
  .catch((e) => { console.error(`LOGIN FAILED — ${e.code || ''} ${e.responseCode || ''} ${e.message}`); process.exit(1); });
