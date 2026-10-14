import React from 'react';
import './StatusDot.css';

const StatusDot = ({ status = 'offline', className = '' }) => {
  return (
    <span className={`atm-status-dot atm-status-dot--${status} ${className}`.trim()} title={status} />
  );
};

export default StatusDot;
