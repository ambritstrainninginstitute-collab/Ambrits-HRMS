// Calls the sendHrMail Cloud Function (Hostinger SMTP). The pure builders below are unit-tested; callHrMail is the
// thin network edge. Letters: build the PDF, pass it as base64. Assets: just the asset fields, no attachment.
import { httpsCallable } from 'firebase/functions';
import { functions } from '../../../config/firebase';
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

export async function callHrMail(data) {
  const res = await httpsCallable(functions, 'sendHrMail')(data);
  return res.data; // { ok, messageId }
}

// Payslip notice: plain text with the paid figures. No PDF is built; the full payslip is opened from the staff portal.
export function payslipMailData({ to, payslip: p }) {
  const k = monthKeyOf(p);
  const period = k ? `${monthName(k.slice(5))} ${k.slice(0, 4)}` : 'this month';
  const lines = [
    `Net pay: Rs. ${Number(p.netPay || 0).toLocaleString('en-IN')}`,
    p.paidDate && `Paid on: ${String(p.paidDate).split('-').reverse().join('-')}`,
    p.payMethod && `Payment mode: ${p.payMethod}`,
    p.txnId && `Reference no.: ${p.txnId}`,
  ].filter(Boolean).join('\n');
  return { kind: 'payslip', payload: { to, subject: `Payslip for ${period} - Ambrits Training Hub`,
    body: `Dear ${p.name || 'Team member'},\n\nYour salary for ${period} has been paid.\n\n${lines}\n\nYour full payslip is in the HRMS portal under My Payslips.\n\nRegards,\nHR, Ambrits Training Hub` } };
}
