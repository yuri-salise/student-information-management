import type { FC } from 'react';
import { Link } from 'react-router-dom';
import { DataTable } from '../../components/data';
import { Button, Modal, StatusBadge } from '../../components/ui';
import { fullName, gradeText, listName, rosterByName } from '../../utils';
import { useOffering } from './useOfferings';

export interface OfferingRosterModalProps {
  offeringId: string;
  onClose: () => void;
  /** Left out when the section is full or the user may not enroll others. */
  onEnroll?: () => void;
}

export const OfferingRosterModal: FC<OfferingRosterModalProps> = ({
  offeringId,
  onClose,
  onEnroll,
}) => {
  const { data: o, isLoading, error, refetch } = useOffering(offeringId);

  return (
    <Modal
      title={o ? `${o.course.code} ${o.section}` : 'Class list'}
      description={
        o &&
        [
          o.course.title,
          fullName(o.instructor) || 'No instructor',
          o.schedule,
          o.room,
          `${o.enrolledCount} of ${o.capacity} seats taken`,
        ]
          .filter(Boolean)
          .join(', ')
      }
      size="xl"
      onClose={onClose}
      footer={
        <>
          {onEnroll && (
            <Button variant="outline" onClick={onEnroll}>
              Enroll students
            </Button>
          )}
          <Link
            to={`/grades?section=${offeringId}`}
            className="inline-flex min-h-9.5 items-center rounded-md bg-accent px-3.5 font-medium text-white hover:bg-accent-hover"
          >
            Open grade sheet
          </Link>
        </>
      }
    >
      <DataTable
        caption="Class list"
        data={rosterByName(o)}
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        emptyMessage="Nobody is enrolled yet"
        columns={[
          {
            id: 'student',
            header: 'Student',
            cell: (e) => (
              <>
                <span className="font-medium">{listName(e.student)}</span>
                <span className="block text-muted">{e.student.email}</span>
              </>
            ),
          },
          {
            id: 'number',
            header: 'Number',
            className: 'whitespace-nowrap tabular-nums',
            cell: (e) => e.student.studentNumber,
          },
          { id: 'year', header: 'Year', align: 'right', cell: (e) => e.student.yearLevel },
          { id: 'status', header: 'Status', cell: (e) => <StatusBadge status={e.status} /> },
          {
            id: 'grade',
            header: 'Grade',
            align: 'right',
            cell: (e) => gradeText(e.grade) ?? <span className="text-muted">Not yet</span>,
          },
        ]}
      />
    </Modal>
  );
};
