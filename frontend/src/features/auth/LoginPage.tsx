import { useState, type FC, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, DEMO_CREDENTIALS } from '../../context/AuthContext';
import { AppError } from '../../api/errors';
import type { UserRole } from '../../types/auth';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { Button, Input, Notice } from '../../components/ui';
import { Wordmark } from '../../layouts/Wordmark';
import { ROLE_LABELS } from '../../utils';

const DEMO_HINTS: Record<UserRole, string> = {
  ADMIN: 'Every record, plus deletion',
  REGISTRAR: 'Students, sections, enrollment',
  INSTRUCTOR: 'Own sections and their grades',
  STUDENT: 'Own classes and record',
};

export const LoginPage: FC = () => {
  const { isAuthenticated, login, switchDemoAccount } = useAuth();
  const location = useLocation();
  const from =
    (location.state as { from?: { pathname: string } } | null)?.from?.pathname || '/dashboard';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState<UserRole | 'FORM' | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (isAuthenticated) return <Navigate to={from} replace />;

  const run = async (kind: UserRole | 'FORM', signIn: () => Promise<void>) => {
    setError(null);
    setPending(kind);
    try {
      await signIn();
    } catch (err) {
      setError(
        err instanceof AppError && err.statusCode === 422
          ? 'Enter a full email address and a password of at least 6 characters.'
          : err instanceof Error
            ? err.message
            : 'Sign in failed. Try again.',
      );
      setPending(null);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    run('FORM', () => login(email, password));
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-16 items-center justify-between px-4 sm:px-8">
        <Wordmark />
        <ThemeToggle />
      </header>

      <main className="mx-auto grid w-full max-w-4xl flex-1 content-start gap-10 px-4 py-8 sm:px-8 md:grid-cols-2 md:content-center md:gap-16">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
          <p className="mt-1 text-muted">Use the account the registrar&rsquo;s office gave you.</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && <Notice tone="bad">{error}</Notice>}
            <Input
              label="Email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Button
              type="submit"
              className="w-full"
              isLoading={pending === 'FORM'}
              disabled={!!pending}
            >
              Sign in
            </Button>
          </form>
        </div>

        <section aria-labelledby="demo-heading">
          <h2 id="demo-heading" className="text-lg font-semibold">
            Try the demo
          </h2>
          <p className="mt-1 text-muted">Each role sees a different part of a made-up school.</p>
          <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface">
            {(Object.keys(DEMO_CREDENTIALS) as UserRole[]).map((role) => (
              <li key={role}>
                <button
                  type="button"
                  disabled={!!pending}
                  aria-busy={pending === role}
                  onClick={() => run(role, () => switchDemoAccount(role))}
                  className="w-full px-4 py-3 text-left hover:bg-sunken disabled:opacity-50"
                >
                  <span className="block font-medium">{ROLE_LABELS[role]}</span>
                  <span className="block text-muted">{DEMO_HINTS[role]}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
};
