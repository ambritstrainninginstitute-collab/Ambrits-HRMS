import React from 'react';
import './Toggle.css';

const Toggle = ({
  isOn,
  checked,
  onToggle,
  onChange,
  label,
  disabled = false,
  className = '',
  ...props
}) => {
  const activeState = isOn !== undefined ? isOn : (checked !== undefined ? checked : false);
  
  const handleChange = (e) => {
    const newVal = e.target.checked;
    if (onToggle) onToggle(newVal);
    if (onChange) onChange(newVal);
  };

  return (
    <label className={`atm-toggle-wrapper ${disabled ? 'atm-toggle-wrapper--disabled' : ''} ${className}`.trim()} {...props}>
      <div className={`atm-toggle ${activeState ? 'atm-toggle--on' : 'atm-toggle--off'}`}>
        <input 
          type="checkbox" 
          className="atm-toggle__input" 
          checked={activeState} 
          onChange={handleChange} 
          disabled={disabled} 
        />
        <span className="atm-toggle__slider" />
      </div>
      {label && <span className="atm-toggle__label">{label}</span>}
    </label>
  );
};

export default Toggle;
