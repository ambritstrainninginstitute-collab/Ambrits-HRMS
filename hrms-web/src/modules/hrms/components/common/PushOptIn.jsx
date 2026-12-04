// "Turn on alerts" for this phone: punches and leave requests (admins), leave decisions and HR notices (staff).
// iPhone shows the permission prompt only from a tap, so this is a button, never automatic. Once allowed, each visit
// refreshes this phone's token quietly. Opening the app clears the red number on the home-screen icon.
import React, { useEffect, useState } from 'react';
import NotificationService from '../../../../services/NotificationService';

const DISMISSED_AT = 'pushOptInDismissedAt';
const ASK_AGAIN_MS = 7 * 24 * 3600 * 1000;
const supported = () => 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
const clearBadge = () => { try { navigator.clearAppBadge?.().catch(() => {}); } catch { /* unsupported */ } };

export default function PushOptIn({ uid }) {
  const [ask, setAsk] = useState(false);

  useEffect(() => {
    if (!uid || !supported()) return undefined;
    clearBadge();
    const onVisible = () => { if (document.visibilityState === 'visible') clearBadge(); };
    document.addEventListener('visibilitychange', onVisible);
    if (Notification.permission === 'granted') NotificationService.init(uid);
    else if (Notification.permission === 'default') {
      let dismissedAt = 0;
      try { dismissedAt = Number(localStorage.getItem(DISMISSED_AT)) || 0; } catch { /* private mode: ask */ }
      setAsk(Date.now() - dismissedAt > ASK_AGAIN_MS);
    }
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [uid]);

  if (!ask) return null;

  const turnOn = async () => {
    setAsk(false);
    const permission = await Notification.requestPermission(); // first thing in the tap: iPhone refuses it otherwise
    if (permission === 'granted') NotificationService.init(uid);
  };
  const later = () => {
    setAsk(false);
    try { localStorage.setItem(DISMISSED_AT, String(Date.now())); } catch { /* asks again next visit */ }
  };

  return (
    <div className="hrms-push-optin" role="region" aria-label="Phone alerts" data-testid="push-optin">
      <span>Get alerts on this phone for attendance, leave and HR updates.</span>
      <div className="hrms-push-optin-actions">
        <button type="button" className="hrms-btn-sm btn-print" onClick={later}>Not now</button>
        <button type="button" className="hrms-btn-sm btn-primary" onClick={turnOn}>Turn on</button>
      </div>
    </div>
  );
}
