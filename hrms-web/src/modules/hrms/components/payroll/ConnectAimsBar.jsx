import React, { useEffect, useRef, useState } from 'react';
import { connectAims, disconnectAims, ensureAimsAuth } from '../../services/AimsAdapter';

// Mark Paid also writes the salary into AIMS Expenses, which needs this browser signed in to AIMS.
// The admin enters the AIMS login once per device; Firebase keeps that session. Nothing is stored in the app.
export default function ConnectAimsBar({ defaultEmail = '', onSync }) {
  const [state, setState] = useState('checking'); // checking | connected | off
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [syncMsg, setSyncMsg] = useState('');
  const syncing = useRef(false); // state is async: a fast double click would start two syncs
  const [who, setWho] = useState(''); // the AIMS account this browser is signed in to

  // Copy payments made before AIMS was connected (onSync is idempotent: existing AIMS entries are left alone).
  const sync = async () => {
    if (!onSync || syncing.current) return;
    syncing.current = true;
    setBusy(true); setSyncMsg('Syncing past payments…');
    try {
      const r = await onSync();
      setSyncMsg(r?.aims === 'skipped' ? 'AIMS is not connected.' : `Synced to AIMS: ${r.written} added, ${r.existing} already there${r.skipped ? `, ${r.skipped} without a paid date` : ''}${r.failed ? `, ${r.failed} failed` : ''}.`);
    } catch (err) { setSyncMsg(`Sync failed: ${err?.message || err}`); }
    syncing.current = false; setBusy(false);
  };

  useEffect(() => {
    let live = true;
    ensureAimsAuth().then((u) => { if (!live) return; setWho(u?.email || ''); setState(u ? 'connected' : 'off'); }).catch(() => live && setState('off'));
    return () => { live = false; };
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    const user = await connectAims({ email: email.trim().toLowerCase(), password }).catch(() => null);
    setBusy(false); setPassword('');
    if (user) { setWho(user.email || ''); setState('connected'); sync(); }
    else setError('AIMS did not accept this email/password. Use your AIMS admin login.');
  };

  const disconnect = async () => { await disconnectAims().catch(() => {}); setWho(''); setSyncMsg(''); setState('off'); };

  if (state === 'checking') return null;
  if (state === 'connected') {
    return (
      <div role="status" style={{ fontSize: 12.5, color: '#047857', margin: '0 0 8px', display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        <span>✓ AIMS connected{who ? ` as ${who}` : ''}: paid salaries also go to AIMS Expenses.</span>
        {onSync && <button type="button" disabled={busy} onClick={sync} className="hrms-btn">Sync past payments</button>}
        <button type="button" disabled={busy} onClick={disconnect} className="hrms-btn">Disconnect</button>
        {syncMsg && <span>{syncMsg}</span>}
      </div>
    );
  }
  return (
    <form onSubmit={submit} role="region" aria-label="Connect AIMS"
      style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', padding: '10px 12px', margin: '0 0 12px', border: '1px solid #fcd34d', background: '#fffbeb', borderRadius: 10, fontSize: 13 }}>
      <span style={{ flex: '1 1 260px', color: '#92400e' }}>AIMS not connected: Mark Paid will not reach AIMS Expenses. Sign in to AIMS once on this device.</span>
      <input type="email" required placeholder="AIMS admin email" aria-label="AIMS email" value={email} onChange={(e) => setEmail(e.target.value)}
        style={{ flex: '1 1 200px', padding: '6px 8px', border: '1px solid #d1d5db', borderRadius: 6 }} />
      <input type="password" required placeholder="AIMS password" aria-label="AIMS password" value={password} onChange={(e) => setPassword(e.target.value)}
        autoComplete="new-password" style={{ flex: '1 1 160px', padding: '6px 8px', border: '1px solid #d1d5db', borderRadius: 6 }} />
      <button type="submit" disabled={busy} className="hrms-btn hrms-btn-primary">{busy ? 'Connecting…' : 'Connect AIMS'}</button>
      {error && <span role="alert" style={{ flexBasis: '100%', color: '#b91c1c' }}>{error}</span>}
    </form>
  );
}
