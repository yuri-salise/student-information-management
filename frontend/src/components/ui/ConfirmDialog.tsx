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
    bgClass: 'bg-rose-100',
    textClass: 'text-rose-600',
    borderClass: 'border-rose-200',
  },
  warning: {
    icon: AlertCircle,
    bgClass: 'bg-amber-100',
    textClass: 'text-amber-600',
    borderClass: 'border-amber-200',
  },
  info: {
    icon: Info,
    bgClass: 'bg-indigo-100',
    textClass: 'text-indigo-600',
    borderClass: 'border-indigo-200',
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
          className={`shrink-0 w-11 h-11 rounded-xl flex items-center justify-center border ${config.bgClass} ${config.textClass} ${config.borderClass}`}
        >
          <IconComponent className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-bold text-slate-900 leading-snug">{title}</h3>
          {content && (
            <div className="mt-1.5 text-xs leading-relaxed text-slate-600">
              {content}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
