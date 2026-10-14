import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from '../../components/Toast';
import { getSafeErrorMessage } from '../../utils/errorHelpers';

export default function RegisterScreen({ onBack }) {
  const { register } = useAuth();

  const [name,       setName]       = useState('');
  const [email,      setEmail]      = useState('');
  const [password,   setPassword]   = useState('');
  const [phone,      setPhone]      = useState('');
  const [jobTitle,   setJobTitle]   = useState('');
  const [department, setDept]       = useState('');
  const [isAdmin,    setIsAdmin]    = useState(false);
  const [adminCode,  setAdminCode]  = useState('');
  const [showPw,     setShowPw]     = useState(false);
  const [showCode,   setShowCode]   = useState(false);
  const [loading,    setLoading]    = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password) {
      toast.error('Please fill in your name, email and password.');
      return;
    }
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await register({ name, email, password, phone, jobTitle, department, isAdmin, adminCode });
    } catch (err) {
      console.error(err);
      toast.error(getSafeErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={s.root}>
      <div style={s.inner}>
        <button type="button" data-testid="register-back-btn" onClick={onBack} style={s.back}>← Back</button>

        <div className="card" style={s.card}>
          <h2 style={s.title}>Create Account</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 20 }}>
            Fill in your details below
          </p>

          <form onSubmit={handleRegister}>
            <div className="input-group">
              <label className="input-label">Full Name *</label>
              <input className="input" data-testid="register-name-input" type="text" placeholder="John Doe"
                value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            <div className="input-group">
              <label className="input-label">Email *</label>
              <input className="input" data-testid="register-email-input" type="email" placeholder="you@company.com"
                value={email} onChange={(e) => setEmail(e.target.value)}
                autoCapitalize="none" autoComplete="email" />
            </div>

            <div className="input-group">
              <label className="input-label">Password *</label>
              <div style={s.pwWrap}>
                <input className="input" data-testid="register-password-input" type={showPw ? 'text' : 'password'}
                  placeholder="Min. 6 characters"
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  style={{ paddingRight: 48 }} />
                <button type="button" onClick={() => setShowPw(!showPw)} style={s.eyeBtn} tabIndex={-1}>
                  {showPw ? '👁️' : '🔒'}
                </button>
              </div>
            </div>

            <div className="input-group">
              <label className="input-label">Phone Number</label>
              <input className="input" data-testid="register-phone-input" type="tel" placeholder="+1 234 567 8900"
                value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>

            <div className="input-group">
              <label className="input-label">Job Title / Role</label>
              <input className="input" data-testid="register-jobtitle-input" type="text" placeholder="e.g. Software Engineer"
                value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
            </div>

            <div className="input-group">
              <label className="input-label">Department</label>
              <input className="input" data-testid="register-department-input" type="text" placeholder="e.g. Engineering"
                value={department} onChange={(e) => setDept(e.target.value)} />
            </div>

            {/* Admin toggle */}
            <div style={s.toggleRow}>
              <span style={s.toggleLabel}>Register as Admin</span>
              <label style={s.switch}>
                <input type="checkbox" data-testid="register-admin-checkbox" checked={isAdmin}
                  onChange={(e) => setIsAdmin(e.target.checked)}
                  style={{ display: 'none' }} />
                <span style={{ ...s.slider, ...(isAdmin ? s.sliderOn : {}) }}>
                  <span style={{ ...s.thumb, ...(isAdmin ? s.thumbOn : {}) }} />
                </span>
              </label>
            </div>

            {isAdmin && (
              <>
                <div className="input-group">
                  <label className="input-label">Admin Registration Code</label>
                  <div style={s.pwWrap}>
                    <input className="input" data-testid="register-admincode-input" type={showCode ? 'text' : 'password'}
                      placeholder="Enter admin code"
                      value={adminCode} onChange={(e) => setAdminCode(e.target.value)}
                      style={{ paddingRight: 48 }} />
                    <button type="button" onClick={() => setShowCode(!showCode)} style={s.eyeBtn} tabIndex={-1}>
                      {showCode ? '👁️' : '🔒'}
                    </button>
                  </div>
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: -8, marginBottom: 16 }}>
                  Contact your IT department for the admin registration code.
                </p>
              </>
            )}

            <button type="submit" data-testid="register-submit-btn" className="btn btn-primary btn-lg btn-full"
              disabled={loading} style={{ marginTop: 4 }}>
              {loading ? <span className="spinner" /> : 'Create Account'}
            </button>
          </form>
        </div>

        <div style={s.footer}>
          <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>Already have an account? </span>
          <button type="button" onClick={onBack} style={s.link}>Sign In</button>
        </div>
      </div>
    </div>
  );
}

const s = {
  root: {
    minHeight: '100vh',
    background: 'var(--bg)',
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'center',
    padding: 24,
    overflowY: 'auto',
  },
  inner: { width: '100%', maxWidth: 420, paddingTop: 48 },
  back: {
    background: 'none', border: 'none',
    color: 'var(--primary)', fontSize: 15, fontWeight: 600,
    cursor: 'pointer', marginBottom: 20, padding: 0,
  },
  card:  { padding: 28, marginBottom: 16 },
  title: { fontSize: 22, fontWeight: 700, marginBottom: 4 },
  pwWrap: { position: 'relative' },
  eyeBtn: {
    position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
    background: 'none', border: 'none', cursor: 'pointer', fontSize: 18,
    padding: '4px 6px',
  },
  toggleRow: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 16,
  },
  toggleLabel: { fontSize: 13, fontWeight: 600, color: 'var(--text)' },
  switch: { cursor: 'pointer', display: 'inline-flex' },
  slider: {
    width: 48, height: 28, borderRadius: 14, background: 'var(--border)',
    display: 'flex', alignItems: 'center', padding: 3,
    transition: 'background .2s',
  },
  sliderOn: { background: 'var(--primary)' },
  thumb: {
    width: 22, height: 22, borderRadius: '50%', background: '#fff',
    boxShadow: '0 1px 4px rgba(0,0,0,.2)',
    transition: 'transform .2s',
  },
  thumbOn: { transform: 'translateX(20px)' },
  footer: { display: 'flex', justifyContent: 'center', gap: 4, marginTop: 16, paddingBottom: 24 },
  link: {
    background: 'none', border: 'none',
    color: 'var(--primary)', fontSize: 14, fontWeight: 700, cursor: 'pointer',
  },
};
