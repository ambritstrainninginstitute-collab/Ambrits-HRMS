/**
 * Vite entry for the /templates preview route.
 * Renders ONLY the design-system templates — the production app entry
 * (src/main.jsx) is untouched, so existing pages are unaffected.
 */
import React from 'react';
import ReactDOM from 'react-dom/client';
import TemplatePreviewApp from './templates/TemplatePreviewApp.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <TemplatePreviewApp />
  </React.StrictMode>,
);
