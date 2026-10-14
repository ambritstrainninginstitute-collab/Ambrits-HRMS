import React, { useState } from 'react';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../../../../config/firebase';
import HrmsIcon from '../common/HrmsIcon';
import { toast } from '../../../../components/Toast';
import { findLoginUid } from '../../services/loginAccountSync';
import { isEmail } from '../../services/hrMailClient';

// Admin-only "Login & password" card in the employee profile.
// Login email = the sign-in name (e.g. alhannan@ambrits.com); it is not a real mailbox, HR mail goes to the personal email.
// Both changes run through admin-checked cloud functions (updateEmployeeEmail, resetEmployeePassword), so only an admin
// can do them; employees with a system email are told by the login screen to ask the admin.
export const passwordProblem = (pw, confirm) => {
  if (pw.length < 6) return 'Use at least 6 characters.';
  if (pw !== confirm) return 'The two passwords do not match.';
  return '';
};

export default function LoginAccess({ employee, onLoginEmailChanged }) {
  const [mode, setMode] = useState(''); // '' | 'email' | 'password'
  const [email, setEmail] = useState(employee.email || '');
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  const close = () => { setMode(''); setPw(''); setConfirm(''); setShow(false); setEmail(employee.email || ''); };

  const run = async (fn) => {
    setBusy(true);
    try {
      const uid = await findLoginUid(employee);
      if (!uid) { toast.error('No Login Yet', `${employee.name} has no login account yet. It is created on their first scan, or when added as work-from-home.`); return; }
      await fn(uid);
      close();
    } catch (err) {
      toast.error('Not Saved', err?.message || 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const saveEmail = () => run(async (uid) => {
    const next = email.trim().toLowerCase();
    await httpsCallable(functions, 'updateEmployeeEmail')({ employeeUid: uid, newEmail: next });
    onLoginEmailChanged?.(next);
    toast.success('Login Email Changed', `${employee.name} now signs in with ${next}.`);
  });

  const savePassword = () => run(async (uid) => {
    await httpsCallable(functions, 'resetEmployeePassword')({ targetUserId: uid, newPassword: pw });
    toast.success('Password Set', `Share the new password with ${employee.name}. The old one no longer works.`);
  });

  const pwError = pw || confirm ? passwordProblem(pw, confirm) : '';
  const emailBad = email.trim() && !isEmail(email);

  return (
    <section className="hrms-profile-card hrms-login-card" data-testid="login-access">
      <h4><HrmsIcon name="shieldCheck" size={15} /> Login &amp; password</h4>
      <p className="hrms-login-note">Only admins can see or change this. Offer letters and HR mail go to the personal email, never to the login email.</p>

      <div className="hrms-login-row">
        <div className="hrms-login-value">
          <span className="hrms-profile-label"><HrmsIcon name="mail" size={12} /> Login email</span>
          <span className="hrms-profile-value" data-testid="login-email">{employee.email || '— not set —'}</span>
        </div>
        <div className="hrms-login-actions">
          <button type="button" className="hrms-btn-sm btn-undo" data-testid="login-edit-email" disabled={busy} onClick={() => setMode(mode === 'email' ? '' : 'email')}>
            <HrmsIcon name="edit" size={13} /> Change login email
          </button>
          <button type="button" className="hrms-btn-sm btn-pay" data-testid="login-set-password" disabled={busy} onClick={() => setMode(mode === 'password' ? '' : 'password')}>
            <HrmsIcon name="shieldCheck" size={13} /> Set password
          </button>
        </div>
      </div>

      {mode === 'email' && (
        <div className="hrms-login-form">
          <label>New login email
            <input type="email" inputMode="email" autoComplete="off" className="hrms-cell-input" data-testid="login-email-input"
              placeholder="name@ambrits.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          {emailBad && <small className="hrms-login-error">Enter a full email, like name@ambrits.com.</small>}
          <div className="hrms-login-buttons">
            <button type="button" className="hrms-btn-sm btn-undo" onClick={close} disabled={busy}>Cancel</button>
            <button type="button" className="hrms-btn-sm btn-pay" data-testid="login-email-save" onClick={saveEmail}
              disabled={busy || !isEmail(email) || email.trim().toLowerCase() === (employee.email || '').toLowerCase()}>
              {busy ? 'Saving…' : 'Save login email'}
            </button>
          </div>
        </div>
      )}

      {mode === 'password' && (
        <div className="hrms-login-form">
          <label>New password
            <input type={show ? 'text' : 'password'} autoComplete="new-password" className="hrms-cell-input" data-testid="login-pw"
              value={pw} onChange={(e) => setPw(e.target.value)} />
          </label>
          <label>Type it again
            <input type={show ? 'text' : 'password'} autoComplete="new-password" className="hrms-cell-input" data-testid="login-pw2"
              value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </label>
          <label className="hrms-login-show">
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show password
          </label>
          {pwError && <small className="hrms-login-error">{pwError}</small>}
          <div className="hrms-login-buttons">
            <button type="button" className="hrms-btn-sm btn-undo" onClick={close} disabled={busy}>Cancel</button>
            <button type="button" className="hrms-btn-sm btn-pay" data-testid="login-pw-save" onClick={savePassword}
              disabled={busy || !!passwordProblem(pw, confirm)}>
              {busy ? 'Saving…' : 'Save password'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
