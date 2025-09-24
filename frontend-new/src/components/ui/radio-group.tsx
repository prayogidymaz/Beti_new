import React, { createContext, useContext } from 'react';

interface RadioGroupContextType {
  value?: string;
  onValueChange?: (value: string) => void;
  name?: string;
}

const RadioGroupContext = createContext<RadioGroupContextType>({});

interface RadioGroupProps {
  value?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  children: React.ReactNode;
  className?: string;
}

export const RadioGroup: React.FC<RadioGroupProps> = ({
  value,
  onValueChange,
  name,
  children,
  className = '',
}) => {
  return (
    <RadioGroupContext.Provider value={{ value, onValueChange, name }}>
      <div className={`space-y-2 ${className}`} role="radiogroup">
        {children}
      </div>
    </RadioGroupContext.Provider>
  );
};

interface RadioGroupItemProps {
  value: string;
  id?: string;
  disabled?: boolean;
  className?: string;
}

export const RadioGroupItem: React.FC<RadioGroupItemProps> = ({
  value,
  id,
  disabled = false,
  className = '',
}) => {
  const context = useContext(RadioGroupContext);
  
  const handleChange = () => {
    if (!disabled && context.onValueChange) {
      context.onValueChange(value);
    }
  };

  return (
    <input
      type="radio"
      id={id}
      name={context.name}
      value={value}
      checked={context.value === value}
      onChange={handleChange}
      disabled={disabled}
      className={`w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500 focus:ring-2 ${className}`}
    />
  );
};