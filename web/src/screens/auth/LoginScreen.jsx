import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from '../../components/Toast';
import RegisterScreen from './RegisterScreen';

import { getSafeErrorMessage } from '../../utils/errorHelpers';

export default function LoginScreen() {
  const { login, resetPassword } = useAuth();

  const [showRegister, setShowRegister] = useState(false);
  const [email,        setEmail]        = useState('');
  const [password,     setPassword]     = useState('');
  const [showPw,       setShowPw]       = useState(false);
  const [loading,      setLoading]      = useState(false);

  // Forgot password
  const [fpOpen,    setFpOpen]    = useState(false);
  const [fpEmail,   setFpEmail]   = useState('');
  const [fpLoading, setFpLoading] = useState(false);
  const [fpSent,    setFpSent]    = useState(false);

  if (showRegister) {
    return <RegisterScreen onBack={() => setShowRegister(false)} />;
  }

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      console.error(err);
      toast.error(getSafeErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (!fpEmail.trim()) { toast.error('Enter your email address.'); return; }
    setFpLoading(true);
    try {
      await resetPassword(fpEmail);
      setFpSent(true);
    } catch (err) {
      console.error(err);
      toast.error(getSafeErrorMessage(err));
    } finally {
      setFpLoading(false);
    }
  };

  return (
    <div style={s.root}>
      <div style={s.inner}>
        {/* Header */}
        <div style={s.header}>
          <div style={s.logoBox}>
            <img 
              src="/logo.jpeg" 
              alt="Ambrits Logo" 
              style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 12 }}
              onError={(e) => e.target.style.display = 'none'}
            />
          </div>
          <h1 style={s.appName}>Ambrits Attendance</h1>
          <p style={s.tagline}>Track presence. Effortlessly.</p>
        </div>

        {/* Card */}
        <div className="card" style={s.card}>
          <h2 style={s.title}>Welcome back</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 24 }}>Sign in to your account</p>

          <form onSubmit={handleLogin}>
            <div className="input-group">
              <label className="input-label">Email</label>
              <input
                className="input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>

            <div className="input-group">
              <label className="input-label">Password</label>
              <div style={s.pwWrap}>
                <input
                  className="input"
                  type={showPw ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ paddingRight: 48 }}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  style={s.eyeBtn}
                  tabIndex={-1}
                >
                  {showPw ? '👁️' : '🔒'}
                </button>
              </div>
            </div>

            <div style={{ textAlign: 'right', marginTop: -8, marginBottom: 20 }}>
              <button
                type="button"
                onClick={() => { setFpEmail(email.trim()); setFpSent(false); setFpOpen(true); }}
                style={s.forgotLink}
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg btn-full"
              disabled={loading}
            >
              {loading ? <span className="spinner" /> : 'Sign In'}
            </button>
          </form>
        </div>

        {/* Notice note — no public registration */}
        <div style={s.infoBox}>
          <span style={{ fontSize: 18 }}>🔒</span>
          <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.4, textAlign: 'left' }}>
            Account registration is managed by your administrator.
          </span>
        </div>
      </div>

      {/* Forgot password modal */}
      {fpOpen && (
        <div className="modal-overlay modal-center" onClick={() => setFpOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <div style={{ fontSize: 40 }}>🔑</div>
            </div>

            {!fpSent ? (
              <form onSubmit={handleReset}>
                <h3 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8, textAlign: 'center' }}>Reset Password</h3>
                <p style={{ fontSize: 14, color: 'var(--text-secondary)', textAlign: 'center', marginBottom: 24 }}>
                  Enter the email linked to your account and we'll send a reset link.
                </p>
                <div className="input-group">
                  <label className="input-label">Email Address</label>
                  <input
                    className="input"
                    type="email"
                    placeholder="you@example.com"
                    value={fpEmail}
                    onChange={(e) => setFpEmail(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={fpLoading}>
                  {fpLoading ? <span className="spinner" /> : 'Send Reset Link'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-full"
                  style={{ marginTop: 12 }}
                  onClick={() => setFpOpen(false)}
                >
                  Cancel
                </button>
              </form>
            ) : (
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 44, marginBottom: 8 }}>✅</div>
                <h3 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>Email Sent!</h3>
                <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 24 }}>
                  A password reset link has been sent to <strong>{fpEmail}</strong>.
                  Check your inbox and spam folder.
                </p>
                <button className="btn btn-primary btn-lg btn-full" onClick={() => setFpOpen(false)}>
                  Back to Sign In
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  root: {
    minHeight: '100vh',
    background: '#F0F4FA',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    overflowY: 'auto',
  },
  inner: { width: '100%', maxWidth: 420 },
  header: { textAlign: 'center', marginBottom: 32 },
  logoBox: {
    width: 80, height: 80, borderRadius: 16,
    background: '#fff',
    display: 'inline-flex',
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16,
    padding: 8,
    boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
    border: '1px solid var(--border)',
  },
  appName: { fontSize: 24, fontWeight: 800, marginBottom: 4 },
  tagline: { fontSize: 14, color: 'var(--text-secondary)' },
  card: { padding: 28, marginBottom: 16 },
  title: { fontSize: 20, fontWeight: 700, marginBottom: 4 },
  pwWrap: { position: 'relative' },
  eyeBtn: {
    position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
    background: 'none', border: 'none', cursor: 'pointer', fontSize: 18,
    padding: '4px 6px',
  },
  forgotLink: {
    background: 'none', border: 'none',
    color: 'var(--primary)', fontSize: 13, fontWeight: 600,
    cursor: 'pointer',
  },
  infoBox: {
    display: 'flex', gap: 10, alignItems: 'center',
    background: 'var(--info-light)', borderRadius: 12,
    padding: '14px 16px',
  },
};
