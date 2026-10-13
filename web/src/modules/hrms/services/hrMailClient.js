// Calls the sendHrMail Cloud Function (Hostinger SMTP). The pure builders below are unit-tested; callHrMail is the
// thin network edge. Letters: build the PDF, pass it as base64. Assets: just the asset fields, no attachment.
import { httpsCallable } from 'firebase/functions';
import { functions } from '../../../config/firebase';

// A jsPDF datauristring is "data:application/pdf;filename=...;base64,XXXX" — take the base64 after the last comma.
export const pdfToBase64 = (pdf) => String(pdf.output('datauristring')).split(',').pop();

export function letterMailData({ to, subject, body, pdfBase64, fileName, letterId }) {
  return { kind: 'letter', payload: { to, subject, body, pdfBase64, fileName, letterId: letterId || null } };
}

export function assetMailData({ to, asset }) {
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
      },
    },
  };
}

// Same check the server makes (functions-alerts/hrMail.js EMAIL_RE), so the Send button can say "invalid" before a round trip.
export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim());

// The employee's email, personal first, as HR Letters already does. Empty string when none on file.
export const recipientEmail = (emp) => String((emp && (emp.personalEmail || emp.email)) || '').trim();

export async function callHrMail(data) {
  const res = await httpsCallable(functions, 'sendHrMail')(data);
  return res.data; // { ok, messageId }
}
