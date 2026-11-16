import React, { useEffect, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { firestore } from '../../../../config/firebase';
import { toast } from '../../../../components/Toast';
import { DEFAULT_PAYSLIP_TEMPLATE } from '../../services/hrMailClient';

// HR-editable payslip email (hrms_settings/payslip_email_template). Placeholders are filled in the browser when HR ticks "Email payslip".
export default function PayslipTemplateCard() {
  const [t, setT] = useState(DEFAULT_PAYSLIP_TEMPLATE);
  useEffect(() => { getDoc(doc(firestore, 'hrms_settings', 'payslip_email_template')).then((s) => { if (s.exists() && s.data().body) setT(s.data()); }).catch(() => {}); }, []);
  const save = () => setDoc(doc(firestore, 'hrms_settings', 'payslip_email_template'), { subject: t.subject, body: t.body })
    .then(() => toast.success('Saved', 'Payslip email template updated.')).catch((e) => toast.error('Not saved', e?.message || 'Try again.'));
  return (
    <div className="hrms-card" data-testid="payslip-template-card">
      <h3 className="hrms-card-title">Payslip email template</h3>
      <p className="hrms-card-desc">Placeholders: {'{name} {month} {net} {gross} {paidOn} {mode} {ref}'}</p>
      <input className="hrms-cell-input" aria-label="Payslip email subject" style={{ width: '100%', boxSizing: 'border-box', marginBottom: 8 }} value={t.subject} onChange={(e) => setT({ ...t, subject: e.target.value })} />
      <textarea className="hrms-cell-input" aria-label="Payslip email body" rows={9} style={{ width: '100%', boxSizing: 'border-box', marginBottom: 8 }} value={t.body} onChange={(e) => setT({ ...t, body: e.target.value })} />
      <button type="button" className="hrms-btn-sm btn-pay" onClick={save}>Save template</button>{' '}
      <button type="button" className="hrms-btn-sm btn-undo" onClick={() => setT(DEFAULT_PAYSLIP_TEMPLATE)}>Reset to default</button>
    </div>
  );
}
