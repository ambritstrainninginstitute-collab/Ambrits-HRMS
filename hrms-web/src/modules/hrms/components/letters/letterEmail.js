// Email text for each letter type. HR can override any of these (saved in hrms_settings/letterEmails, field `templates`);
// whatever HR has not overridden falls back to the default here. {name} {letter} {company} are filled in at send time.

const plain = (subject) => ({ subject, body: 'Hello {name},\n\nPlease find your {letter} attached.\n\nRegards,\n{company}' });
const cheer = (subject) => ({ subject, body: 'Hello {name},\n\nCongratulations! Please find your {letter} attached.\n\nRegards,\n{company}' });

export const DEFAULT_LETTER_EMAILS = {
  offer: cheer('Congratulations! Your Offer Letter'),
  appointment: plain('Your Appointment Letter'),
  increment: cheer('Your Increment Letter'),
  experience: plain('Your Experience Letter'),
  relieving: plain('Your Relieving Letter'),
  salary: plain('Your Salary Certificate'),
  coc: plain('Code of Conduct'),
  rnr: plain('Your Roles & Responsibilities'),
  blank: { subject: 'A letter from {company}', body: 'Hello {name},\n\nPlease find the attached letter.\n\nRegards,\n{company}' },
};

// The template for a letter type: HR's saved subject/body where set, the default otherwise.
export function emailTemplate(kind, saved = {}) {
  const d = DEFAULT_LETTER_EMAILS[kind] || DEFAULT_LETTER_EMAILS.blank;
  const s = (saved && saved[kind]) || {};
  return { subject: s.subject || d.subject, body: s.body || d.body };
}

// Fill the placeholders. Anything else in braces is left as typed.
export const fillEmail = (text, vars = {}) =>
  String(text || '').replace(/\{(name|letter|company)\}/g, (_, k) => (vars[k] == null ? '' : String(vars[k])));
