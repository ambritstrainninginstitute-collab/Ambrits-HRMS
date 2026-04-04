import React, { useState, useEffect, useCallback } from 'react';

let _addToast = null;

export const toast = {
  show:    (msg, type = 'default') => _addToast?.({ msg, type }),
  success: (msg) => _addToast?.({ msg, type: 'success' }),
  error:   (msg) => _addToast?.({ msg, type: 'error' }),
  info:    (msg) => _addToast?.({ msg, type: 'info' }),
};

export default function ToastContainer() {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback(({ msg, type }) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, msg, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500);
  }, []);

  useEffect(() => {
    _addToast = addToast;
    return () => { _addToast = null; };
  }, [addToast]);

  // Listen for FCM foreground messages
  useEffect(() => {
    const handler = (e) => {
      const { title, body } = e.detail;
      toast.info(`${title}: ${body}`);
    };
    window.addEventListener('fcm-foreground-message', handler);
    return () => window.removeEventListener('fcm-foreground-message', handler);
  }, []);

  if (!toasts.length) return null;

  return (
    <div className="toast-container">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.type}`}>
          {t.msg}
        </div>
      ))}
    </div>
  );
}
