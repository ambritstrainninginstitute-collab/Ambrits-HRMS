import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from '../../components/Toast';
import { getSafeErrorMessage } from '../../utils/errorHelpers';

/* ── SVG Icons ────────────────────────────────────────────── */
const IconMail = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
);

const IconLock = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
);

const IconEye = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>
);

const IconEyeOff = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/></svg>
);

const IconShieldCheck = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#004AAD" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>
);

export default function LoginScreen() {
  // Same rule as the loading screen: the HRMS address shows the HRMS logo, the attendance address keeps its own.
  const isHrms = window.location.pathname.startsWith('/hrms') || window.location.hostname.startsWith('hrms.');
  const logoSrc = isHrms ? '/ambrits_hrms_logo.png' : '/ambrits_logo.png';
  const { login, resetPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Forgot password state
  const [fpVisible, setFpVisible] = useState(false);
  const [fpEmail, setFpEmail] = useState('');
  const [fpLoading, setFpLoading] = useState(false);
  const [fpSent, setFpSent] = useState(false);

  const handleLogin = async (e) => {
    if (e) e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
    } catch (err) {
      console.error('Login error:', err.code, err.message, err);
      toast.error(`${getSafeErrorMessage(err)} (${err.code || 'unknown'})`);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    if (e) e.preventDefault();
    if (!fpEmail.trim()) {
      toast.error('Please enter your email address.');
      return;
    }
    setFpLoading(true);
    try {
      await resetPassword(fpEmail.trim());
      setFpSent(true);
    } catch (err) {
      console.error('Reset error:', err.code, err.message, err);
      toast.error(`${getSafeErrorMessage(err)} (${err.code || 'unknown'})`);
    } finally {
      setFpLoading(false);
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

        .od-login-wrapper {
          min-height: 100vh;
          width: 100vw;
          display: flex;
          background: #0C3B2A;
          font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          overflow-x: hidden;
          box-sizing: border-box;
        }

        /* ── Left Side: Brand Showcase Panel ── */
        .od-brand-panel {
          flex: 1.15;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: radial-gradient(circle at 88% 100%, rgba(181, 211, 52, 0.16), transparent 46%), linear-gradient(145deg, #0C3B2A 0%, #0A2F22 100%);
          padding: 60px 48px;
          position: relative;
          border-right: 1px solid rgba(255, 255, 255, 0.06);
          box-sizing: border-box;
        }

        .od-brand-card {
          width: 100%;
          max-width: 440px;
          background: #FFFFFF;
          border: 1px solid #D5E5DB;
          border-radius: 28px;
          padding: 52px 44px;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          box-shadow: 0 24px 50px -10px rgba(0, 0, 0, 0.4);
          box-sizing: border-box;
        }

        .od-brand-logo-img {
          width: 100%;
          max-width: 320px;
          height: auto;
          object-fit: contain;
          display: block;
        }

        .od-app-title-tag {
          font-size: 15px;
          font-weight: 800;
          color: #004AAD;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          margin-top: 22px;
          padding: 6px 20px;
          background: rgba(0, 74, 173, 0.07);
          border: 1px solid rgba(0, 74, 173, 0.18);
          border-radius: 99px;
        }

        .od-brand-tagline {
          font-size: 12px;
          font-weight: 700;
          color: #004AAD;
          letter-spacing: 2px;
          text-transform: uppercase;
          margin-top: 24px;
        }

        .od-brand-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          margin-top: 16px;
          padding: 6px 14px;
          background: #EFF6FF;
          border: 1px solid #DBEAFE;
          border-radius: 99px;
        }

        .od-brand-badge-text {
          font-size: 11px;
          font-weight: 700;
          color: #004AAD;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }

        /* ── Right Side: Clean Form Panel ── */
        .od-form-panel {
          flex: 0.85;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #FFFFFF;
          padding: 60px 48px;
          box-sizing: border-box;
        }

        .od-form-container {
          width: 100%;
          max-width: 380px;
          box-sizing: border-box;
        }

        .od-mobile-logo {
          display: none;
          margin-bottom: 28px;
          text-align: center;
        }

        .od-mobile-logo img {
          max-width: 260px;
          height: auto;
        }

        .od-form-app-name {
          font-size: 32px;
          font-weight: 800;
          color: #0F172A;
          letter-spacing: -0.6px;
          margin: 0 0 14px 0;
          line-height: 1.2;
        }

        .od-heading {
          font-size: 20px;
          font-weight: 700;
          color: #475569;
          margin: 0 0 8px 0;
        }

        .od-subheading {
          font-size: 14px;
          color: #64748B;
          margin: 0 0 32px 0;
          font-weight: 500;
        }

        .od-field {
          margin-bottom: 22px;
        }

        .od-label {
          display: block;
          font-size: 11.5px;
          font-weight: 700;
          color: #475569;
          text-transform: uppercase;
          letter-spacing: 0.6px;
          margin-bottom: 8px;
        }

        .od-input-wrap {
          display: flex;
          align-items: center;
          background: #F8FAFC;
          border: 1.5px solid #E2E8F0;
          border-radius: 12px;
          padding: 0 16px;
          height: 50px;
          transition: all 0.2s ease;
        }

        .od-input-wrap:focus-within {
          border-color: #0B7A43;
          background: #FFFFFF;
          box-shadow: 0 0 0 4px rgba(11, 122, 67, 0.14);
        }

        .od-input-wrap input {
          width: 100%;
          height: 100%;
          border: none;
          background: transparent;
          font-size: 15px;
          font-weight: 600;
          color: #0F172A;
          font-family: inherit;
          outline: none;
          padding-left: 10px;
        }

        .od-input-wrap input::placeholder {
          color: #94A3B8;
          font-weight: 400;
        }

        .od-eye-btn {
          background: none;
          border: none;
          padding: 4px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .od-row-options {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 28px;
          font-size: 13px;
        }

        .od-remember-label {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #475569;
          font-weight: 500;
          cursor: pointer;
          user-select: none;
        }

        .od-remember-label input {
          accent-color: #0B7A43;
          width: 16px;
          height: 16px;
          cursor: pointer;
        }

        .od-forgot-link {
          background: none;
          border: none;
          color: #0B6B3A;
          font-weight: 700;
          font-size: 13px;
          cursor: pointer;
          padding: 0;
        }

        .od-forgot-link:hover {
          text-decoration: underline;
        }

        .od-submit-btn {
          width: 100%;
          height: 52px;
          background: #0B7A43;
          color: #FFFFFF;
          border: none;
          border-radius: 12px;
          font-size: 16px;
          font-weight: 700;
          font-family: inherit;
          cursor: pointer;
          box-shadow: 0 4px 16px rgba(11, 122, 67, 0.28);
          transition: all 0.2s ease;
        }

        .od-submit-btn:hover:not(:disabled) {
          background: #08622F;
          box-shadow: 0 6px 20px rgba(11, 122, 67, 0.38);
        }

        .od-submit-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .od-admin-managed-note {
          margin-top: 20px;
          text-align: center;
          font-size: 12.5px;
          font-weight: 600;
          color: #64748B;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          letter-spacing: 0.2px;
        }

        /* ── Modal Overlay ── */
        .od-modal-overlay {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(15, 23, 42, 0.6);
          backdrop-filter: blur(6px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          z-index: 10000;
        }

        .od-modal-card {
          background: #FFFFFF;
          border-radius: 24px;
          padding: 32px;
          width: 100%;
          max-width: 400px;
          box-shadow: 0 24px 48px rgba(15, 23, 42, 0.18);
          border: 1px solid #E2E8F0;
        }

        .od-modal-title {
          font-size: 20px;
          font-weight: 800;
          color: #0F172A;
          margin: 0 0 6px 0;
        }

        .od-modal-sub {
          font-size: 13.5px;
          color: #64748B;
          margin-bottom: 20px;
          line-height: 1.4;
        }

        .od-modal-actions {
          display: flex;
          gap: 12px;
          margin-top: 20px;
        }

        .od-modal-cancel {
          flex: 1;
          height: 46px;
          border-radius: 12px;
          border: 1.5px solid #CBD5E1;
          background: #F8FAFC;
          color: #475569;
          font-weight: 700;
          font-size: 14px;
          font-family: inherit;
          cursor: pointer;
        }

        /* Responsive Breakpoint */
        @media (max-width: 900px) {
          .od-brand-panel {
            display: none;
          }
          .od-mobile-logo {
            display: block;
          }
          .od-form-panel {
            background: #FFFFFF;
            padding: 40px 24px;
            flex: 1;
          }
        }
      `}</style>

      <div className="od-login-wrapper pro-login-page">
        {/* Left Side: Premium Brand Panel */}
        <div className="od-brand-panel">
          <div className="od-brand-card">
            <img
              src={logoSrc}
              alt="Ambrits Training Hub"
              className="od-brand-logo-img pro-logo-badge"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = '/logo.png';
              }}
            />
          </div>
        </div>

        {/* Right Side: Sober Form Panel */}
        <div className="od-form-panel">
          <div className="od-form-container pro-login-card">
            {/* Mobile Logo */}
            <div className="od-mobile-logo">
              <img
                src={logoSrc}
                alt="Ambrits Training Hub"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = '/logo.png';
                }}
              />
            </div>

            <div className="od-form-app-name pro-app-title">
              {isHrms ? 'Ambrits HRMS' : 'Ambrits Attendance'}
            </div>
            <h1 className="od-heading">Sign In</h1>
            <p className="od-subheading pro-app-sub">Enter your credentials to access your account.</p>

            {/* Login Form */}
            <form onSubmit={handleLogin}>
              <div className="od-field pro-field">
                <label className="od-label pro-label" htmlFor="login-email">Email or Employee ID</label>
                <div className="od-input-wrap pro-input-wrap">
                  <IconMail />
                  <input
                    id="login-email"
                    data-testid="login-email-input"
                    placeholder="you@ambrits.com or Employee ID / Name"
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoCapitalize="none"
                    autoComplete="username"
                  />
                </div>
              </div>

              <div className="od-field pro-field">
                <label className="od-label pro-label" htmlFor="login-password">Password</label>
                <div className="od-input-wrap pro-input-wrap">
                  <IconLock />
                  <input
                    id="login-password"
                    data-testid="login-password-input"
                    placeholder="••••••••"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    data-testid="toggle-password-btn"
                    className="od-eye-btn pro-eye-btn toggle-password"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <IconEyeOff /> : <IconEye />}
                  </button>
                </div>
              </div>

              <div className="od-row-options">
                <label className="od-remember-label">
                  <input type="checkbox" defaultChecked />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  data-testid="forgot-password-link"
                  className="od-forgot-link pro-forgot-link"
                  onClick={() => {
                    setFpEmail(email.trim());
                    setFpSent(false);
                    setFpVisible(true);
                  }}
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                data-testid="login-submit-btn"
                className="od-submit-btn pro-btn-submit"
                disabled={loading}
              >
                {loading ? 'Signing in…' : 'Sign In'}
              </button>

              <div className="od-admin-managed-note pro-admin-note">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <span>All accounts are managed by admin</span>
              </div>
            </form>
          </div>
        </div>

        {/* Forgot Password Modal */}
        {fpVisible && (
          <div className="od-modal-overlay pro-modal-overlay" onClick={() => setFpVisible(false)}>
            <div className="od-modal-card pro-modal-sheet" data-testid="forgot-password-modal" role="dialog" onClick={(e) => e.stopPropagation()}>
              <h3 className="od-modal-title pro-modal-title">Reset Password</h3>
              <p className="od-modal-sub pro-modal-sub">
                Enter your registered email address to receive password reset instructions.
              </p>

              {fpSent ? (
                <div style={{ textAlign: 'center', padding: '12px 0' }}>
                  <p style={{ color: '#059669', fontWeight: '700', marginBottom: 16 }}>
                    ✅ Password reset email sent! Check your inbox.
                  </p>
                  <button
                    className="od-submit-btn pro-btn-submit"
                    data-testid="forgot-password-back-btn"
                    onClick={() => setFpVisible(false)}
                  >
                    Back to Sign In
                  </button>
                </div>
              ) : (
                <form onSubmit={handleResetPassword}>
                  <div className="od-field pro-field">
                    <label className="od-label pro-label" htmlFor="fp-email">Work Email</label>
                    <div className="od-input-wrap pro-input-wrap">
                      <IconMail />
                      <input
                        id="fp-email"
                        data-testid="forgot-password-email-input"
                        placeholder="you@ambrits.com"
                        type="email"
                        value={fpEmail}
                        onChange={(e) => setFpEmail(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="od-modal-actions pro-modal-actions">
                    <button
                      type="button"
                      data-testid="forgot-password-cancel-btn"
                      className="od-modal-cancel pro-modal-cancel"
                      onClick={() => setFpVisible(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      data-testid="forgot-password-submit-btn"
                      className="od-submit-btn pro-btn-submit"
                      style={{ flex: 1.2, height: '46px' }}
                      disabled={fpLoading}
                    >
                      {fpLoading ? 'Sending…' : 'Send Link'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
