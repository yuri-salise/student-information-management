import { useId, type FC, type TextareaHTMLAttributes } from 'react';
import { Field, describedBy } from './Field';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
}

export const Textarea: FC<TextareaProps> = ({ label, error, required, ...props }) => {
  const id = useId();
  return (
    <Field id={id} label={label} required={required} error={error}>
      <textarea
        id={id}
        rows={3}
        required={required}
        aria-invalid={!!error}
        aria-describedby={describedBy(id, error)}
        className="field block resize-y"
        {...props}
      />
    </Field>
  );
};
