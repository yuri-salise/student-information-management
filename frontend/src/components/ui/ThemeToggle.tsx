import type { FC } from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export interface ThemeToggleProps {
  size?: 'sm' | 'md';
  showLabel?: boolean;
  className?: string;
}

export const ThemeToggle: FC<ThemeToggleProps> = ({
  size = 'md',
  showLabel = false,
  className = '',
}) => {
  const { isDark, toggleTheme } = useTheme();

  const isSmall = size === 'sm';
  const iconClasses = isSmall ? 'w-3.5 h-3.5' : 'w-4 h-4';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className={`inline-flex items-center gap-1.5 rounded-lg border transition-all cursor-pointer select-none ${
        isSmall ? 'px-2 py-1 text-xs' : 'px-2.5 py-1.5 text-xs'
      } ${
        isDark
          ? 'bg-maroon hover:bg-maroon-light text-champagne hover:text-champagne-light border-garnet/50 shadow-xs'
          : 'bg-canvas-surface hover:bg-maroon-dark/10 text-champagne hover:text-champagne-light border-garnet/30 shadow-xs'
      } ${className}`}
    >
      {isDark ? (
        <Sun className={`${iconClasses} text-amber-400 transition-transform hover:rotate-45`} />
      ) : (
        <Moon className={`${iconClasses} text-flame transition-transform hover:-rotate-12`} />
      )}
      {showLabel && (
        <span className="font-medium text-xs">
          {isDark ? 'Light Mode' : 'Dark Mode'}
        </span>
      )}
    </button>
  );
};
