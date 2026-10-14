import React from 'react';
import './Badge.css';

const Badge = ({
  children,
  variant = 'primary',
  size = 'md',
  dot = false,
  className = '',
}) => {
  const baseClass = 'atm-badge';
  const variantClass = `atm-badge--${variant}`;
  const sizeClass = `atm-badge--${size}`;
  
  return (
    <span className={`${baseClass} ${variantClass} ${sizeClass} ${className}`.trim()}>
      {dot && <span className="atm-badge__dot" />}
      {children}
    </span>
  );
};

export default Badge;
