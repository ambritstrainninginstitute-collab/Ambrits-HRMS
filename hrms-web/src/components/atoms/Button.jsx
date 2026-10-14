import React from 'react';
import './Button.css';
import Spinner from './Spinner';

const Button = ({ 
  children, 
  variant = 'primary', 
  size = 'md', 
  isLoading = false, 
  disabled = false, 
  leftIcon, 
  rightIcon, 
  fullWidth = false,
  className = '',
  ...props 
}) => {
  const baseClass = 'atm-button';
  const variantClass = `atm-button--${variant}`;
  const sizeClass = `atm-button--${size}`;
  const widthClass = fullWidth ? 'atm-button--full-width' : '';
  const loadingClass = isLoading ? 'atm-button--loading' : '';

  const finalClassName = `${baseClass} ${variantClass} ${sizeClass} ${widthClass} ${loadingClass} ${className}`.trim();

  return (
    <button 
      className={finalClassName} 
      disabled={disabled || isLoading} 
      {...props}
    >
      {isLoading && <span className="atm-button__spinner-wrapper"><Spinner size="sm" variant={variant === 'outline' || variant === 'ghost' ? 'primary' : 'white'} /></span>}
      {!isLoading && leftIcon && <span className="atm-button__icon atm-button__icon--left">{leftIcon}</span>}
      <span className="atm-button__text">{children}</span>
      {!isLoading && rightIcon && <span className="atm-button__icon atm-button__icon--right">{rightIcon}</span>}
    </button>
  );
};

export default Button;
