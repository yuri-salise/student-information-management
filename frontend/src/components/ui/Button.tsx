import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'destructive' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-garnet text-white hover:bg-flame active:bg-maroon-dark focus-visible:ring-flame focus-visible:ring-offset-canvas-root shadow-sm shadow-maroon/60',
  secondary:
    'bg-maroon text-champagne hover:bg-maroon-light active:bg-maroon-dark focus-visible:ring-garnet focus-visible:ring-offset-canvas-root border border-garnet/50',
  outline:
    'border border-garnet/30 bg-canvas-surface text-champagne hover:bg-maroon/40 active:bg-maroon-dark focus-visible:ring-flame focus-visible:ring-offset-canvas-root shadow-xs',
  destructive:
    'bg-red-700 text-white hover:bg-red-600 active:bg-red-800 focus-visible:ring-red-500 focus-visible:ring-offset-canvas-root shadow-sm shadow-red-950/40',
  ghost:
    'text-champagne-muted hover:text-champagne-light hover:bg-maroon/50 active:bg-maroon-dark focus-visible:ring-flame focus-visible:ring-offset-canvas-root',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'px-2.5 py-1.5 text-xs gap-1.5 rounded-md',
  md: 'px-4 py-2 text-sm gap-2 rounded-lg',
  lg: 'px-5 py-2.5 text-base gap-2.5 rounded-xl',
};

const iconSizes: Record<ButtonSize, string> = {
  sm: 'w-3.5 h-3.5',
  md: 'w-4 h-4',
  lg: 'w-5 h-5',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      disabled,
      className = '',
      type = 'button',
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || isLoading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={isLoading}
        className={`inline-flex items-center justify-center font-semibold transition-all select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
        {...props}
      >
        {isLoading ? (
          <Loader2 className={`${iconSizes[size]} animate-spin shrink-0`} aria-hidden="true" />
        ) : (
          leftIcon && <span className="shrink-0 inline-flex items-center">{leftIcon}</span>
        )}
        {children && <span className="inline-flex items-center gap-2">{children}</span>}
        {!isLoading && rightIcon && (
          <span className="shrink-0 inline-flex items-center">{rightIcon}</span>
        )}
      </button>
    );
  },
);

Button.displayName = 'Button';
