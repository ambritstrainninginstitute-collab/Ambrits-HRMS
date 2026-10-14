import React, { forwardRef } from 'react';
import './Input.css';

const Input = forwardRef(({
  type = 'text',
  label,
  placeholder,
  error,
  helperText,
  icon,
  className = '',
  disabled = false,
  options = [], // For select type
  ...props
}, ref) => {
  const baseClass = 'atm-input-wrapper';
  const inputBaseClass = 'atm-input__field';
  const errorClass = error ? 'atm-input__field--error' : '';
  const withIconClass = icon ? 'atm-input__field--with-icon' : '';

  const renderInput = () => {
    if (type === 'textarea') {
      return (
        <textarea
          ref={ref}
          className={`${inputBaseClass} ${errorClass} ${className}`}
          placeholder={placeholder}
          disabled={disabled}
          {...props}
        />
      );
    }

    if (type === 'select') {
      return (
        <select
          ref={ref}
          className={`${inputBaseClass} ${errorClass} ${className}`}
          disabled={disabled}
          {...props}
        >
          {placeholder && <option value="" disabled>{placeholder}</option>}
          {options.map((opt, idx) => (
            <option key={idx} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      );
    }

    return (
      <div className="atm-input__inner-wrapper">
        {icon && <span className="atm-input__icon">{icon}</span>}
        <input
          ref={ref}
          type={type}
          className={`${inputBaseClass} ${withIconClass} ${errorClass} ${className}`}
          placeholder={placeholder}
          disabled={disabled}
          {...props}
        />
      </div>
    );
  };

  return (
    <div className={baseClass}>
      {label && <label className="atm-input__label">{label}</label>}
      {renderInput()}
      {error && <span className="atm-input__error-text">{error}</span>}
      {helperText && !error && <span className="atm-input__helper-text">{helperText}</span>}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;
