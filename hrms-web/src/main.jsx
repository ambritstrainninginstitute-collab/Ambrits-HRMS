import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/variables.css';
import './styles/global.css';
import './index.css';
import App from './App';
import { installErrorLog } from './services/errorLog';

installErrorLog();

// A deploy deletes the previous build's chunks, so a tab left open fails its next lazy import: reload onto the new build.
// At most once per 10 s, so a chunk that is really missing cannot loop; with no sessionStorage there is no guard, so no reload.
window.addEventListener('vite:preloadError', () => {
  try {
    if (Date.now() - Number(sessionStorage.getItem('preloadErrorReloadAt')) < 10000) return;
    sessionStorage.setItem('preloadErrorReloadAt', String(Date.now()));
  } catch { return; }
  window.location.reload();
});

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
