import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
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
      'aria-describedby': ariaDescribedBy,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;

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
            required={required}
            aria-invalid={!!error}
            aria-describedby={describedBy(inputId, error, helperText, ariaDescribedBy)}
            className={`field ${leftIcon ? 'pl-9!' : ''} ${className}`}
            {...props}
          />
        </div>
      </Field>
    );
  },
);

Input.displayName = 'Input';
