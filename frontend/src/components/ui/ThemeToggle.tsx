import type { FC } from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export const ThemeToggle: FC<{ className?: string }> = ({ className = '' }) => {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? 'Use light theme' : 'Use dark theme';
  const Icon = isDark ? Sun : Moon;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={`grid size-9 place-items-center rounded-md text-muted hover:bg-sunken hover:text-ink ${className}`}
    >
      <Icon className="size-4.5" aria-hidden="true" />
    </button>
  );
};
