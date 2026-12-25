import { useEffect, useId, useRef, type FC, type ReactNode } from 'react';
import { X } from 'lucide-react';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

export interface ModalProps {
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: ModalSize;
  /** False while a save is running, so a stray Escape cannot drop it. */
  dismissible?: boolean;
}

const sizeClasses: Record<ModalSize, string> = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
  xl: 'sm:max-w-3xl',
  full: 'sm:max-w-5xl',
};

/** Render it only while it is open. */
export const Modal: FC<ModalProps> = ({
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  dismissible = true,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const pressedBackdrop = useRef(false);

  // Runs once per opening: typing in a form must never move focus.
  useEffect(() => {
    const dialog = dialogRef.current!;
    const opener = document.activeElement as HTMLElement | null;
    dialog.showModal();
    const firstField = bodyRef.current?.querySelector<HTMLElement>(
      'input:not(:disabled), select:not(:disabled), textarea:not(:disabled)',
    );
    (firstField ?? dialog).focus();
    return () => {
      dialog.close();
      opener?.focus();
    };
  }, []);

  const close = () => dismissible && onClose();

  return (
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-labelledby={titleId}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        close();
      }}
      onMouseDown={(e) => {
        pressedBackdrop.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (pressedBackdrop.current && e.target === e.currentTarget) close();
      }}
      className={`m-0 h-dvh max-h-none w-full max-w-none bg-surface text-ink backdrop:bg-black/45 sm:m-auto sm:h-auto sm:max-h-[calc(100dvh-3rem)] sm:rounded-lg sm:shadow-2xl ${sizeClasses[size]}`}
    >
      <div className="flex h-full flex-col sm:max-h-[calc(100dvh-3rem)]">
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg leading-6 font-semibold">
              {title}
            </h2>
            {description && <div className="mt-0.5 text-sm text-muted">{description}</div>}
          </div>
          <button
            type="button"
            onClick={close}
            disabled={!dismissible}
            aria-label="Close"
            className="-my-1 -mr-2 grid size-9 shrink-0 place-items-center rounded-md text-muted hover:bg-sunken hover:text-ink disabled:opacity-50"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </header>
        <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          {children}
        </div>
        {footer && (
          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3.5">
            {footer}
          </footer>
        )}
      </div>
    </dialog>
  );
};
