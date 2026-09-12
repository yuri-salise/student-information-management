import { useState, type FC, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { DemoAccounts } from './DemoAccounts';
import type { UserRole } from '../../types/auth';
import { AppError } from '../../api/errors';
import { GraduationCap, AlertCircle, Loader2 } from 'lucide-react';
import { ThemeToggle } from '../../components/ui/ThemeToggle';

export const LoginPage: FC = () => {
  const { isAuthenticated, login, switchDemoAccount } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname || '/dashboard';
  const [email, setEmail] = useState('admin@sims.edu');
  const [password, setPassword] = useState('Password123!');
  const [loading, setLoading] = useState(false);
  const [activeDemoRole, setActiveDemoRole] = useState<UserRole | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading || activeDemoRole) return;
    setErrorMsg(null);
    setFieldErrors({});
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      if (err instanceof AppError) {
        setErrorMsg(err.message);
        setFieldErrors(err.fieldErrors);
      } else {
        setErrorMsg('An unexpected error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoSelect = async (role: UserRole) => {
    if (loading || activeDemoRole) return;
    setErrorMsg(null);
    setFieldErrors({});
    setActiveDemoRole(role);
    try {
      await switchDemoAccount(role);
    } catch (err) {
      if (err instanceof AppError) {
        setErrorMsg(err.message);
        setFieldErrors(err.fieldErrors);
      } else {
        setErrorMsg('Failed to login with demo account. Please try again.');
      }
    } finally {
      setActiveDemoRole(null);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas-root p-4 relative overflow-hidden text-champagne">
      {/* Top right theme mode switcher */}
      <div className="absolute top-5 right-5 z-20">
        <ThemeToggle showLabel size="md" />
      </div>

      {/* Background ambient lighting */}
      <div
        className="absolute -top-32 -left-32 w-96 h-96 bg-maroon rounded-full blur-3xl opacity-40 pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-32 -right-32 w-96 h-96 bg-garnet rounded-full blur-3xl opacity-30 pointer-events-none"
        aria-hidden="true"
      />

      <div className="max-w-md w-full bg-maroon-dark rounded-2xl shadow-2xl border border-garnet/50 p-8 relative z-10">
        <div className="text-center mb-6">
          <div className="w-12 h-12 bg-gradient-to-br from-garnet to-flame rounded-xl flex items-center justify-center mx-auto mb-3 shadow-lg shadow-maroon/60 border border-flame/30 text-white">
            <GraduationCap className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-champagne-light tracking-tight">SIMS Portal</h1>
          <p className="text-sm text-champagne-muted mt-1">Student Information Management System</p>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 dark:bg-red-950/80 border border-rose-200 dark:border-red-800/80 flex items-start gap-2.5 text-xs text-rose-800 dark:text-red-300">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-red-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-champagne mb-1.5">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@sims.edu"
              className={`w-full px-3.5 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 transition ${
                fieldErrors.email
                  ? 'border-red-500/80 focus:ring-red-500/30 bg-red-950/40 text-red-200 placeholder:text-red-400/50'
                  : 'border-garnet/50 text-champagne-light bg-canvas-surface focus:ring-flame/30 focus:border-flame placeholder:text-champagne-dark'
              }`}
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-red-400 font-medium">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-champagne mb-1.5">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className={`w-full px-3.5 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 transition ${
                fieldErrors.password
                  ? 'border-red-500/80 focus:ring-red-500/30 bg-red-950/40 text-red-200'
                  : 'border-garnet/50 text-champagne-light bg-canvas-surface focus:ring-flame/30 focus:border-flame placeholder:text-champagne-dark'
              }`}
            />
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-red-400 font-medium">{fieldErrors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !!activeDemoRole}
            className="w-full py-2.5 px-4 rounded-lg bg-garnet text-white font-bold text-sm hover:bg-flame active:bg-maroon-dark transition shadow-md shadow-maroon/60 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2 border border-flame/30"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin text-white" />}
            <span>Sign In</span>
          </button>
        </form>

        <DemoAccounts
          onSelect={handleDemoSelect}
          loadingRole={activeDemoRole}
          disabled={loading || !!activeDemoRole}
        />
      </div>
    </div>
  );
};
