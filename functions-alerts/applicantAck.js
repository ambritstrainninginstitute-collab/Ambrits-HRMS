'use strict';
// "Thank you for applying" mail to a careers-site applicant. Pure builder (no Firebase) so it unit-tests alone.
// HR can edit the wording in the ATS email templates (hrms_settings/ats_settings -> templates.applied); this is the fallback.

const DEFAULT_APPLIED = {
  subject: 'We have received your application: {{position}}, Ambrits Training Hub',
  body: `Dear {{candidateName}},

Thank you for applying for the position of {{position}} at Ambrits Training Hub.

We have received your application. Our recruitment team will review your profile and contact you if your background matches the requirements of the role. There is no need to send your documents again unless we ask for them.

If you have any questions, you may write to us at hr@ambrits.com.

Warm regards,
Talent Acquisition Team
Ambrits Training Hub
hr@ambrits.com`,
};

const { EMAIL_RE } = require('./hrMail');
const clip = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const fill = (t, vars) => String(t || '').replace(/\{\{?\s*(\w+)\s*\}?\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : ''));

/** { to, subject, body } for this applicant, or null when they left no usable email. `saved` = the ATS settings template, if any. */
function buildApplicantAck(candidate, saved) {
  const to = String((candidate && candidate.email) || '').trim().toLowerCase();
  if (!EMAIL_RE.test(to)) return null;
  const tpl = { subject: (saved && saved.subject) || DEFAULT_APPLIED.subject, body: (saved && saved.body) || DEFAULT_APPLIED.body };
  const vars = { candidateName: clip(candidate.name, 80) || 'Applicant', position: clip(candidate.position, 100) || 'the advertised role', company: 'Ambrits Training Hub' };
  return { to, subject: fill(tpl.subject, vars).slice(0, 200), body: fill(tpl.body, vars).slice(0, 8000) };
}

// The form is public and the mail goes to whatever address the applicant typed, so without a limit anyone could make the
// company mailbox write to a stranger over and over. One thank-you per address per day, keyed on the normalised address.
const ACK_GAP_MS = 24 * 60 * 60 * 1000;
const ackKey = (email) => `ack_${require('crypto').createHash('sha256').update(String(email || '').trim().toLowerCase()).digest('hex').slice(0, 40)}`;
const ackDue = (lastMs, nowMs, gap = ACK_GAP_MS) => !lastMs || nowMs - lastMs >= gap;

module.exports = { buildApplicantAck, DEFAULT_APPLIED, ackKey, ackDue, ACK_GAP_MS };
