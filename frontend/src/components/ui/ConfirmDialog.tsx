import type { FC, ReactNode } from 'react';
import { Modal } from './Modal';
import { Button, type ButtonVariant } from './Button';
import { AlertTriangle, AlertCircle, Info } from 'lucide-react';

export type ConfirmDialogType = 'destructive' | 'warning' | 'info';

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  message?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  confirmText?: string;
  cancelText?: string;
  confirmVariant?: ButtonVariant;
  isLoading?: boolean;
  type?: ConfirmDialogType;
}

const typeIconConfig: Record<
  ConfirmDialogType,
  {
    icon: typeof AlertTriangle;
    bgClass: string;
    textClass: string;
    borderClass: string;
  }
> = {
  destructive: {
    icon: AlertTriangle,
    bgClass: 'bg-rose-100 dark:bg-red-950/80',
    textClass: 'text-rose-800 dark:text-red-300',
    borderClass: 'border-rose-300 dark:border-red-800/60',
  },
  warning: {
    icon: AlertCircle,
    bgClass: 'bg-amber-100 dark:bg-amber-950/80',
    textClass: 'text-amber-800 dark:text-amber-300',
    borderClass: 'border-amber-300 dark:border-amber-800/60',
  },
  info: {
    icon: Info,
    bgClass: 'bg-orange-100 dark:bg-flame/20',
    textClass: 'text-orange-800 dark:text-flame-light',
    borderClass: 'border-orange-300 dark:border-flame/40',
  },
};

export const ConfirmDialog: FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  description,
  children,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  confirmVariant,
  isLoading = false,
  type = 'destructive',
}) => {
  const content = message || description || children;
  const config = typeIconConfig[type];
  const IconComponent = config.icon;
  const defaultConfirmVariant: ButtonVariant = type === 'destructive' ? 'destructive' : 'primary';
  const effectiveVariant = confirmVariant || defaultConfirmVariant;

  const handleConfirm = async () => {
    await onConfirm();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      closeOnClickOutside={!isLoading}
      closeOnEsc={!isLoading}
      showCloseButton={!isLoading}
      footer={
        <>
          <Button
            variant="outline"
            size="md"
            onClick={onClose}
            disabled={isLoading}
          >
            {cancelText}
          </Button>
          <Button
            variant={effectiveVariant}
            size="md"
            onClick={handleConfirm}
            isLoading={isLoading}
          >
            {confirmText}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-4">
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border ${config.bgClass} ${config.textClass} ${config.borderClass}`}
          aria-hidden="true"
        >
          <IconComponent className="w-5 h-5" />
        </div>

        <div className="space-y-2 flex-1">
          <h3 className="text-base font-bold text-champagne-light leading-snug">
            {title}
          </h3>
          {content && (
            <div className="text-xs text-champagne-muted leading-relaxed">
              {content}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
