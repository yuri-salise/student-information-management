import { useState, useEffect, type FC, type FormEvent } from 'react';
import { ShieldCheck, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { AppError } from '../../api/errors';
import { useProvisionStudentAccount } from '../users/useUsers';
import type { Student } from '../../types';

export interface ProvisionAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student | null;
  onSuccess?: () => void;
}

export const ProvisionAccountModal: FC<ProvisionAccountModalProps> = ({
  isOpen,
  onClose,
  student,
  onSuccess,
}) => {
  const provisionMutation = useProvisionStudentAccount();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && student) {
      setEmail(student.email || '');
      setPassword('');
      setShowPassword(false);
      setError(null);
    }
  }, [isOpen, student]);

  if (!student) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    try {
      await provisionMutation.mutateAsync({
        studentId: student.id,
        data: {
          password,
          email: email.trim() !== student.email ? email.trim() : undefined,
        },
      });
      onSuccess?.();
      onClose();
    } catch (err: any) {
      if (err instanceof AppError) {
        setError(err.message || 'Failed to provision student portal account.');
      } else {
        setError('Network error or server unavailable. Please try again.');
      }
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Provision Student Portal Login"
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3.5 rounded-lg bg-canvas-surface/60 border border-maroon/60 space-y-1 text-xs">
          <div className="flex justify-between">
            <span className="text-champagne/60">Student:</span>
            <span className="font-semibold text-champagne">
              {student.firstName} {student.lastName}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-champagne/60">Student No:</span>
            <span className="font-mono text-champagne">{student.studentNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-champagne/60">Primary Email:</span>
            <span className="text-champagne">{student.email}</span>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <Input
          label="Portal Login Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          helperText="Defaults to student primary email."
        />

        <div className="space-y-1">
          <label className="block text-sm font-medium text-champagne">
            Initial Password <span className="text-flame">*</span>
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min. 6 characters"
              required
              className="w-full px-3.5 py-2 pr-10 rounded-lg bg-maroon-dark/60 border border-maroon/60 text-champagne placeholder-champagne/40 focus:outline-none focus:ring-1 focus:ring-flame text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-champagne/60 hover:text-champagne transition-colors"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-maroon/60">
          <Button type="button" variant="ghost" onClick={onClose} disabled={provisionMutation.isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={provisionMutation.isPending}
            className="flex items-center gap-1.5"
          >
            <ShieldCheck className="w-4 h-4" />
            Create Login Account
          </Button>
        </div>
      </form>
    </Modal>
  );
};
