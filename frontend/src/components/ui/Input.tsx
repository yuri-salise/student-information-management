import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: ReactNode;
  error?: string;
  helperText?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      id,
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      required,
      disabled,
      className = '',
      'aria-invalid': ariaInvalid,
      'aria-describedby': ariaDescribedBy,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const errorId = error ? `${inputId}-error` : undefined;
    const helperId = helperText && !error ? `${inputId}-helper` : undefined;

    const describedBy =
      [errorId, helperId, ariaDescribedBy].filter(Boolean).join(' ') || undefined;

    const isInvalid = ariaInvalid !== undefined ? ariaInvalid : !!error;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-semibold uppercase tracking-wider text-champagne mb-1.5"
          >
            {label}
            {required && (
              <span className="text-flame ml-1" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}

        <div className="relative">
          {leftIcon && (
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-champagne-dark">
              {leftIcon}
            </div>
          )}

          <input
            ref={ref}
            id={inputId}
            required={required}
            disabled={disabled}
            aria-invalid={isInvalid}
            aria-describedby={describedBy}
            className={`w-full px-3.5 py-2 rounded-lg border text-sm transition-colors focus:outline-none focus:ring-2 disabled:bg-maroon-dark disabled:text-champagne-dark disabled:cursor-not-allowed ${
              leftIcon ? 'pl-9' : ''
            } ${rightIcon ? 'pr-9' : ''} ${
              error
                ? 'border-red-500 text-red-900 dark:text-red-200 bg-red-50 dark:bg-red-950/40 focus:border-red-500 focus:ring-red-500/30 placeholder:text-red-400'
                : 'border-garnet/50 text-champagne-light bg-canvas-surface focus:border-flame focus:ring-flame/30 hover:border-garnet placeholder:text-champagne-dark'
            } ${className}`}
            {...props}
          />

          {rightIcon && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-champagne-dark">
              {rightIcon}
            </div>
          )}
        </div>

        {error ? (
          <div
            id={errorId}
            role="alert"
            className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400 font-medium"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : helperText ? (
          <p id={helperId} className="mt-1.5 text-xs text-champagne-muted">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  },
);

Input.displayName = 'Input';
