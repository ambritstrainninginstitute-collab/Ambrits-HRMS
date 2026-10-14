/**
 * InstallPrompt
 *
 * Shows an "Add to Home Screen" banner when the browser fires
 * the beforeinstallprompt event (Android Chrome).
 *
 * On iOS, shows a manual instruction banner since iOS Safari does not
 * support the beforeinstallprompt event — users must use the Share sheet.
 *
 * Push notifications on iOS ONLY work when the PWA is installed to the
 * home screen, so this prompt is important for that feature.
 */
import React, { useState, useEffect } from 'react';

const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) &&
  !(window.navigator.standalone);   // already installed = standalone

const isInStandaloneMode = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  window.navigator.standalone === true;

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showIOS,        setShowIOS]        = useState(false);
  const [dismissed,      setDismissed]      = useState(false);

  useEffect(() => {
    if (isInStandaloneMode() || dismissed) return;

    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);

    // Show iOS banner after a short delay
    if (isIOS()) {
      const timer = setTimeout(() => setShowIOS(true), 3000);
      return () => { window.removeEventListener('beforeinstallprompt', handler); clearTimeout(timer); };
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, [dismissed]);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') setDeferredPrompt(null);
    setDismissed(true);
  };

  if (dismissed || isInStandaloneMode()) return null;

  // iOS instructions
  if (showIOS) {
    return (
      <div className="install-banner">
        <span style={{ fontSize: 28 }}>📲</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 14 }}>Install Attendance App</div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
            Tap <strong>Share</strong> → <strong>Add to Home Screen</strong> to enable push notifications on iOS.
          </div>
        </div>
        <button
          className="btn btn-ghost"
          onClick={() => setDismissed(true)}
          style={{ padding: '6px 10px', fontSize: 13 }}
        >
          ✕
        </button>
      </div>
    );
  }

  // Android Chrome / Desktop
  if (deferredPrompt) {
    return (
      <div className="install-banner">
        <span style={{ fontSize: 28 }}>📲</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 14 }}>Install Attendance App</div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
            Install for offline access and push notifications.
          </div>
        </div>
        <button className="btn btn-primary" onClick={handleInstall} style={{ padding: '8px 14px', fontSize: 13 }}>
          Install
        </button>
        <button className="btn btn-ghost" onClick={() => setDismissed(true)} style={{ padding: '6px 10px', fontSize: 13 }}>
          ✕
        </button>
      </div>
    );
  }

  return null;
}
