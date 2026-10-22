import React from 'react';

/** Persistent "Email not sent - Resend" chips for ATS stage emails that failed. Disappear when the parent clears the entry. */
export default function FailedMailBar({ items, onResend }) {
  const list = Object.entries(items || {});
  if (!list.length) return null;
  return (
    <div data-testid="failed-mail-bar" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '8px 0' }}>
      {list.map(([key, it]) => (
        <span key={key} role="alert" style={{ display: 'inline-flex', gap: 8, alignItems: 'center', padding: '4px 10px', borderRadius: 999, background: '#fee2e2', color: '#991b1b', fontSize: 13 }}>
          Email not sent to {it.candidate?.name || 'candidate'} ({it.stageKey})
          <button type="button" className="hrms-btn-sm btn-pay" data-testid={`resend-${key}`} onClick={() => onResend(key)}>Resend</button>
        </span>
      ))}
    </div>
  );
}
