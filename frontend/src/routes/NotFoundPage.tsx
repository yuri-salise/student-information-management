import type { FC } from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const NotFoundPage: FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-12 text-center animate-in fade-in duration-150">
      <div className="w-16 h-16 bg-slate-100 text-slate-600 rounded-2xl flex items-center justify-center mb-4 shadow-2xs">
        <Compass className="w-8 h-8" aria-hidden="true" />
      </div>
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 mb-3">
        404 Not Found
      </div>
      <h2 className="text-2xl font-bold text-slate-900 tracking-tight mb-2">
        Page Not Found
      </h2>
      <p className="text-sm text-slate-600 max-w-md mb-6 leading-relaxed">
        The requested page does not exist or has been moved. Use the button below to return to the dashboard.
      </p>
      <Button
        onClick={() => navigate('/dashboard')}
        leftIcon={<ArrowLeft className="w-4 h-4" />}
        variant="primary"
      >
        Return to Dashboard
      </Button>
    </div>
  );
};
