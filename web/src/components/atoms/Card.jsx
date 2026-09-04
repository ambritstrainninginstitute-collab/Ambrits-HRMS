import React from 'react';
import './Card.css';

const Card = ({
  children,
  variant = 'default',
  padding = 'md',
  hoverable = false,
  onClick,
  className = '',
  ...props
}) => {
  const baseClass = 'atm-card';
  const variantClass = `atm-card--${variant}`;
  const paddingClass = `atm-card--p-${padding}`;
  const hoverClass = hoverable || onClick ? 'atm-card--hoverable' : '';
  const clickableClass = onClick ? 'atm-card--clickable' : '';

  return (
    <div 
      className={`${baseClass} ${variantClass} ${paddingClass} ${hoverClass} ${clickableClass} ${className}`.trim()}
      onClick={onClick}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;
