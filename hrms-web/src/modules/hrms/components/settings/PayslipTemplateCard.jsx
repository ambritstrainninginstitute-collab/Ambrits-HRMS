import React, { useEffect, useRef, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { firestore } from '../../../../config/firebase';
import { toast } from '../../../../components/Toast';
import { DEFAULT_PAYSLIP_TEMPLATE, PAYSLIP_TOKENS, fillTemplate } from '../../services/hrMailClient';
import { buildPayslipPdf } from '../payroll/payslipPdf';

// HR-editable payslip email (hrms_settings/payslip_email_template). The {words} are filled in the browser when a payslip is
// emailed; the payslip goes as a PDF attachment unless HR switches that off.
const SAMPLE_VARS = { name: 'Safa Mahveen', month: 'October 2026', period: '10 Oct 2026 – 9 Nov 2026', net: '37,000', gross: '37,000', paidOn: '10-11-2026', mode: 'UPI', ref: 'TXN-20261110-03' };
const SAMPLE_PAYSLIP = {
  name: 'Safa Mahveen', employeeId: 'AMB-003', designation: 'Trainer', department: 'Academic Faculty', workingDays: 26, daysPresent: 25, absentDays: 1,
  lopDays: 0, bankName: 'Sample Bank', bankAccount: '50100123456789', ifsc: 'SAMP0001234', paidDate: '2026-11-10', payMethod: 'UPI', txnId: 'TXN-20261110-03',
  cycleWindowLabel: '10 Oct 2026 – 9 Nov 2026', baseSalary: 35000, customIncentive: 2000, netPay: 37000,
};

export default function PayslipTemplateCard({ embedded = false }) {
  const [t, setT] = useState(DEFAULT_PAYSLIP_TEMPLATE);
  const [busy, setBusy] = useState('');
  const bodyRef = useRef(null);
  useEffect(() => { getDoc(doc(firestore, 'hrms_settings', 'payslip_email_template')).then((s) => { if (s.exists() && s.data().body) setT({ ...DEFAULT_PAYSLIP_TEMPLATE, ...s.data() }); }).catch(() => {}); }, []);

  const insert = (k) => { // at the cursor in the message box (at the end if it was never clicked)
    const at = Number.isInteger(bodyRef.current?.selectionStart) ? bodyRef.current.selectionStart : t.body.length;
    setT({ ...t, body: `${t.body.slice(0, at)}{${k}}${t.body.slice(at)}` });
  };
  const save = () => setDoc(doc(firestore, 'hrms_settings', 'payslip_email_template'), { subject: t.subject, body: t.body, attachPdf: t.attachPdf !== false, pdfNote: t.pdfNote || '' })
    .then(() => toast.success('Saved', 'Payslip email updated.')).catch((e) => toast.error('Not saved', e?.message || 'Try again.'));
  const previewPdf = async () => {
    setBusy('pdf');
    try { const pdf = await buildPayslipPdf(SAMPLE_PAYSLIP, { note: t.pdfNote || undefined }); window.open(URL.createObjectURL(pdf.output('blob')), '_blank'); }
    catch (e) { toast.error('Could not make the PDF', e?.message || 'Try again.'); } finally { setBusy(''); }
  };
  const step = { fontSize: 12, fontWeight: 700, color: '#64748B', margin: '14px 0 6px' };

  return (
    <div className="hrms-card" data-testid="payslip-template-card" style={embedded ? { border: 'none', boxShadow: 'none', padding: 0, background: 'transparent' } : undefined}>
      {!embedded && <h3 className="hrms-card-title">Payslip email</h3>}
      <p className="hrms-card-desc">What the employee receives when you email a payslip. The payslip itself is attached as a PDF.</p>

      <div style={step}>1. Subject (the title of the email)</div>
      <input className="hrms-cell-input" aria-label="Payslip email subject" style={{ width: '100%', boxSizing: 'border-box' }} value={t.subject} onChange={(e) => setT({ ...t, subject: e.target.value })} />

      <div style={step}>2. Message</div>
      <div style={{ fontSize: 12, color: '#64748B', margin: '0 0 6px' }}>Add details that fill in by themselves (click one to put it where your cursor is):</div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
        {PAYSLIP_TOKENS.map(([k, label]) => (
          <button key={k} type="button" onClick={() => insert(k)} title={`Adds {${k}}`}
            style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', color: '#166534', borderRadius: 999, fontSize: 12, padding: '4px 10px', cursor: 'pointer', fontWeight: 600 }}>+ {label}</button>
        ))}
      </div>


      <textarea ref={bodyRef} className="hrms-cell-input" aria-label="Payslip email body" rows={9} style={{ width: '100%', boxSizing: 'border-box', lineHeight: 1.6, fontFamily: 'inherit', fontSize: 14 }}
        value={t.body} onChange={(e) => setT({ ...t, body: e.target.value })} />

      <div style={step}>3. The PDF</div>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}>
        <input type="checkbox" data-testid="attach-pdf" checked={t.attachPdf !== false} onChange={(e) => setT({ ...t, attachPdf: e.target.checked })} />
        Attach the payslip as a PDF
      </label>
      {t.attachPdf !== false && (
        <div style={{ marginTop: 8 }}>
          <div style={{ fontSize: 13, color: '#334155', marginBottom: 4 }}>Line at the bottom of the PDF</div>
          <input className="hrms-cell-input" aria-label="Line at the bottom of the PDF" style={{ width: '100%', boxSizing: 'border-box' }} value={t.pdfNote || ''} onChange={(e) => setT({ ...t, pdfNote: e.target.value })} />
        </div>
      )}

      <div style={step}>4. Check how it will look</div>
      <div style={{ border: '1px solid #E2E8F0', borderRadius: 10, overflow: 'hidden' }} data-testid="payslip-email-preview">
        <div style={{ background: '#F8FAFC', padding: '8px 12px', fontSize: 13, borderBottom: '1px solid #E2E8F0' }}><strong>{fillTemplate(t.subject, SAMPLE_VARS)}</strong></div>
        <div style={{ padding: 12, fontSize: 13, color: '#334155', whiteSpace: 'pre-wrap', lineHeight: 1.6, background: '#fff' }}>{fillTemplate(t.body, SAMPLE_VARS)}</div>
        {t.attachPdf !== false && <div style={{ padding: '8px 12px', fontSize: 12, color: '#475569', borderTop: '1px solid #E2E8F0', background: '#F8FAFC' }}>📎 Payslip_Safa_Mahveen_2026-10.pdf</div>}
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
        <button type="button" className="hrms-btn-sm btn-pay" style={{ minHeight: 40 }} onClick={save}>Save changes</button>
        {t.attachPdf !== false && <button type="button" className="hrms-btn-sm btn-print" style={{ minHeight: 40 }} disabled={busy === 'pdf'} onClick={previewPdf}>{busy === 'pdf' ? 'Making the PDF…' : 'Preview the PDF'}</button>}
        <button type="button" className="hrms-btn-sm btn-undo" style={{ minHeight: 40 }} onClick={() => setT(DEFAULT_PAYSLIP_TEMPLATE)}>Restore the original wording</button>
      </div>
    </div>
  );
}
