import React from 'react';
import HrmsIcon from './HrmsIcon';

/**
 * Gradient modal header from the designer's templates (icon tile + title +
 * subtitle + close).
 * - Modal with padding 0: pass nothing extra; put the body in `.hrms-modal-body`.
 * - Modal that keeps its own padding (N px): pass `inset={N}` so the header runs
 *   edge to edge (the modal's rounded overflow clips the top corners).
 */
export default function ModalHero({ icon, title, subtitle, onClose, closeDisabled, inset }) {
  const style = inset ? { margin: `-${inset}px -${inset}px 20px` } : undefined;
  return (
    <div className="hrms-modal-hero" style={style}>
      <span className="hrms-modal-hero-icon"><HrmsIcon name={icon} size={18} /></span>
      <div className="hrms-modal-hero-text">
        <h3>{title}</h3>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <button type="button" aria-label="Close" className="hrms-modal-hero-close" onClick={onClose} disabled={closeDisabled}>
        <HrmsIcon name="x" size={18} />
      </button>
    </div>
  );
}
