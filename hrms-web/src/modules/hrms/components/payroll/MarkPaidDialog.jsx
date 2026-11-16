import React, { useState } from 'react';
import { verifyPayrollPassword } from '../../services/atsPasswordClient';
import { paymentProofProblem } from '../../services/payrollRules';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const labelCss = { display: 'block', fontSize: 12, fontWeight: 700, margin: '0 0 4px' };

// Asks the server, fails closed: only { ok: true } passes. Returns an error message, or '' when accepted.
async function passwordProblem(password) {
  try {
    const res = await verifyPayrollPassword(password);
    if (res?.ok === true) return '';
    return res?.notSet ? 'No payroll password is set. The super admin sets it in Settings > User access.' : 'Incorrect payroll password.';
  } catch (err) {
    return err?.code === 'functions/resource-exhausted' ? 'Too many wrong attempts. Try again in a few minutes.' : 'Could not verify the password. Check your connection and try again.';
  }
}

const PasswordField = ({ value, onChange }) => (
  <>
    <label style={labelCss} htmlFor="pay-password">Payroll password</label>
    <input id="pay-password" data-testid="pay-password" type="password" autoComplete="off" className="hrms-cell-input" style={{ width: '100%', boxSizing: 'border-box', marginBottom: 12 }} value={value} onChange={(e) => onChange(e.target.value)} />
  </>
);

/** Password, UPI with a compulsory screenshot or Cash, then onConfirm({ paidDate, payMethod, proofFile }). Stays open and shows why if that fails. */
export default function MarkPaidDialog({ row, netPay, today, onCancel, onConfirm, mailTo = '', maskedMailTo = '', bankText = '' }) {
  const [sendMail, setSendMail] = useState(false); // unticked: HR chooses per payment
  const [paidDate, setPaidDate] = useState(today);
  const [payMethod, setPayMethod] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [txnRef, setTxnRef] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const dateBad = !paidDate ? 'Choose the payment date.' : paidDate > today ? 'The payment date cannot be in the future.' : '';
    const bad = dateBad || paymentProofProblem(payMethod, proofFile) || (payMethod === 'Bank Transfer' && !txnRef.trim() ? 'Enter the bank reference number (UTR).' : '') || (password ? '' : 'Enter the payroll password.');
    if (bad) { setError(bad); return; }
    setBusy(true); setError('');
    try {
      const wrong = await passwordProblem(password);
      if (wrong) { setError(wrong); return; }
      await onConfirm({ paidDate, payMethod, txnRef: payMethod === 'Bank Transfer' ? txnRef : '', proofFile: payMethod === 'UPI' ? proofFile : null, sendMail: Boolean(mailTo) && sendMail });
    } catch (err) {
      setError(err?.message || 'Could not save the payment.');
    } finally { setBusy(false); }
  };

  return (
    <div className="hrms-modal-overlay" onClick={busy ? undefined : onCancel}>
      <form className="hrms-modal-content" data-testid="pay-dialog" noValidate onClick={(e) => e.stopPropagation()} onSubmit={submit} style={{ maxWidth: 420, padding: 20 }}>
        <h3 style={{ margin: '0 0 4px' }}>Mark as Paid: {row.name}</h3>
        <p className="hrms-cell-muted" style={{ margin: '0 0 10px' }}>{row.cycleWindowLabel} · Net pay <strong>{inr(netPay)}</strong></p>
        {row.cycleState === 'running' && !row.partialCycle && (
          <p data-testid="pay-running-warning" style={{ color: '#b45309', fontSize: 12, margin: '0 0 10px' }}>This cycle has not ended. Days after today are not counted.</p>
        )}
        {(row.absentDays > 0 || row.coveredDays > 0 || row.lopDays > 0) && (
          <p data-testid="pay-facts" style={{ fontSize: 12, margin: '0 0 10px' }}>
            {row.coveredDays || 0} absent day(s) taken from paid leave · {row.lopDays || 0} day(s) cut ({inr(row.lopDeduction)})
          </p>
        )}
        <label style={labelCss} htmlFor="pay-date">Payment date</label>
        <input id="pay-date" type="date" className="hrms-cell-input" max={today} value={paidDate} onChange={(e) => setPaidDate(e.target.value)} style={{ width: '100%', boxSizing: 'border-box', marginBottom: 10 }} />
        <span style={labelCss}>Paid by</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginBottom: 10, fontSize: 13 }}>
          <label><input type="radio" name="pay-mode" data-testid="pay-mode-upi" checked={payMethod === 'UPI'} onChange={() => { setPayMethod('UPI'); setError(''); }} /> UPI / Google Pay</label>
          <label><input type="radio" name="pay-mode" data-testid="pay-mode-cash" checked={payMethod === 'Cash'} onChange={() => { setPayMethod('Cash'); setError(''); }} /> Cash</label>
          <label><input type="radio" name="pay-mode" data-testid="pay-mode-bank" checked={payMethod === 'Bank Transfer'} onChange={() => { setPayMethod('Bank Transfer'); setError(''); }} /> Bank transfer</label>
        </div>
        {payMethod === 'UPI' && (
          <>
            <label style={labelCss} htmlFor="pay-proof">Payment screenshot (required)</label>
            <input id="pay-proof" data-testid="pay-proof" type="file" accept="image/jpeg,image/png,image/webp" style={{ marginBottom: 10, maxWidth: '100%' }} onChange={(e) => { setProofFile(e.target.files?.[0] || null); setError(''); }} />
          </>
        )}
        {payMethod === 'Bank Transfer' && (
          <p data-testid="pay-bank" style={{ fontSize: 12, margin: '0 0 6px', color: bankText ? 'inherit' : '#b45309' }}>{bankText ? `Pay to: ${bankText}` : 'No bank details on file. Add them in the employee profile.'}</p>
        )}
        {payMethod === 'Bank Transfer' && (
          <input data-testid="pay-ref" className="hrms-cell-input" aria-label="Bank reference number" placeholder="Bank reference number (UTR)" value={txnRef} onChange={(e) => { setTxnRef(e.target.value); setError(''); }} style={{ width: '100%', boxSizing: 'border-box', marginBottom: 10 }} />
        )}
        <label data-testid="pay-mail-label" style={{ display: 'block', fontSize: 13, margin: '0 0 10px', opacity: mailTo ? 1 : 0.6 }}>
          <input type="checkbox" data-testid="pay-mail" disabled={!mailTo} checked={mailTo ? sendMail : false} onChange={(e) => setSendMail(e.target.checked)} />{' '}
          {mailTo ? `Email payslip to ${maskedMailTo}` : 'Email payslip: no personal email on file (add it in the employee profile)'}
        </label>
        <PasswordField value={password} onChange={setPassword} />
        {error && <p role="alert" style={{ color: '#DC2626', fontSize: 12, margin: '0 0 10px' }}>{error}</p>}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button type="button" className="hrms-btn-sm btn-undo" disabled={busy} onClick={onCancel}>Cancel</button>
          <button type="submit" data-testid="pay-confirm" className="hrms-btn-sm btn-pay" disabled={busy}>{busy ? 'Saving…' : 'Confirm paid'}</button>
        </div>
      </form>
    </div>
  );
}

/** Undo payment: the same payroll password, nothing else. */
export function PayrollPasswordDialog({ title, body, onCancel, onConfirm }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try {
      const wrong = await passwordProblem(password);
      if (wrong) { setError(wrong); return; }
      await onConfirm();
    } catch (err) {
      setError(err?.message || 'Could not complete this.');
    } finally { setBusy(false); }
  };
  return (
    <div className="hrms-modal-overlay" onClick={busy ? undefined : onCancel}>
      <form className="hrms-modal-content" data-testid="pay-password-dialog" onClick={(e) => e.stopPropagation()} onSubmit={submit} style={{ maxWidth: 380, padding: 20 }}>
        <h3 style={{ margin: '0 0 8px' }}>{title}</h3>
        {body && <p className="hrms-cell-muted" style={{ margin: '0 0 10px' }}>{body}</p>}
        <PasswordField value={password} onChange={setPassword} />
        {error && <p role="alert" style={{ color: '#DC2626', fontSize: 12, margin: '0 0 10px' }}>{error}</p>}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button type="button" className="hrms-btn-sm btn-undo" disabled={busy} onClick={onCancel}>Cancel</button>
          <button type="submit" data-testid="pay-confirm" className="hrms-btn-sm btn-pay" disabled={busy}>{busy ? 'Checking…' : 'Confirm'}</button>
        </div>
      </form>
    </div>
  );
}
