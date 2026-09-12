import type { FC } from 'react';
import {
  Users,
  Calendar,
  Clock,
  MapPin,
  UserCheck,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useOffering } from './useOfferings';

export interface OfferingRosterModalProps {
  isOpen: boolean;
  onClose: () => void;
  offeringId?: string | null;
  onEnrollStudents?: (offeringId: string) => void;
}

export const OfferingRosterModal: FC<OfferingRosterModalProps> = ({
  isOpen,
  onClose,
  offeringId,
  onEnrollStudents,
}) => {
  const {
    data: offering,
    isLoading,
    isError,
    error,
  } = useOffering(isOpen ? offeringId : null);

  const activeEnrollments =
    offering?.enrollments?.filter((e) => e.status !== 'DROPPED') || [];
  const enrolledCount = activeEnrollments.length;
  const capacity = offering?.capacity ?? 0;
  const isFull = offering?.isFull ?? false;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="full"
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-garnet to-maroon border border-flame/30 flex items-center justify-center text-white shadow-xs">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <span className="text-champagne-light">Class Roster</span>
            {offering && (
              <span className="text-champagne-muted font-normal ml-2">
                — {offering.course?.code} ({offering.section})
              </span>
            )}
          </div>
        </div>
      }
      description="Official student class list and enrollment status for this section."
      footer={
        <div className="flex items-center justify-between w-full">
          {onEnrollStudents && offering && !isFull && (
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                onClose();
                onEnrollStudents(offering.id);
              }}
              leftIcon={<Users className="w-4 h-4" />}
            >
              Bulk Enroll Students into Section {offering.section}
            </Button>
          )}
          <Button variant="outline" size="md" onClick={onClose} className="ml-auto">
            Close Roster
          </Button>
        </div>
      }
    >
      {isLoading ? (
        <div className="py-16 flex flex-col items-center justify-center text-champagne-muted gap-3">
          <Loader2 className="w-8 h-8 text-flame animate-spin" />
          <p className="text-xs font-medium">Loading section roster...</p>
        </div>
      ) : isError ? (
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-600/40 text-rose-200 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="text-xs">
            <span className="font-bold block text-rose-300">Failed to load class roster</span>
            <span>{error instanceof Error ? error.message : 'Unknown error.'}</span>
          </div>
        </div>
      ) : !offering ? null : (
        <div className="space-y-5">
          {/* Offering Summary Card */}
          <div className="bg-maroon-dark/80 rounded-xl border border-garnet/30 p-4 shadow-md shadow-black/20">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-sm bg-canvas-surface px-2.5 py-0.5 rounded border border-garnet/40 text-champagne">
                    {offering.course?.code} - {offering.section}
                  </span>
                  <span className="text-xs font-semibold text-champagne-light">
                    {offering.course?.title}
                  </span>
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-rose-100 dark:bg-garnet/30 text-rose-900 dark:text-champagne border border-rose-300 dark:border-flame/40">
                    {offering.course?.credits} Units
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-champagne-muted mt-2.5">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-flame" />
                    <span>{offering.term?.name || offering.term?.code}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-flame" />
                    <span>
                      {offering.instructor
                        ? `${offering.instructor.firstName} ${offering.instructor.lastName}`
                        : 'Unassigned Faculty'}
                    </span>
                  </div>

                  {offering.schedule && (
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-flame" />
                      <span>{offering.schedule}</span>
                    </div>
                  )}

                  {offering.room && (
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-flame" />
                      <span>{offering.room}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Seat Capacity Badge */}
              <div className="shrink-0 sm:text-right border-t sm:border-t-0 pt-3 sm:pt-0 border-garnet/20">
                <div className="text-xs text-champagne-muted font-medium">Seat Capacity</div>
                <div className="flex items-center gap-2 sm:justify-end mt-1">
                  <span className="text-base font-bold text-champagne-light">
                    {enrolledCount} / {capacity}
                  </span>
                  {isFull ? (
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-rose-950/60 text-rose-300 border border-rose-500/40">
                      FULL
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 text-[10px] font-semibold rounded-md bg-emerald-950/60 text-emerald-300 border border-emerald-500/40">
                      {Math.max(0, capacity - enrolledCount)} seats available
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Enrolled Students Table */}
          {(!offering.enrollments || offering.enrollments.length === 0) ? (
            <div className="py-12 text-center rounded-xl border border-dashed border-garnet/40 bg-canvas-surface/40 p-6">
              <Users className="w-8 h-8 text-garnet mx-auto mb-2" />
              <p className="text-sm font-semibold text-champagne">No students enrolled yet</p>
              <p className="text-xs text-champagne-muted mt-1 max-w-sm mx-auto">
                No students have registered for section {offering.section} in {offering.term?.code}.
              </p>
            </div>
          ) : (
            <div className="border border-garnet/30 rounded-xl overflow-hidden shadow-md bg-canvas-surface/40">
              <div className="px-4 py-3 bg-maroon-dark border-b border-garnet/30 flex items-center justify-between">
                <span className="text-xs font-bold text-champagne uppercase tracking-wider">
                  Enrolled Students ({offering.enrollments.length})
                </span>
                <span className="text-xs text-champagne-muted">
                  {activeEnrollments.length} Active •{' '}
                  {offering.enrollments.length - activeEnrollments.length} Dropped
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-champagne">
                  <thead className="bg-maroon-dark/90 border-b border-garnet/30 font-semibold text-champagne-muted">
                    <tr>
                      <th className="px-4 py-2.5">#</th>
                      <th className="px-4 py-2.5">Student ID</th>
                      <th className="px-4 py-2.5">Student Name</th>
                      <th className="px-4 py-2.5">Email</th>
                      <th className="px-4 py-2.5 text-center">Year Level</th>
                      <th className="px-4 py-2.5 text-center">Status</th>
                      <th className="px-4 py-2.5 text-right">Academic Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-garnet/20 bg-canvas-surface/70">
                    {offering.enrollments.map((enr, idx) => {
                      const student = enr.student;
                      const isDropped = enr.status === 'DROPPED';

                      return (
                        <tr
                          key={enr.id}
                          className={`hover:bg-maroon-dark/50 transition-colors ${
                            isDropped ? 'opacity-50' : ''
                          }`}
                        >
                          <td className="px-4 py-2.5 text-champagne-muted font-mono text-[11px]">
                            {idx + 1}
                          </td>
                          <td className="px-4 py-2.5 font-mono font-medium text-champagne">
                            {student?.studentNumber || 'N/A'}
                          </td>
                          <td className="px-4 py-2.5 font-medium text-champagne">
                            {student?.lastName}, {student?.firstName}
                          </td>
                          <td className="px-4 py-2.5 text-champagne-muted">
                            {student?.email}
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            {student?.yearLevel ? (
                              <span className="px-2 py-0.5 rounded-full bg-maroon-dark/60 text-champagne text-[11px] font-medium border border-garnet/40">
                                Year {student.yearLevel}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <StatusBadge status={enr.status} size="sm" />
                          </td>
                          <td className="px-4 py-2.5 text-right font-medium">
                            {enr.grade ? (
                              <span className="inline-flex items-center gap-1 font-mono text-emerald-300 font-bold bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/40">
                                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                {enr.grade.numericGrade.toFixed(2)}{' '}
                                {enr.grade.letterGrade ? `(${enr.grade.letterGrade})` : ''}
                              </span>
                            ) : (
                              <span className="text-champagne-muted/60 italic">Pending</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};
