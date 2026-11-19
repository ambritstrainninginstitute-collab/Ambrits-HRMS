// Calls the sendHrMail Cloud Function (Hostinger SMTP). The pure builders below are unit-tested; callHrMail is the
// thin network edge. Letters: build the PDF, pass it as base64. Assets: just the asset fields, no attachment.
import { httpsCallable } from 'firebase/functions';
import { doc, getDoc } from 'firebase/firestore';
import { functions, firestore } from '../../../config/firebase';
import { monthKeyOf, monthName } from '../components/payroll/payslipArchiveRows';

// A jsPDF datauristring is "data:application/pdf;filename=...;base64,XXXX" — take the base64 after the last comma.
export const pdfToBase64 = (pdf) => String(pdf.output('datauristring')).split(',').pop();

export function letterMailData({ to, subject, body, pdfBase64, fileName, letterId }) {
  return { kind: 'letter', payload: { to, subject, body, pdfBase64, fileName, letterId: letterId || null } };
}

export function assetMailData({ to, asset, template }) {
  return {
    kind: 'asset_assigned',
    payload: {
      to,
      asset: {
        name: asset?.name || '',
        category: asset?.category || '',
        serialNumber: asset?.serialNumber || '',
        assetId: asset?.assetId || '',
        assignedDate: asset?.assignedDate || new Date().toISOString().slice(0, 10),
        custodianName: asset?.custodianName || '',
        notes: asset?.notes || '',
      },
      ...(template ? { template } : {}),
    },
  };
}

// Same check the server makes (functions-alerts/hrMail.js EMAIL_RE), so the Send button can say "invalid" before a round trip.
export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim());

// The employee's email, personal first, as HR Letters already does. Empty string when none on file.
// HR mail goes to the person's personal email only. The login email (name@ambrits.com) is a sign-in name with no real mailbox,
// so it is never used; '' means "no personal email on file" and the send dialog asks HR to type one.
export const isLoginOnlyEmail = (e) => /@ambrits\.com$/i.test(String(e || '').trim());
export const recipientEmail = (emp) => {
  const real = String(emp?.personalEmail || '').trim() || String(emp?.email || '').trim();
  return isLoginOnlyEmail(real) ? '' : real;
};

// The payslip mail with its PDF attached. Stays the 'payslip' kind, so only people with the payroll section can send it.
export function payslipPdfMailData({ to, subject, body, pdfBase64, fileName }) {
  return { kind: 'payslip', payload: { to, subject, body, pdfBase64, fileName } };
}

export async function callHrMail(data) {
  const res = await httpsCallable(functions, 'sendHrMail')(data);
  return res.data; // { ok, messageId }
}

// HR-editable payslip mail (hrms_settings/payslip_email_template {subject, body, attachPdf, pdfNote}). The tokens in {braces} are
// filled in the browser: {name} {month} {period} {net} {gross} {paidOn} {mode} {ref}. The payslip itself goes as a PDF attachment.
export const PAYSLIP_TOKENS = [
  ['name', 'Employee name'], ['month', 'Month'], ['period', 'Pay period'], ['net', 'Net pay'], ['gross', 'Gross pay'],
  ['paidOn', 'Paid on'], ['mode', 'Payment mode'], ['ref', 'Reference no.'],
];
export const DEFAULT_PAYSLIP_TEMPLATE = {
  subject: 'Payslip for {month} - Ambrits Training Hub',
  body: `Dear {name},

Your salary for {month} ({period}) has been paid. Your payslip is attached to this email as a PDF.

Net pay: Rs. {net}
Paid on: {paidOn}
Payment mode: {mode}
Reference no.: {ref}

Regards,
HR, Ambrits Training Hub`,
  attachPdf: true,
  pdfNote: 'This is a computer-generated payslip.',
};
export const fillTemplate = (t, vars) => String(t || '').replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
// Opens Gmail compose (the client's mail is Gmail, not the PC's default Outlook).
export const gmailCompose = (to) => `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}`;
export const maskEmail = (e) => String(e || '').replace(/^(.).*(@.*)$/, (m, a, d) => `${a}***${d}`);
export async function payslipTemplate() {
  try { const s = await getDoc(doc(firestore, 'hrms_settings', 'payslip_email_template')); if (s.exists() && s.data().body) return { ...DEFAULT_PAYSLIP_TEMPLATE, ...s.data() }; } catch (_) { /* default */ }
  return DEFAULT_PAYSLIP_TEMPLATE;
}

// Payslip mail text from the template with the paid figures; the PDF is attached by mailPayslip.
export function payslipMailData({ to, payslip: p, template = DEFAULT_PAYSLIP_TEMPLATE }) {
  const k = monthKeyOf(p);
  const vars = {
    name: p.name || 'Team member', period: p.cycleWindowLabel || (k ? `${monthName(k.slice(5))} ${k.slice(0, 4)}` : ''), month: k ? `${monthName(k.slice(5))} ${k.slice(0, 4)}` : 'this month',
    net: Number(p.netPay || 0).toLocaleString('en-IN'), gross: Number(p.grossPay ?? p.grossSalary ?? 0).toLocaleString('en-IN'),
    paidOn: p.paidDate ? String(p.paidDate).split('-').reverse().join('-') : '-', mode: p.payMethod || '-', ref: p.txnId || '-',
  };
  return { kind: 'payslip', payload: { to, subject: fillTemplate(template.subject, vars), body: fillTemplate(template.body, vars) } };
}
