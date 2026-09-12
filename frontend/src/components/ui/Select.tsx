import { forwardRef, useId, type SelectHTMLAttributes, type ReactNode } from 'react';
import { AlertCircle, ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: ReactNode;
  error?: string;
  helperText?: string;
  options?: SelectOption[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      id,
      label,
      error,
      helperText,
      options,
      placeholder,
      required,
      disabled,
      className = '',
      children,
      'aria-invalid': ariaInvalid,
      'aria-describedby': ariaDescribedBy,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const selectId = id || generatedId;
    const errorId = error ? `${selectId}-error` : undefined;
    const helperId = helperText && !error ? `${selectId}-helper` : undefined;

    const describedBy =
      [errorId, helperId, ariaDescribedBy].filter(Boolean).join(' ') || undefined;

    const isInvalid = ariaInvalid !== undefined ? ariaInvalid : !!error;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={selectId}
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
          <select
            ref={ref}
            id={selectId}
            required={required}
            disabled={disabled}
            aria-invalid={isInvalid}
            aria-describedby={describedBy}
            className={`w-full appearance-none px-3.5 py-2 pr-10 rounded-lg border text-sm transition-colors focus:outline-none focus:ring-2 disabled:bg-maroon-dark disabled:text-champagne-dark disabled:cursor-not-allowed cursor-pointer ${
              error
                ? 'border-red-500 text-red-900 dark:text-red-200 bg-red-50 dark:bg-red-950/40 focus:border-red-500 focus:ring-red-500/30'
                : 'border-garnet/50 text-champagne-light bg-canvas-surface focus:border-flame focus:ring-flame/30 hover:border-garnet'
            } ${className}`}
            {...props}
          >
            {placeholder && (
              <option value="" disabled className="bg-canvas-surface text-champagne-muted">
                {placeholder}
              </option>
            )}
            {options
              ? options.map((opt) => (
                  <option key={opt.value} value={opt.value} disabled={opt.disabled} className="bg-canvas-surface text-champagne-light">
                    {opt.label}
                  </option>
                ))
              : children}
          </select>

          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-champagne-dark">
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          </div>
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

Select.displayName = 'Select';
