// Small pure checks used by the public application form (kept out of the page so they can be tested with hundreds of inputs).

// One address, no spaces, an @, and a dot in the domain. Not a full RFC check: it only stops typos that make a candidate unreachable,
// including the separators the mail server refuses (hrMail.js EMAIL_RE). An apostrophe stays allowed: d'souza@ is real, the application saves, only the automatic mail skips it.
export const emailOk = (v) => {
  const s = String(v ?? '').trim();
  return s.length <= 200 && !s.includes('..') && /^[^\s@,;:<>"()[\]\\]+@[^\s@,;:<>"()[\]\\]+\.[^\s@,;:<>"()[\]\\.]{2,}$/.test(s);
};

// Mobile numbers people really type: "98765 12345", "+91 98765-12345", "(040) 2345 6789". 10 to 15 digits, nothing else but separators.
export const phoneOk = (v) => {
  const s = String(v ?? '').trim();
  if (!/^\+?[\d\s\-()]+$/.test(s)) return false;
  const digits = s.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
};

// Where the visit came from, read from the link the candidate opened (?src=meta, ?utm_source=..., or Meta's own fbclid).
// Stored as one extra answer, because the application card itself may not carry extra fields (database rules).
export function sourceTag(search) {
  const p = new URLSearchParams(search || '');
  const clean = (v) => String(v || '').replace(/[^\w .\-]/g, '').trim().slice(0, 40);
  const src = clean(p.get('src') || p.get('utm_source'));
  const campaign = clean(p.get('utm_campaign'));
  if (src) return campaign ? `${src} / ${campaign}` : src;
  return p.get('fbclid') ? 'Meta ad (auto-detected)' : '';
}

// Short links for the two live forms: /apply/trainer and /apply/counselor open the same form as the long link.
// (A new form gets its short name here; the long /apply/<id> link always works.)
const SHORT_LINKS = {
  trainer: 'wyvftZoJGpX5aGgiE79S',
  counselor: 'UXIVptiTa7qrnDjAqdHH',
  counsellor: 'UXIVptiTa7qrnDjAqdHH',
};
// Banner built into the app for a form that has none saved in its Look & feel (a banner HR uploads there wins).
export const DEFAULT_BANNERS = { wyvftZoJGpX5aGgiE79S: '/form-banner-trainer.png', UXIVptiTa7qrnDjAqdHH: '/form-banner-counselor.png' };
export const resolveJobId = (param) => SHORT_LINKS[String(param || '').trim().toLowerCase()] || param;
// The short name to put in a link for a form id, or '' when the form has none (the first name listed wins: counselor, not counsellor).
export const shortNameFor = (id) => Object.keys(SHORT_LINKS).find((k) => SHORT_LINKS[k] === id) || '';
// HR-chosen short link name (the form's `slug`), cleaned to what a URL can hold: lowercase letters, digits, dashes.
export const cleanSlug = (v) => String(v || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
// The name a form's public link uses: HR's slug, else the built-in short name, else the long id.
export const linkNameFor = (job) => cleanSlug(job?.slug) || shortNameFor(job?.id) || job?.id || '';
// A slug HR can't use: taken by another form, or one of the built-in short names.
export const slugProblem = (slug, id, jobs = []) => {
  if (!slug) return '';
  if (SHORT_LINKS[slug] && SHORT_LINKS[slug] !== id) return `"${slug}" is already the link of another form.`;
  return jobs.some((j) => j.id !== id && cleanSlug(j.slug) === slug) ? `"${slug}" is already the link of another form.` : '';
};

// Question ids the form already treats as the contact fields.
const FIELD_RULES = {
  email: { ok: emailOk, message: 'Please enter a valid email address, like name@example.com.' },
  mobile: { ok: phoneOk, message: 'Please enter a valid mobile number (10 to 15 digits).' },
  whatsapp: { ok: phoneOk, message: 'Please enter a valid WhatsApp number (10 to 15 digits).' },
};

// First problem found among the answered contact fields, or ''. Empty answers are the "required" check's job, not this one's.
export function contactProblem(questions, answers) {
  for (const q of questions) {
    const rule = FIELD_RULES[q.id];
    const v = answers[q.id];
    if (rule && v !== undefined && String(v).trim() !== '' && !rule.ok(v)) return rule.message;
  }
  return '';
}

// Links mailed to candidates point at the live site, except while testing locally.
export const publicOrigin = () => (/localhost|127\.0\.0\.1/.test(window.location.origin) ? window.location.origin : 'https://hrms.ambrits.com');
