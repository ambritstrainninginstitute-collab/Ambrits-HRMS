import React from 'react';
import './Spinner.css';

const Spinner = ({ size = 'md', variant = 'primary', className = '' }) => {
  return (
    <div className={`atm-spinner atm-spinner--${size} atm-spinner--${variant} ${className}`.trim()} />
  );
};

export default Spinner;
