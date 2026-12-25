import { useState, type ChangeEvent, type FormEvent } from 'react';
import { AppError } from '../api/errors';

type Errors = Record<string, string>;

/** Values, per-field errors and one general error for a form in a dialog. */
export function useForm<T extends Record<string, string>>(initial: T) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const setValue = (key: keyof T & string, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors(({ [key]: _, ...rest }) => rest);
  };

  return {
    values,
    errors,
    formError,
    isSaving,
    setValue,
    /** Props for an Input or Select bound to one value. */
    field: (key: keyof T & string) => ({
      id: key,
      name: key,
      value: values[key],
      error: errors[key],
      onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
        setValue(key, e.target.value),
    }),
    /** `validate` returns messages by field; `save` runs only when there are none. */
    onSubmit:
      (validate: (values: T) => Errors, save: (values: T) => Promise<void>) =>
      async (e: FormEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setFormError(null);
        const problems = validate(values);
        setErrors(problems);
        if (Object.keys(problems).length > 0) return;
        setIsSaving(true);
        try {
          await save(values);
        } catch (err) {
          const refused = err instanceof AppError ? err.fieldErrors : {};
          setErrors(refused);
          setFormError(
            Object.values(refused).join('. ') ||
              (err instanceof Error ? err.message : 'The change could not be saved.'),
          );
        } finally {
          setIsSaving(false);
        }
      },
  };
}
