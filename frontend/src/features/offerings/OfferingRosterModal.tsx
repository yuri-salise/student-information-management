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
}

export const OfferingRosterModal: FC<OfferingRosterModalProps> = ({
  isOpen,
  onClose,
  offeringId,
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
          <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <span>Class Roster</span>
            {offering && (
              <span className="text-slate-400 font-normal ml-2">
                — {offering.course?.code} ({offering.section})
              </span>
            )}
          </div>
        </div>
      }
      description="Official student class list and enrollment status for this section."
      footer={
        <Button variant="outline" size="md" onClick={onClose}>
          Close Roster
        </Button>
      }
    >
      {isLoading ? (
        <div className="py-16 flex flex-col items-center justify-center text-slate-500 gap-3">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
          <p className="text-xs font-medium">Loading section roster...</p>
        </div>
      ) : isError ? (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <span className="font-bold block">Failed to load class roster</span>
            <span>{error instanceof Error ? error.message : 'Unknown error.'}</span>
          </div>
        </div>
      ) : !offering ? null : (
        <div className="space-y-5">
          {/* Offering Summary Card */}
          <div className="bg-slate-50 rounded-xl border border-slate-200/80 p-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-sm bg-white px-2.5 py-0.5 rounded border border-slate-200 text-slate-900">
                    {offering.course?.code} - {offering.section}
                  </span>
                  <span className="text-xs font-semibold text-slate-900">
                    {offering.course?.title}
                  </span>
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                    {offering.course?.credits} Units
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 mt-2.5">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>{offering.term?.name || offering.term?.code}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      {offering.instructor
                        ? `${offering.instructor.firstName} ${offering.instructor.lastName}`
                        : 'Unassigned Faculty'}
                    </span>
                  </div>

                  {offering.schedule && (
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{offering.schedule}</span>
                    </div>
                  )}

                  {offering.room && (
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{offering.room}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Seat Capacity Badge */}
              <div className="shrink-0 sm:text-right border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-200">
                <div className="text-xs text-slate-500 font-medium">Seat Capacity</div>
                <div className="flex items-center gap-2 sm:justify-end mt-1">
                  <span className="text-base font-bold text-slate-900">
                    {enrolledCount} / {capacity}
                  </span>
                  {isFull ? (
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-rose-100 text-rose-700 border border-rose-200">
                      FULL
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 text-[10px] font-semibold rounded-md bg-emerald-100 text-emerald-700 border border-emerald-200">
                      {Math.max(0, capacity - enrolledCount)} seats available
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Enrolled Students Table */}
          {(!offering.enrollments || offering.enrollments.length === 0) ? (
            <div className="py-12 text-center rounded-xl border border-dashed border-slate-300 p-6">
              <Users className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">No students enrolled yet</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                No students have registered for section {offering.section} in {offering.term?.code}.
              </p>
            </div>
          ) : (
            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Enrolled Students ({offering.enrollments.length})
                </span>
                <span className="text-xs text-slate-500">
                  {activeEnrollments.length} Active •{' '}
                  {offering.enrollments.length - activeEnrollments.length} Dropped
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-100/75 border-b border-slate-200 font-semibold text-slate-600">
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
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {offering.enrollments.map((enr, idx) => {
                      const student = enr.student;
                      const isDropped = enr.status === 'DROPPED';

                      return (
                        <tr
                          key={enr.id}
                          className={`hover:bg-slate-50/70 transition-colors ${
                            isDropped ? 'bg-slate-50/50 opacity-60' : ''
                          }`}
                        >
                          <td className="px-4 py-2.5 text-slate-400 font-mono text-[11px]">
                            {idx + 1}
                          </td>
                          <td className="px-4 py-2.5 font-mono font-medium text-slate-900">
                            {student?.studentNumber || 'N/A'}
                          </td>
                          <td className="px-4 py-2.5 font-medium text-slate-900">
                            {student?.lastName}, {student?.firstName}
                          </td>
                          <td className="px-4 py-2.5 text-slate-500">
                            {student?.email}
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            {student?.yearLevel ? (
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium border border-slate-200">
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
                              <span className="inline-flex items-center gap-1 font-mono text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/80">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                {enr.grade.numericGrade.toFixed(2)}{' '}
                                {enr.grade.letterGrade ? `(${enr.grade.letterGrade})` : ''}
                              </span>
                            ) : (
                              <span className="text-slate-400 italic">Pending</span>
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
