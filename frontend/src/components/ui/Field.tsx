import type { ReactNode } from 'react';

export interface FieldProps {
  id: string;
  label?: ReactNode;
  required?: boolean;
  error?: string;
  helperText?: string;
  children: ReactNode;
}

/** Label above, control, then either the error or the hint. Used by Input and Select. */
export const Field = ({ id, label, required, error, helperText, children }: FieldProps) => (
  <div className="w-full">
    {label && (
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-ink">
        {label}
        {!required && <span className="font-normal text-muted"> (optional)</span>}
      </label>
    )}
    {children}
    {error ? (
      <p id={`${id}-error`} role="alert" className="mt-1 text-xs font-medium text-bad">
        {error}
      </p>
    ) : (
      helperText && (
        <p id={`${id}-helper`} className="mt-1 text-xs text-muted">
          {helperText}
        </p>
      )
    )}
  </div>
);

export const describedBy = (id: string, error?: string, helperText?: string, extra?: string) =>
  [error ? `${id}-error` : helperText && `${id}-helper`, extra].filter(Boolean).join(' ') ||
  undefined;
