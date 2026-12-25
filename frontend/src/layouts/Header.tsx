import { useEffect, useRef, useState, type FC } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronDown, LogOut, Menu } from 'lucide-react';
import { useAuth, DEMO_CREDENTIALS } from '../context/AuthContext';
import type { UserRole } from '../types/auth';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useCurrentTerm } from '../features/terms/useTerms';
import { ROLE_LABELS, termTiming, userName } from '../utils';

export const Header: FC<{ onMenuOpen: () => void }> = ({ onMenuOpen }) => {
  const { user, logout, switchDemoAccount } = useAuth();
  const { data: term } = useCurrentTerm();
  const [isOpen, setIsOpen] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [switchError, setSwitchError] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = (e: Event) => {
      if (!menuRef.current?.contains(e.target as Node)) setIsOpen(false);
    };
    const closeOnEscape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setIsOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  const navigate = useNavigate();
  const switchTo = async (role: UserRole) => {
    setIsSwitching(true);
    setSwitchError(false);
    try {
      await switchDemoAccount(role);
      navigate('/dashboard'); // the next role may not be allowed on this page
    } catch {
      setSwitchError(true);
      setIsSwitching(false);
    }
  };

  const itemClass =
    'flex min-h-9.5 w-full items-center justify-between gap-3 rounded-md px-3 text-left hover:bg-sunken disabled:opacity-50';

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-line bg-surface px-4 sm:px-6 lg:px-8 print:hidden">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onMenuOpen}
          aria-label="Open menu"
          className="-ml-2 grid size-10 shrink-0 place-items-center rounded-md hover:bg-sunken lg:hidden"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>
        {term && (
          <p className="min-w-0 truncate">
            <span className="font-medium">
              {term.semester} semester
              <span className="hidden sm:inline">, {term.academicYear}</span>
            </span>
            <span className="hidden text-muted md:inline"> {termTiming(term)}</span>
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <ThemeToggle />
        <div className="relative" ref={menuRef}>
          <button
            ref={buttonRef}
            type="button"
            onClick={() => setIsOpen((open) => !open)}
            aria-expanded={isOpen}
            aria-label={`Account: ${userName(user)}, ${user ? ROLE_LABELS[user.role] : ''}`}
            className="flex min-h-10 items-center gap-2 rounded-md px-2.5 text-left hover:bg-sunken"
          >
            <span className="leading-tight">
              <span className="block max-w-32 truncate font-medium sm:max-w-48">
                {userName(user)}
              </span>
              <span className="block text-xs text-muted">{user && ROLE_LABELS[user.role]}</span>
            </span>
            <ChevronDown className="size-4 text-muted" aria-hidden="true" />
          </button>

          {isOpen && (
            <div className="absolute right-0 mt-1 w-64 rounded-lg border border-line bg-surface p-1.5 shadow-lg">
              <p className="px-3 pt-1.5 pb-1 text-xs text-muted">View the demo as</p>
              {(Object.keys(DEMO_CREDENTIALS) as UserRole[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  disabled={isSwitching || user?.role === role}
                  onClick={() => switchTo(role)}
                  className={itemClass}
                >
                  {ROLE_LABELS[role]}
                  {user?.role === role && <Check className="size-4" aria-label="Current" />}
                </button>
              ))}
              {switchError && (
                <p role="alert" className="px-3 py-1.5 text-xs text-bad">
                  Could not switch accounts. Try again.
                </p>
              )}
              <div className="my-1.5 border-t border-line" />
              <button type="button" onClick={logout} className={itemClass}>
                Sign out
                <LogOut className="size-4 text-muted" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
