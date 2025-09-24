// src/components/ui/Input.tsx
"use client";

import { InputHTMLAttributes, forwardRef, useState } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  variant?: "default" | "filled" | "outlined";
  inputSize?: "sm" | "md" | "lg";
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({
    className = "",
    label,
    error,
    helperText,
    leftIcon,
    rightIcon,
    variant = "default",
    inputSize = "md",
    type = "text",
    disabled,
    ...props
  }, ref) => {
    // Custom props are already destructured above, props only contains valid DOM props
    const domProps = props;
    const [showPassword, setShowPassword] = useState(false);
    
    const baseClasses = "input w-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-1 touch-manipulation";
    
    const variants = {
      default: "border border-gray-300 bg-white focus:border-blue-500 focus:ring-blue-200",
      filled: "border-0 bg-gray-100 focus:bg-white focus:ring-blue-200",
      outlined: "border-2 border-gray-300 bg-transparent focus:border-blue-500 focus:ring-blue-200"
    };
    
    const sizes = {
      sm: "px-3 py-1.5 text-sm rounded-md h-8 sm:h-9",
      md: "px-3 py-2 text-sm sm:text-base rounded-lg h-10 sm:h-12",
      lg: "px-4 py-3 text-base sm:text-lg rounded-lg h-12 sm:h-14"
    };
    
    const iconSizes = {
      sm: "w-4 h-4",
      md: "w-5 h-5",
      lg: "w-6 h-6"
    };
    
    const inputClasses = `
      ${baseClasses}
      ${variants[variant]}
      ${sizes[inputSize]}
      ${leftIcon ? "pl-10" : ""}
      ${rightIcon || type === "password" ? "pr-10" : ""}
      ${error ? "border-red-500 focus:border-red-500 focus:ring-red-200" : ""}
      ${disabled ? "opacity-50 cursor-not-allowed" : ""}
      ${className}
    `.trim();
    
    const inputType = type === "password" && showPassword ? "text" : type;
    
    return (
      <div className="w-full">
        {label && (
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {label}
            {domProps.required && <span className="text-red-500 ml-1">*</span>}
          </label>
        )}
        
        <div className="relative">
          {leftIcon && (
            <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
              <span className={iconSizes[inputSize]}>{leftIcon}</span>
            </div>
          )}
          
          <input
            ref={ref}
            type={inputType}
            className={inputClasses}
            disabled={disabled}
            {...domProps}
          />
          
          {type === "password" && (
            <button
              type="button"
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              onClick={() => setShowPassword(!showPassword)}
              tabIndex={-1}
            >
              {showPassword ? (
                <svg className={iconSizes[inputSize]} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                </svg>
              ) : (
                <svg className={iconSizes[inputSize]} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              )}
            </button>
          )}
          
          {rightIcon && type !== "password" && (
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
              <span className={iconSizes[inputSize]}>{rightIcon}</span>
            </div>
          )}
        </div>
        
        {error && (
          <p className="mt-1 text-sm text-red-600">{error}</p>
        )}
        
        {helperText && !error && (
          <p className="mt-1 text-sm text-gray-500">{helperText}</p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";

export { Input };
export default Input;