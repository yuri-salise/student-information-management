import { useId, type FC, type FormEvent, type ReactNode } from 'react';
import { Modal, type ModalSize } from './Modal';
import { Button } from './Button';
import { Notice } from './Notice';

export interface FormDialogProps {
  title: string;
  description?: ReactNode;
  size?: ModalSize;
  submitText: string;
  canSubmit?: boolean;
  isSaving: boolean;
  error: string | null;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
  children: ReactNode;
}

/** Render it only while it is open, so every opening starts from fresh values. */
export const FormDialog: FC<FormDialogProps> = ({
  title,
  description,
  size,
  submitText,
  canSubmit = true,
  isSaving,
  error,
  onSubmit,
  onClose,
  children,
}) => {
  const formId = useId();
  return (
    <Modal
      title={title}
      description={description}
      size={size}
      onClose={onClose}
      dismissible={!isSaving}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" form={formId} isLoading={isSaving} disabled={!canSubmit}>
            {submitText}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={onSubmit} className="space-y-4">
        {error && <Notice tone="bad">{error}</Notice>}
        {children}
      </form>
    </Modal>
  );
};

/** Two fields side by side, stacked on a phone. */
export const FieldRow = ({ children }: { children: ReactNode }) => (
  <div className="grid gap-4 sm:grid-cols-2">{children}</div>
);

export const Checkbox: FC<{
  label: string;
  hint?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}> = ({ label, hint, checked, disabled, onChange }) => (
  <label className="flex items-start gap-2.5">
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      className="mt-0.5 size-4 shrink-0 accent-accent"
    />
    <span>
      <span className="font-medium">{label}</span>
      {hint && <span className="block text-muted">{hint}</span>}
    </span>
  </label>
);
