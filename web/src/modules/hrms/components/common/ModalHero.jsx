import React from 'react';
import HrmsIcon from './HrmsIcon';

/**
 * Gradient modal header from the designer's templates (icon tile + title +
 * subtitle + close). Place it as the first child of `.hrms-modal-content`
 * with that modal's padding set to 0, and put the body in a padded wrapper.
 */
export default function ModalHero({ icon, title, subtitle, onClose, closeDisabled }) {
  return (
    <div className="hrms-modal-hero">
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
