import type { FC } from 'react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Sparkles } from 'lucide-react';

export interface PlaceholderPageProps {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  taskReference: string;
  allowedRoles?: string[];
}

export const PlaceholderPage: FC<PlaceholderPageProps> = ({
  title,
  subtitle,
  icon: Icon,
  taskReference,
  allowedRoles,
}) => {
  const { user } = useAuth();

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-2xs">
            <Icon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{title}</h1>
            <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
            <Sparkles className="w-3.5 h-3.5" />
            {taskReference}
          </span>
        </div>
      </div>

      {/* Content Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-8 shadow-xs text-center max-w-2xl mx-auto my-8">
        <div className="w-16 h-16 rounded-2xl bg-indigo-50/70 border border-indigo-100 flex items-center justify-center text-indigo-600 mx-auto mb-4">
          <Icon className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 mb-2">{title} Module</h2>
        <p className="text-sm text-slate-600 leading-relaxed mb-6">
          This feature module is ready to be connected to the backend API during {taskReference}.
          Layout shell, route guarding, and role-aware navigation are operational.
        </p>

        <div className="inline-flex flex-col sm:flex-row items-center gap-2 text-xs text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-200">
          <span>Active Role: <strong className="text-slate-800">{user?.role}</strong></span>
          <span className="hidden sm:inline">&bull;</span>
          <span>Access: <strong className="text-slate-800">{allowedRoles ? allowedRoles.join(', ') : 'All Roles'}</strong></span>
        </div>
      </div>
    </div>
  );
};
