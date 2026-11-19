import { jsPDF } from 'jspdf';
import { lopNote } from '../../services/payrollRules';
import { buildPayslipModel, PAYSLIP_COMPANY, PAYSLIP_ADDRESS } from './payslipModel';

// The payslip as an A4 PDF for email: same lines and totals as the on-screen payslip (payslipModel). jsPDF's built-in fonts
// have no rupee sign, so amounts read "Rs." here. A logo/stamp that fails to load is left out, never blocks the mail.
const T = (s) => String(s ?? '').replace(/₹/g, 'Rs. ');
// Images are shrunk to the size they print at (a full-size stamp made the PDF over the 7 MB mail limit).
const shrink = (dataUrl, maxW) => new Promise((res) => {
  const img = new Image();
  img.onload = () => {
    try {
      const k = Math.min(1, maxW / img.width); const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/png'));
    } catch (_) { res(dataUrl); }
  };
  img.onerror = () => res(dataUrl);
  img.src = dataUrl;
});
const loadImg = (url, maxW) => Promise.resolve().then(() => fetch(url)).then((r) => (r.ok ? r.blob() : Promise.reject(new Error('missing'))))
  .then((b) => (/^image\//.test(b.type) ? b : Promise.reject(new Error('not an image')))) // a missing file can come back as the app's HTML page
  .then((b) => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(b); }))
  .then((d) => shrink(d, maxW))
  .catch(() => null);

export async function buildPayslipPdf(d, { note = 'This is a computer-generated payslip.' } = {}) {
  const m = buildPayslipModel(d);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const L = 15; const R = 195;
  const money = (n) => `Rs. ${(Number(n) || 0).toLocaleString('en-IN')}`;
  const [logo, stamp, sign] = await Promise.all([['/ambrits_training_hub_logo.png', 360], ['/ambrits_stamp_seal.png', 320], ['/ambrits_signature.png', 400]].map(([u, w]) => loadImg(u, w)));
  const put = (img, x, y, w) => {
    if (!img) return 0;
    try { const p = doc.getImageProperties(img); const h = (w * p.height) / p.width; doc.addImage(img, 'PNG', x, y, w, h, undefined, 'FAST'); return h; } catch (_) { return 0; }
  };

  let y = 14;
  const logoH = put(logo, L, y, 24);
  const textX = logo ? L + 28 : L;
  doc.setFont('helvetica', 'bold').setFontSize(15).setTextColor(0).text(PAYSLIP_COMPANY, textX, y + 7);
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(90).text(T(PAYSLIP_ADDRESS), textX, y + 13);
  doc.setFont('helvetica', 'bold').setFontSize(17).setTextColor(0).text('PAYSLIP', R, y + 7, { align: 'right' });
  doc.setFont('helvetica', 'normal').setFontSize(9).text(T(`Pay period: ${m.payCycleLabel}`), R, y + 13, { align: 'right' });
  y += Math.max(logoH, 16) + 4;
  doc.setDrawColor(30).setLineWidth(0.6).line(L, y, R, y);
  y += 5;

  // Employee and payment details, two per row.
  const colW = (R - L) / 2;
  doc.setFontSize(9);
  for (let i = 0; i < m.details.length; i += 2) {
    const cells = [m.details[i], m.details[i + 1]].filter(Boolean).map(([k, v]) => ({ k, vs: doc.splitTextToSize(T(v), colW - 44) }));
    cells.forEach((c, j) => {
      const x = L + j * colW;
      doc.setFont('helvetica', 'normal').setTextColor(110).text(T(c.k), x, y + 3.5);
      doc.setFont('helvetica', 'bold').setTextColor(0).text(c.vs, x + 42, y + 3.5);
    });
    y += Math.max(...cells.map((c) => c.vs.length)) * 4.2 + 2.2;
  }
  const lop = lopNote(d);
  if (lop) { doc.setFont('helvetica', 'italic').setFontSize(8.5).setTextColor(70).text(doc.splitTextToSize(T(lop), R - L), L, y + 3); y += doc.splitTextToSize(T(lop), R - L).length * 4 + 2; }
  y += 3;

  // Earnings | Deductions
  const mid = L + 90; const top = y;
  doc.setFillColor(238, 241, 246).rect(L, y, R - L, 7, 'F');
  doc.setFont('helvetica', 'bold').setFontSize(9.5).setTextColor(0);
  doc.text('Earnings', L + 2, y + 4.8); doc.text('Amount', mid - 2, y + 4.8, { align: 'right' });
  doc.text('Deductions', mid + 2, y + 4.8); doc.text('Amount', R - 2, y + 4.8, { align: 'right' });
  y += 7;
  doc.setFont('helvetica', 'normal').setFontSize(9);
  m.rows.forEach(({ earning, deduction }) => {
    const e = earning ? doc.splitTextToSize(T(earning.label), 62) : [];
    const dd = deduction ? doc.splitTextToSize(T(deduction.label), 62) : [];
    if (e.length) { doc.text(e, L + 2, y + 4.4); doc.text(money(earning.amount), mid - 2, y + 4.4, { align: 'right' }); }
    if (dd.length) { doc.text(dd, mid + 2, y + 4.4); doc.text(money(deduction.amount), R - 2, y + 4.4, { align: 'right' }); }
    y += Math.max(e.length, dd.length, 1) * 4.2 + 3;
    doc.setDrawColor(225).setLineWidth(0.2).line(L, y, R, y);
  });
  doc.setFont('helvetica', 'bold').setFontSize(9.5);
  doc.text('Total Earnings', L + 2, y + 5); doc.text(money(m.grossEarnings), mid - 2, y + 5, { align: 'right' });
  doc.text('Total Deductions', mid + 2, y + 5); doc.text(money(m.totalDeductions), R - 2, y + 5, { align: 'right' });
  y += 8;
  doc.setDrawColor(60).setLineWidth(0.4).rect(L, top, R - L, y - top).line(mid, top, mid, y);

  // Net pay
  y += 6;
  doc.setFillColor(232, 245, 236).setDrawColor(60).setLineWidth(0.4).rect(L, y, R - L, 17, 'FD');
  doc.setFont('helvetica', 'bold').setFontSize(10).setTextColor(0).text('Net Salary Payable', L + 4, y + 6.5);
  doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(60).text(T(m.netInWords), L + 4, y + 12);
  doc.setFont('helvetica', 'bold').setFontSize(16).setTextColor(0).text(money(m.netPay), R - 4, y + 11, { align: 'right' });
  y += 24;

  // Stamp and signature
  put(stamp, 82, y, 28);
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(0).text(`For ${PAYSLIP_COMPANY}`, R, y + 3, { align: 'right' });
  put(sign, R - 42, y + 5, 40);
  doc.setDrawColor(60).setLineWidth(0.3).line(R - 50, y + 27, R, y + 27);
  doc.setFontSize(8.5).text('Authorised Signatory', R, y + 31, { align: 'right' });

  if (note) doc.setFontSize(8).setTextColor(110).text(T(note), 105, 287, { align: 'center' });
  return doc;
}
