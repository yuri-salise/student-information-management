import { useState, type FC, type ReactNode } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { Notice } from './Notice';

export interface ConfirmDialogProps {
  title: string;
  children: ReactNode;
  confirmText: string;
  destructive?: boolean;
  onClose: () => void;
  /** Closes on success. A rejection keeps the dialog open and shows the reason. */
  onConfirm: () => Promise<unknown>;
}

/** Render it only while it is open. */
export const ConfirmDialog: FC<ConfirmDialogProps> = ({
  title,
  children,
  confirmText,
  destructive = true,
  onClose,
  onConfirm,
}) => {
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    setIsWorking(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That did not work. Try again.');
      setIsWorking(false);
    }
  };

  return (
    <Modal
      title={title}
      size="sm"
      onClose={onClose}
      dismissible={!isWorking}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isWorking}>
            Cancel
          </Button>
          <Button
            variant={destructive ? 'destructive' : 'primary'}
            onClick={confirm}
            isLoading={isWorking}
          >
            {confirmText}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {error && <Notice tone="bad">{error}</Notice>}
        {children}
      </div>
    </Modal>
  );
};
