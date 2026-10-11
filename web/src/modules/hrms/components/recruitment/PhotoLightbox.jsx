import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

// WhatsApp-style full photo: dimmed backdrop, photo centred, name under it.
// Closes on X, Esc or a tap outside the photo. Rendered on <body> so no popup can clip it or sit above it.
export default function PhotoLightbox({ src, name, onClose }) {
  const x = useRef(null);
  useEffect(() => { x.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    // Capture + stop: Esc must close only this, never the application popup behind it. The X is the only control, so Tab stays on it.
    const key = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); } else if (e.key === 'Tab') e.preventDefault();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [onClose]);

  const close = (e) => { e.stopPropagation(); onClose(); };
  return createPortal(
    <div className="hrms-lightbox" role="dialog" aria-modal="true" aria-label={`Photo of ${name}`} onClick={close}>
      <button ref={x} type="button" className="hrms-lightbox-x" aria-label="Close photo" onClick={close}>×</button>
      <figure className="hrms-lightbox-fig" onClick={(e) => e.stopPropagation()}>
        <img src={src} alt={name} />
        <figcaption>{name}</figcaption>
      </figure>
    </div>,
    document.body,
  );
}
