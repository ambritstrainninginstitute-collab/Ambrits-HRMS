// One-click login from AIMS. AIMS sends the trainer to /hrms/sso?code=<one-time code>; the server (/api/aims-sso ->
// functions-alerts/aimsSso.js) checks the code with AIMS and answers with a login token for the HRMS login HR linked.
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithCustomToken } from 'firebase/auth';
import { auth } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { embedTab } from '../../modules/hrms/embed';

// Taken out of the address bar as soon as this file loads, so it is never kept in history, bookmarks or a Referer.
let EMBED_TO = ''; // the one screen AIMS asked for (ess, leaves, my_expenses)
const CODE = (() => {
  if (window.location.pathname !== '/hrms/sso') return null;
  const q = new URLSearchParams(window.location.search);
  window.history.replaceState(null, '', '/hrms/sso');
  if (q.get('embed') === '1') try { sessionStorage.setItem('hrmsEmbed', '1'); } catch {} // opened inside AIMS
  EMBED_TO = q.get('embed') === '1' ? embedTab(q.get('to')) : '';
  return q.get('code');
})();

// The code works once: React's double effect in dev (or a re-render) must not spend it twice.
let attempt;
const signIn = () => (attempt ||= (async () => {
  // public/aims-sso-start.js already sent the code before this bundle loaded (an old cached page did not: send it here).
  const early = window.__aimsSso;
  if (!early && !CODE) throw new Error('This sign-in link is not valid. Please go back to AIMS and click HR Management again.');
  const res = early ? await early : await fetch('/api/aims-sso', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: CODE }) })
    .then(async (r) => ({ ok: r.ok, body: await r.json().catch(() => null) }), () => null);
  const body = res?.body;
  if (!res?.ok || !body?.token) throw new Error(body?.message || 'Could not reach HRMS. Please go back to AIMS and try again.');
  try { localStorage.setItem('ambrits_last_active', String(Date.now())); } catch {} // a stale value would sign them straight out
  await auth.authStateReady();
  // Already signed in here as this same person (the server just checked the code): skip Google's two sign-in calls.
  if (body.uid && auth.currentUser?.uid === body.uid) return;
  await signInWithCustomToken(auth, body.token);
})());
if (window.__aimsSso || CODE) signIn().catch(() => {}); // start now; the screen below shows the result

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
    if (profile?.id === auth.currentUser?.uid) { navigate(EMBED_TO ? `/hrms/portal/${EMBED_TO}` : '/hrms', { replace: true }); return; }
    const t = setTimeout(() => window.location.replace(EMBED_TO ? `/hrms/portal/${EMBED_TO}` : '/hrms'), 5000); // profile slow to arrive: the old full reload
    return () => clearTimeout(t);
  }, [signedIn, profile, navigate]);

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: 16, background: '#FFFFFF', padding: 16, textAlign: 'center' }}>
      {error ? (
        <>
          <p role="alert" style={{ maxWidth: 420, color: '#374151', margin: 0 }}>{error}</p>
          <a href="/login" style={{ color: '#1E3A5C', fontWeight: 600 }}>Sign in with email and password instead</a>
        </>
      ) : (
        <>
          <span role="status" aria-label="Signing you in" className="spinner spinner-dark" style={{ width: 44, height: 44 }} />
        </>
      )}
    </div>
  );
}
