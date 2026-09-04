import React from 'react';
import './Avatar.css';
import StatusDot from './StatusDot';

const Avatar = ({
  src,
  initials,
  size = 'md',
  status,
  className = '',
  alt = 'Avatar'
}) => {
  const baseClass = 'atm-avatar';
  const sizeClass = `atm-avatar--${size}`;

  return (
    <div className={`${baseClass} ${sizeClass} ${className}`.trim()}>
      {src ? (
        <img src={src} alt={alt} className="atm-avatar__img" />
      ) : (
        <div className="atm-avatar__fallback">
          {initials || '?'}
        </div>
      )}
      {status && (
        <div className="atm-avatar__status">
          <StatusDot status={status} />
        </div>
      )}
    </div>
  );
};

export default Avatar;
