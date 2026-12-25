import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Field, describedBy } from './Field';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: ReactNode;
  error?: string;
  helperText?: string;
  leftIcon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      id,
      label,
      error,
      helperText,
      leftIcon,
      required,
      className = '',
      type,
      'aria-describedby': ariaDescribedBy,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const [isRevealed, setIsRevealed] = useState(false);
    const isPassword = type === 'password';

    return (
      <Field id={inputId} label={label} required={required} error={error} helperText={helperText}>
        <div className="relative">
          {leftIcon && (
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            type={isPassword && isRevealed ? 'text' : type}
            required={required}
            aria-invalid={!!error}
            aria-describedby={describedBy(inputId, error, helperText, ariaDescribedBy)}
            className={`field ${leftIcon ? 'pl-9!' : ''} ${isPassword ? 'pr-16!' : ''} ${className}`}
            {...props}
          />
          {isPassword && (
            <button
              type="button"
              aria-pressed={isRevealed}
              aria-label="Show password"
              onClick={() => setIsRevealed(!isRevealed)}
              className="absolute inset-y-1 right-1 rounded px-2.5 font-medium text-muted hover:text-ink"
            >
              {isRevealed ? 'Hide' : 'Show'}
            </button>
          )}
        </div>
      </Field>
    );
  },
);

Input.displayName = 'Input';
