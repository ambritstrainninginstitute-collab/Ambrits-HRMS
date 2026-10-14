import React, { useState, useEffect, useCallback } from 'react';
import { onMessage } from 'firebase/messaging';
import { getMessagingInstance } from '../config/firebase';
import './Toast.css';

let _addToast = null;

export const toast = {
  show:    (title, body, type = 'default') => _addToast?.({ title, body, type }),
  success: (msgOrTitle, body = '') => _addToast?.(typeof msgOrTitle === 'object' ? msgOrTitle : { title: body ? msgOrTitle : 'Success', body: body || msgOrTitle, type: 'success' }),
  error:   (msgOrTitle, body = '') => _addToast?.(typeof msgOrTitle === 'object' ? msgOrTitle : { title: body ? msgOrTitle : 'Error', body: body || msgOrTitle, type: 'error' }),
  info:    (msgOrTitle, body = '') => _addToast?.(typeof msgOrTitle === 'object' ? msgOrTitle : { title: body ? msgOrTitle : 'Notice', body: body || msgOrTitle, type: 'info' }),
  warning: (msgOrTitle, body = '') => _addToast?.(typeof msgOrTitle === 'object' ? msgOrTitle : { title: body ? msgOrTitle : 'Warning', body: body || msgOrTitle, type: 'warning' }),
};

const TOAST_ICONS = {
  success: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
      <polyline points="22 4 12 14.01 9 11.01"/>
    </svg>
  ),
  error: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <line x1="15" y1="9" x2="9" y2="15"/>
      <line x1="9" y1="9" x2="15" y2="15"/>
    </svg>
  ),
  warning: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
      <line x1="12" y1="9" x2="12" y2="13"/>
      <line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
  ),
  info: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <line x1="12" y1="16" x2="12" y2="12"/>
      <line x1="12" y1="8" x2="12.01" y2="8"/>
    </svg>
  ),
  default: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <line x1="12" y1="16" x2="12" y2="12"/>
      <line x1="12" y1="8" x2="12.01" y2="8"/>
    </svg>
  ),
};

export default function ToastContainer() {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(({ title, body, type }) => {
    const id = Date.now() + Math.random();
    const newToast = { id, title: title || 'Notification', body: body || '', type: type || 'info' };
    setToasts((prev) => [newToast, ...prev.slice(0, 4)]);
    setTimeout(() => removeToast(id), 4500);
  }, [removeToast]);

  useEffect(() => {
    _addToast = addToast;
    return () => { _addToast = null; };
  }, [addToast]);

  // Connect directly to Firebase Messaging Cloud Functions payloads
  useEffect(() => {
    let unsubFCM = null;
    getMessagingInstance().then(messaging => {
      if (messaging) {
        unsubFCM = onMessage(messaging, (payload) => {
          const title = payload.notification?.title || payload.data?.title || 'Notification';
          const body = payload.notification?.body || payload.data?.body || '';
          const type = payload.data?.type || 'info';
          addToast({ title, body, type });
        });
      }
    }).catch(() => {});

    const windowHandler = (e) => {
      const { title, body, type } = e.detail || {};
      addToast({ title, body, type: type || 'info' });
    };
    window.addEventListener('fcm-foreground-message', windowHandler);

    return () => {
      if (unsubFCM) unsubFCM();
      window.removeEventListener('fcm-foreground-message', windowHandler);
    };
  }, [addToast]);

  if (!toasts.length) return null;

  return (
    <div className="toast-container" role="region" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast-card toast-type-${t.type}`} data-testid={`toast-${t.type}`}>
          <div className="toast-accent-bar" />
          <div className="toast-icon-wrap">
            {TOAST_ICONS[t.type] || TOAST_ICONS.default}
          </div>
          <div className="toast-content">
            <div className="toast-title">{t.title}</div>
            {t.body && <div className="toast-body">{t.body}</div>}
          </div>
          <button className="toast-dismiss-btn" onClick={() => removeToast(t.id)} aria-label="Dismiss notification">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
      ))}
    </div>
  );
}
