import { doc, getDoc, setDoc, deleteField } from 'firebase/firestore';
import { jsPDF } from 'jspdf';
import { firestore } from '../../../config/firebase';
import { callHrMail, letterMailData, pdfToBase64, isEmail } from './hrMailClient';
import { buildOfficialOfferPdf } from '../components/letters/offerLetterPdf';

export const ATS_SETTINGS_STORAGE_KEY = 'ambrits_ats_settings';

export const DEFAULT_ATS_TEMPLATES = {
  applied: {
    name: 'Application Received',
    subject: 'We have received your application: {{position}}, Ambrits Training Hub',
    body: `Dear {{candidateName}},

Thank you for applying for the position of {{position}} at Ambrits Training Hub.

We have received your application. Our recruitment team will review your profile and contact you if your background matches the requirements of the role. There is no need to send your documents again unless we ask for them.

If you have any questions, you may write to us at hr@ambrits.com.

Warm regards,
Talent Acquisition Team
Ambrits Training Hub
hr@ambrits.com`,
  },
  screening: {
    name: 'Moved to Screening',
    subject: 'Your application is under screening: {{position}}, Ambrits Training Hub',
    body: `Dear {{candidateName}},

We are pleased to inform you that your application for the position of {{position}} at Ambrits Training Hub has moved to the screening stage.

Our team is now reviewing your profile in more detail. We will contact you shortly if we need any further information or wish to take your application forward.

If you have any questions, you may reply directly to this email.

Warm regards,
Talent Acquisition Team
Ambrits Training Hub
hr@ambrits.com`,
  },
  joined: {
    name: 'Welcome on Joining',
    subject: 'Welcome to Ambrits Training Hub: {{position}}',
    body: `Dear {{candidateName}},

Welcome to Ambrits Training Hub. We are delighted to have you join us as {{position}}.

Our HR team will guide you through the onboarding formalities. If you have any questions, you may reply directly to this email.

Warm regards,
HR Operations
Ambrits Training Hub
hr@ambrits.com`,
  },
  rejected: {
    name: 'Application Update (Not Proceeding)',
    subject: 'An update on your application: {{position}}, Ambrits Training Hub',
    body: `Dear {{candidateName}},

Thank you for the time and interest you have shown in the position of {{position}} at Ambrits Training Hub, and for sharing your profile with us.

After careful consideration, we have decided not to take your application forward at this time. This is not a reflection of your abilities, and we truly appreciate the effort you put into the process.

We will keep your profile on record and may reach out if a suitable opportunity arises in the future. We wish you every success in your career ahead.

With warm regards,
Talent Acquisition Team
Ambrits Training Hub
hr@ambrits.com`,
  },
  walkin: {
    name: 'Walk-in Acknowledgment',
    subject: 'Thank You for Visiting Ambrits Training Hub — {{position}} Application',
    body: `Dear {{candidateName}},

Thank you for visiting Ambrits Training Hub and submitting your application for the position of {{position}} in the {{department}} department.

Your application and profile have been successfully registered in our recruitment system. Our academic and talent acquisition team will review your credentials and get in touch with you shortly regarding the next steps in our hiring process.

If you have any questions or schedule constraints, you may reply directly to this email.

Best regards,
Talent Acquisition Team
Ambrits Training Hub
hr@ambrits.com`,
  },
  shortlisted: {
    name: 'Shortlisted Notification',
    subject: 'Congratulations! Shortlisted for {{position}} at Ambrits Training Hub',
    body: `Dear {{candidateName}},

Congratulations! We are pleased to inform you that your application for the position of {{position}} in the {{department}} department at Ambrits Training Hub has been shortlisted.

Our academic and hiring team was impressed by your profile and credentials. We are currently scheduling the interview rounds and will notify you shortly with the exact date, time, and instructions.

In the meantime, please ensure you have your updated resume, academic credentials, and work portfolio ready. If you have any questions or schedule constraints, you may reply directly to this email.

Best regards,
Talent Acquisition Team
Ambrits Training Hub
hr@ambrits.com`,
  },
  interview: {
    name: 'Interview Invitation',
    subject: 'Interview Invitation: {{position}} — {{interviewDate}} at {{interviewTime}}',
    body: `Dear {{candidateName}},

Congratulations! You have been selected for an interview for the role of {{position}} at Ambrits Training Hub.

Interview Details:
• Stage / Round: {{interviewRound}}
• Date: {{interviewDate}} ({{interviewDay}})
• Time: {{interviewTime}}
• Mode / Location: {{interviewMode}}
• Interviewer / Contact: {{interviewer}}

{{interviewNotes}}

Please confirm your availability by replying to this email at least 24 hours prior to the scheduled time. If you need to request a reschedule, please inform us as soon as possible.

We look forward to speaking with you!

Warm regards,
HR Operations & Talent Acquisition
Ambrits Training Hub
hr@ambrits.com`,
  },
  selected: {
    name: 'Selection & Background Verification',
    subject: 'Congratulations! Selected for {{position}} — Background Verification & Next Steps',
    body: `Dear {{candidateName}},

Congratulations! We are delighted to inform you that you have cleared the interview process and have been selected for the position of {{position}} at Ambrits Training Hub.

To initiate the formal appointment and offer letter issuance, please complete the background verification process by submitting the following documents from your previous workspace:
1. Experience Certificate & Relieving Letter from previous employers
2. Last 3 Months' Pay Slips or Salary Bank Statements
3. Educational Degree Certificates & Valid ID Proof (Aadhaar / PAN)

Please reply to this email with the requested documents attached, or submit them directly to HR within 3 working days.

Welcome to the Ambrits family!

Warm regards,
HR Operations
Ambrits Training Hub
hr@ambrits.com`,
  },
  offer: {
    name: 'Offer Letter Notification',
    subject: 'Offer of Employment: {{position}} at Ambrits Training Hub',
    body: `Dear {{candidateName}},

Following the completion of your interviews and verification, Ambrits Training Hub is pleased to extend an official Offer of Employment for the position of {{position}}.

Offer Highlights:
• Offered Compensation (CTC): {{salary}}
• Proposed Joining Date: {{joiningDate}}
• Department: {{department}}
• Work Location: {{location}}

{{offerNotes}}

Please find attached your official Ambrits Offer Letter, which incorporates Section II (Roles & Responsibilities) and Section III (Code of Conduct & Workplace Ethics). Please review, sign, and reply to this email confirming your acceptance.

Congratulations once again!

Warm regards,
Rasshad Ahmed
Director – Ambrits Training Hub
📞 9298109648 / +91-9705454000
📧 hr@ambrits.com`,
  },
};

/**
 * Interpolates {{token}} or {token} with provided variables
 */
export function interpolateAtsTemplate(text, vars = {}) {
  if (!text) return '';
  return String(text).replace(/\{\{?\s*(\w+)\s*\}?\}/g, (match, key) => {
    // Date inputs give yyyy-mm-dd; candidates read dd/mm/yyyy.
    return vars[key] !== undefined && vars[key] !== null ? String(vars[key]).replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3/$2/$1') : match;
  });
}

/**
 * Builds an official PDF notification notice using jsPDF
 */
export function buildAtsNoticePdf({ title, candidateName, position, department, bodyText, meta = [] }) {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const margin = 20;
  let y = margin;

  // Header banner / title
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(16);
  pdf.setTextColor(10, 76, 163); // Ambrits Navy #0a4ca3
  pdf.text('AMBRITS TRAINING HUB', margin, y);
  y += 6;

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(100, 116, 139);
  pdf.text('Corporate HR & Talent Acquisition Division • Mehdipatnam Campus, Hyderabad', margin, y);
  y += 4;
  pdf.setDrawColor(226, 232, 240);
  pdf.setLineWidth(0.5);
  pdf.line(margin, y, 190, y);
  y += 8;

  // Notification Document Title
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(13);
  pdf.setTextColor(30, 41, 59);
  pdf.text(String(title || 'Official Candidate Notification').toUpperCase(), margin, y);
  y += 7;

  // Metadata block
  pdf.setFillColor(248, 250, 252);
  pdf.roundedRect(margin, y, 170, 22, 2, 2, 'F');
  pdf.setFontSize(9);
  pdf.setTextColor(51, 65, 85);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Candidate Name:', margin + 4, y + 6);
  pdf.text('Applied Position:', margin + 4, y + 12);
  pdf.text('Department:', margin + 4, y + 18);

  pdf.setFont('helvetica', 'normal');
  pdf.text(String(candidateName || 'Applicant'), margin + 36, y + 6);
  pdf.text(String(position || 'Faculty / Staff'), margin + 36, y + 12);
  pdf.text(String(department || 'Academic'), margin + 36, y + 18);

  pdf.setFont('helvetica', 'bold');
  pdf.text('Date:', margin + 110, y + 6);
  pdf.setFont('helvetica', 'normal');
  pdf.text(new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }), margin + 122, y + 6);

  y += 30;

  // Body Content
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10);
  pdf.setTextColor(30, 41, 59);

  const cleanBody = String(bodyText || '').trim();
  const splitLines = pdf.splitTextToSize(cleanBody, 170);
  pdf.text(splitLines, margin, y);
  y += (splitLines.length * 5) + 12;

  // Footer notes
  if (y < 250) {
    pdf.setFontSize(7.5);
    pdf.setTextColor(148, 163, 184);
    pdf.text('This is an official communication dispatched from Ambrits HRMS recruitment portal.', margin, 272);
    pdf.text('Ambrits Training Hub • 3rd Floor, Sudha Nilayam, 12-2-831/84, MIGH Colony, Mehdipatnam, Hyderabad - 500028', margin, 277);
    pdf.text('Beside King\'s Restaurant, Opp. Hassan Hotel • Tel: +91 97054 54000 • hr@ambrits.com', margin, 282);
  }

  return pdfToBase64(pdf);
}

// Every template key, built-in or saved: a new built-in template (walkin, rejected...) must not be dropped by an old saved copy.
const mergeTemplates = (saved = {}) => Object.fromEntries(
  Object.keys({ ...DEFAULT_ATS_TEMPLATES, ...saved }).map((k) => [k, { ...(DEFAULT_ATS_TEMPLATES[k] || {}), ...(saved[k] || {}) }]),
);

/**
 * Loads ATS settings (templates) from localStorage, synced with Firestore
 */
export function getAtsSettings() {
  const defaults = {
    templates: { ...DEFAULT_ATS_TEMPLATES },
  };

  if (typeof window === 'undefined') return defaults;

  try {
    const raw = localStorage.getItem(ATS_SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { templates: mergeTemplates(parsed.templates) };
    }
  } catch (err) {
    console.warn('[AtsEmailService] Failed to read local ATS settings:', err);
  }

  return defaults;
}

/**
 * Saves ATS settings to localStorage and Firestore
 */
export async function saveAtsSettings(settings) {
  if (!settings) return;
  const payload = {
    templates: settings.templates || DEFAULT_ATS_TEMPLATES,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    localStorage.setItem(ATS_SETTINGS_STORAGE_KEY, JSON.stringify(payload));
  }

  try {
    const ref = doc(firestore, 'hrms_settings', 'ats_settings');
    // deleteField: scrubs the legacy plain-text `password` from the cloud doc on first save.
    await setDoc(ref, { ...payload, password: deleteField() }, { merge: true });
  } catch (err) {
    console.warn('[AtsEmailService] Cloud save failed:', err?.message || err);
    throw err;
  }
}

/**
 * Background sync from Firestore
 */
export async function initAtsSettingsSync() {
  if (typeof window === 'undefined') return;
  try {
    const ref = doc(firestore, 'hrms_settings', 'ats_settings');
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      const merged = { templates: mergeTemplates(data.templates) };
      localStorage.setItem(ATS_SETTINGS_STORAGE_KEY, JSON.stringify(merged));
    }
  } catch (err) {
    // Non-critical fallback
  }
}

// Auto-run sync on browser boot
if (typeof window !== 'undefined') {
  initAtsSettingsSync();
}

/**
 * Resolves candidate email with deep fallback across known schema fields
 */
export function resolveCandidateEmail(candidate) {
  if (!candidate) return '';
  return String(
    candidate.email || // the current address; recipientEmail is only the copy an earlier interview or offer popup saved
    candidate.recipientEmail ||
    candidate.personalEmail ||
    candidate.contactEmail ||
    candidate.answers?.email ||
    candidate.answers?.Email ||
    candidate.answers?.['Email Address'] ||
    candidate.answers?.['email_address'] ||
    ''
  ).trim().toLowerCase();
}

// Idempotency per candidate+stage+recipient: concurrent calls share one send; a delivered one is never re-sent.
// Failures are not cached, so a retry sends again.
const inflight = new Map();
const delivered = new Map(); // key -> { res, at }
const DOUBLE_CLICK_MS = 60000;
export const _resetAtsMailGuard = () => { inflight.clear(); delivered.clear(); };
const stripTokens = (t) => String(t).replace(/\{\{?\s*\w+\s*\}?\}/g, '');
// Short thank-you / status mails: plain text, no PDF notice attached.
const PLAIN_STAGES = ['walkin', 'applied', 'screening', 'rejected', 'joined'];
// Internal notes: they exist on the candidate or in extraData but must never become mail wording, even if a template names them.
const INTERNAL_KEYS = ['rejectionReason', 'rejectedReason', 'reason', 'notes', 'rejectedAt', 'rating', 'ratingNote'];
const hashText = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return String(h); };

/** The wording a candidate would get from the standard template (subject + body), filled in: used to pre-fill a custom mail. */
export function previewAtsTemplate(stageKey, candidate) {
  const cfg = getAtsSettings().templates[String(stageKey).toLowerCase()];
  if (!cfg) return { subject: '', body: '' };
  const vars = { candidateName: candidate?.name || 'Candidate', position: candidate?.position || 'the role', department: candidate?.department || 'Ambrits Training Hub', company: 'Ambrits Training Hub' };
  return { subject: interpolateAtsTemplate(cfg.subject, vars), body: interpolateAtsTemplate(cfg.body, vars) };
}

export function sendAtsCandidateEmail(args) {
  const { candidate, stage, stageKey: k } = args || {};
  const email = String(args?.extraData?.recipientEmail || args?.customVars?.recipientEmail || args?.extraData?.to || resolveCandidateEmail(candidate)).trim().toLowerCase();
  const content = hashText(JSON.stringify([args?.customSubject, args?.customBody, args?.extraData, args?.customVars]));
  const key = `${String(stage || k || '').toLowerCase().trim()}|${candidate?.id || email}|${email}|${content}`;
  const done = delivered.get(key);
  if (done && Date.now() - done.at < DOUBLE_CLICK_MS) return Promise.resolve({ ...done.res, duplicate: true });
  if (inflight.has(key)) return inflight.get(key);
  const p = doSendAtsCandidateEmail(args).then((r) => { if (r?.sent) delivered.set(key, { res: r, at: Date.now() }); return r; }).finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

/**
 * Sends stage transition email to candidate
 */
async function doSendAtsCandidateEmail({ candidate, stage, stageKey: inputStageKey, customVars = {}, extraData = {}, customSubject, customBody }) {
  const email = String(
    extraData?.recipientEmail ||
    customVars?.recipientEmail ||
    extraData?.to ||
    resolveCandidateEmail(candidate)
  ).trim().toLowerCase();

  if (!email) return { ok: true, sent: false, skipped: true, reason: 'No recipient email on file' };
  if (!isEmail(email)) return { ok: false, sent: false, skipped: false, error: `Invalid recipient email address: "${email}"` };

  const rawStage = stage || inputStageKey || '';
  const stageKey = String(rawStage).toLowerCase().trim();
  const settings = getAtsSettings();
  const templateConfig = settings.templates[stageKey] || DEFAULT_ATS_TEMPLATES[stageKey];

  if (!templateConfig) {
    return { ok: false, sent: false, error: `No email template configured for stage: ${rawStage}` };
  }

  // Merge customVars, extraData, and nested customVars
  const mergedVars = {
    ...(extraData.customVars || {}),
    ...(customVars.customVars || {}),
    ...extraData,
    ...customVars,
  };

  const vars = {
    candidateName: candidate?.name || 'Candidate',
    position: candidate?.position || 'Faculty Member',
    department: candidate?.department || 'Academic Faculty & Counseling',
    company: 'Ambrits Training Hub',
    salary: mergedVars.salary || mergedVars.offeredSalary || candidate?.expectedSalary || 'Competitive',
    joiningDate: mergedVars.joiningDate || 'Immediate / To be scheduled',
    location: mergedVars.location || mergedVars.workLocation || 'Main Campus — 3rd Floor, Sudha Nilayam, Mehdipatnam, Hyderabad - 500028',
    interviewDate: mergedVars.interviewDate || 'To be communicated',
    interviewDay: mergedVars.interviewDay || '',
    interviewTime: mergedVars.interviewTime || '11:00 AM',
    interviewRound: mergedVars.interviewRound || 'Round 1 — Evaluation',
    interviewMode: mergedVars.interviewMode || 'On-site — Mehdipatnam Campus, Hyderabad (Opp. Hassan Hotel)',
    interviewer: mergedVars.interviewer || 'Ambrits Hiring Committee',
    interviewNotes: mergedVars.interviewNotes ? `Notes from HR: ${mergedVars.interviewNotes}` : '',
    offerNotes: mergedVars.offerNotes ? `Additional Terms: ${mergedVars.offerNotes}` : '',
    ...mergedVars,
  };

  INTERNAL_KEYS.forEach((k) => { delete vars[k]; });
  // HR's own wording for this one candidate replaces the standard template; {{candidateName}} etc. still fill in.
  const custom = String(customBody || '').trim();
  const subject = stripTokens(interpolateAtsTemplate(custom ? (customSubject || templateConfig.subject) : templateConfig.subject, vars));
  const body = stripTokens(interpolateAtsTemplate(custom || templateConfig.body, vars));
  const stageTitle = rawStage ? rawStage.charAt(0).toUpperCase() + rawStage.slice(1) : 'Candidate';

  // Generate PDF attachment: Official Ambrits letterhead offer letter for offer stage, or notice PDF for other stages
  let pdfBase64;
  let fileName;

  if (PLAIN_STAGES.includes(stageKey)) {
    try {
      const res = await callHrMail({ kind: 'candidate_email', payload: { to: email, subject, body } });
      return { ok: true, sent: true, skipped: false, recipient: email, subject, messageId: res?.messageId };
    } catch (err) {
      return { ok: false, sent: false, skipped: false, error: err?.message || String(err) };
    }
  }

  if (stageKey === 'offer') {
    try {
      const offerDoc = await buildOfficialOfferPdf({
        employeeName: vars.candidateName,
        designation: vars.position,
        department: vars.department,
        salary: vars.salary,
        joiningDate: vars.joiningDate,
        location: vars.location,
        offerNotes: vars.offerNotes,
        letterBody: vars.letterBody || extraData?.letterBody || customVars?.letterBody,
      });
      pdfBase64 = offerDoc.pdfBase64;
      fileName = offerDoc.fileName;
    } catch (err) {
      // Never fall back to a generic notice: the offer must carry the official letter.
      return { ok: false, sent: false, skipped: false, error: `Official offer letter PDF failed: ${err?.message || err}` };
    }
  } else {
    pdfBase64 = buildAtsNoticePdf({
      title: `${stageTitle} Notice — Ambrits HRMS`,
      candidateName: vars.candidateName,
      position: vars.position,
      department: vars.department,
      bodyText: body,
    });
    fileName = `Ambrits_${stageTitle}_Notice.pdf`;
  }

  // Try send via standard letterMailData
  try {
    const letterId = `ATS-${stageTitle}-${candidate?.id || email}`;
    const res = await callHrMail(letterMailData({
      to: email,
      subject,
      body,
      pdfBase64,
      fileName,
      letterId,
    }));
    return { ok: true, sent: true, skipped: false, recipient: email, subject, messageId: res?.messageId };
  } catch (err) {
    // Only an old server that doesn't know the 'letter' kind gets the plain candidate_email retry.
    if (!/unknown-kind/.test(err?.message || '')) {
      return { ok: false, sent: false, skipped: false, error: err?.message || String(err) };
    }
    try {
      const res = await callHrMail({
        kind: 'candidate_email',
        payload: { to: email, subject, body },
      });
      return { ok: true, sent: true, skipped: false, recipient: email, subject, messageId: res?.messageId };
    } catch (innerErr) {
      return { ok: false, sent: false, skipped: false, error: innerErr?.message || err?.message };
    }
  }
}
