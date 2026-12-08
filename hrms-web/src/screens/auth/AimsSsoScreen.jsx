// One-click login from AIMS. AIMS sends the trainer to /hrms/sso?code=<one-time code>; the server (/api/aims-sso ->
// functions-alerts/aimsSso.js) checks the code with AIMS and answers with a login token for the HRMS login HR linked.
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithCustomToken } from 'firebase/auth';
import { auth } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';

// Taken out of the address bar as soon as this file loads, so it is never kept in history, bookmarks or a Referer.
const CODE = (() => {
  if (window.location.pathname !== '/hrms/sso') return null;
  const code = new URLSearchParams(window.location.search).get('code');
  window.history.replaceState(null, '', '/hrms/sso');
  return code;
})();

// The code works once: React's double effect in dev (or a re-render) must not spend it twice.
let attempt;
const signIn = () => (attempt ||= (async () => {
  if (!CODE) throw new Error('This sign-in link is not valid. Please go back to AIMS and click HR Management again.');
  const r = await fetch('/api/aims-sso', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: CODE }) })
    .catch(() => null);
  const body = r && await r.json().catch(() => null);
  if (!r || !r.ok || !body?.token) throw new Error(body?.message || 'Could not reach HRMS. Please go back to AIMS and try again.');
  try { localStorage.setItem('ambrits_last_active', String(Date.now())); } catch {} // a stale value would sign them straight out
  await signInWithCustomToken(auth, body.token);
})());

export default function AimsSsoScreen() {
  const [error, setError] = useState('');
  const [signedIn, setSignedIn] = useState(false);
  const { profile } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    import('../../modules/hrms/HrmsPortal').catch(() => {}); // fetch the portal while the server checks the code
    signIn().then(() => setSignedIn(true), (e) => setError(e.message || 'Sign-in failed.'));
  }, []);
  // Straight into HRMS once this login's own profile is loaded, without loading the whole site again.
  useEffect(() => {
    if (!signedIn) return;
    if (profile?.id === auth.currentUser?.uid) { navigate('/hrms', { replace: true }); return; }
    const t = setTimeout(() => window.location.replace('/hrms'), 5000); // profile slow to arrive: the old full reload
    return () => clearTimeout(t);
  }, [signedIn, profile, navigate]);

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: 16, background: '#FFFFFF', padding: 16, textAlign: 'center' }}>
      <img src="/ambrits_hrms_logo_tight.png" alt="Ambrits HRMS" style={{ width: 'min(260px, 70vw)', height: 'auto' }} />
      {error ? (
        <>
          <p role="alert" style={{ maxWidth: 420, color: '#374151', margin: 0 }}>{error}</p>
          <a href="/login" style={{ color: '#1E3A5C', fontWeight: 600 }}>Sign in with email and password instead</a>
        </>
      ) : (
        <>
          <span className="spinner spinner-dark" style={{ width: 28, height: 28 }} />
          <p style={{ color: '#6b7280', margin: 0 }}>Signing you in from AIMS…</p>
        </>
      )}
    </div>
  );
}
