import { useState, type FC, type ReactNode } from 'react';
import { useAuth } from '../../context/AuthContext';
import { FormDialog, Notice, SearchInput } from '../../components/ui';
import { useDebounced } from '../../hooks/useListState';
import { count, listName } from '../../utils';
import { useCurrentTerm } from '../terms/useTerms';
import { TermSelect } from '../terms/TermSelect';
import { useOffering, useOfferings } from '../offerings/useOfferings';
import { StudentSearchSelect } from '../students/StudentSearchSelect';
import { useStudents } from '../students/useStudents';
import { useBulkEnrollment, useEnrollments } from './useEnrollments';
import type { BulkEnrollmentDto, CourseOffering } from '../../types';

export interface EnrollModalProps {
  /** Given: put several students into this section. Left out: put one student into several. */
  section?: CourseOffering;
  onClose: () => void;
  onSaved: (message: string) => void;
}

interface PickerRow {
  id: string;
  title: string;
  detail: string;
  /** Why this row cannot be picked, for example "Full". */
  blocked?: string;
  aside?: string;
}

const PickList = ({
  label,
  rows,
  picked,
  onToggle,
  empty,
}: {
  label: string;
  rows: PickerRow[];
  picked: Set<string>;
  onToggle: (id: string) => void;
  empty: ReactNode;
}) => (
  <fieldset className="rounded-md border border-line">
    <legend className="sr-only">{label}</legend>
    <div className="max-h-80 divide-y divide-line overflow-y-auto">
      {rows.map((row) => (
        <label
          key={row.id}
          className={`flex items-center gap-3 px-3 py-2 ${row.blocked ? 'text-muted' : 'cursor-pointer hover:bg-sunken'}`}
        >
          <input
            type="checkbox"
            checked={picked.has(row.id)}
            disabled={!!row.blocked}
            onChange={() => onToggle(row.id)}
            className="size-4 shrink-0 accent-accent"
          />
          <span className="min-w-0 flex-1">
            <span className="block font-medium">{row.title}</span>
            <span className="block text-muted">{row.detail}</span>
          </span>
          <span className="shrink-0 text-right text-muted tabular-nums">
            {row.blocked ?? row.aside}
          </span>
        </label>
      ))}
      {rows.length === 0 && <p className="px-3 py-6 text-center text-muted">{empty}</p>}
    </div>
  </fieldset>
);

/** What both ways of enrolling share: the picked ids, the request, and what was refused. */
function useBulkPick(onSaved: (message: string) => void, onClose: () => void) {
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [refused, setRefused] = useState<{ enrolled: number; reasons: string[] } | null>(null);
  const bulk = useBulkEnrollment();

  return {
    picked,
    setPicked,
    error,
    refused,
    isSaving: bulk.isPending,
    toggle: (id: string) =>
      setPicked((prev) => {
        const next = new Set(prev);
        if (!next.delete(id)) next.add(id);
        return next;
      }),
    submit: async (dto: BulkEnrollmentDto, message: string) => {
      setError(null);
      setRefused(null);
      try {
        const result = await bulk.mutateAsync(dto);
        if (result.errors.length === 0) {
          onSaved(message);
          onClose();
        } else {
          setRefused({ enrolled: result.enrolledCount, reasons: result.errors });
          setPicked(new Set());
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Enrollment failed. Try again.');
      }
    },
  };
}

const Refused = ({ refused }: { refused: { enrolled: number; reasons: string[] } | null }) =>
  refused && (
    <Notice
      tone="warn"
      title={
        refused.enrolled > 0
          ? `${refused.enrolled} enrolled, ${refused.reasons.length} refused`
          : 'Nothing was enrolled'
      }
    >
      <ul className="mt-1 list-disc pl-4">
        {refused.reasons.map((reason, i) => (
          <li key={i}>{reason}</li>
        ))}
      </ul>
    </Notice>
  );

const EnrollStudents: FC<Required<EnrollModalProps>> = ({ section, onClose, onSaved }) => {
  const pick = useBulkPick(onSaved, onClose);
  const [search, setSearch] = useState('');
  const { data: detail } = useOffering(section.id);
  const students = useStudents({
    search: useDebounced(search.trim()) || undefined,
    status: 'ACTIVE',
    sortBy: 'lastName',
    limit: 50,
  });
  const enrolled = new Set(
    detail?.enrollments?.filter((e) => e.status !== 'DROPPED').map((e) => e.studentId),
  );
  const seats = detail?.availableSeats ?? section.availableSeats;
  const tooMany = pick.picked.size > seats;

  return (
    <FormDialog
      title={`Enroll students in ${section.course.code} ${section.section}`}
      description={`${count(seats, 'seat')} left`}
      size="lg"
      submitText={pick.picked.size > 0 ? `Enroll ${count(pick.picked.size, 'student')}` : 'Enroll'}
      canSubmit={pick.picked.size > 0 && !tooMany}
      isSaving={pick.isSaving}
      error={pick.error}
      onClose={onClose}
      onSubmit={(e) => {
        e.preventDefault();
        pick.submit(
          { courseOfferingId: section.id, studentIds: [...pick.picked] },
          `Enrolled ${count(pick.picked.size, 'student')} in ${section.course.code} ${section.section}.`,
        );
      }}
    >
      <Refused refused={pick.refused} />
      <SearchInput
        value={search}
        onChange={setSearch}
        label="Search name, student number or email"
      />
      {tooMany && (
        <Notice tone="warn">
          {pick.picked.size} students are picked, but only {count(seats, 'seat')} left.
        </Notice>
      )}
      <PickList
        label="Students"
        picked={pick.picked}
        onToggle={pick.toggle}
        rows={(students.data?.data ?? []).map((s) => ({
          id: s.id,
          title: listName(s),
          detail: `${s.studentNumber}, ${s.program?.code ?? 'no program'}, year ${s.yearLevel}`,
          blocked: enrolled.has(s.id) ? 'Enrolled' : undefined,
        }))}
        empty={
          students.error?.message ??
          (students.isLoading ? 'Loading students' : 'No active student matches this search')
        }
      />
    </FormDialog>
  );
};

const EnrollInSections: FC<EnrollModalProps> = ({ onClose, onSaved }) => {
  const { user } = useAuth();
  const isStudent = user?.role === 'STUDENT';
  const pick = useBulkPick(onSaved, onClose);
  const { data: currentTerm } = useCurrentTerm();

  const [chosenStudent, setChosenStudent] = useState('');
  const [chosenTerm, setChosenTerm] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const studentId = isStudent ? (user.student?.id ?? '') : chosenStudent;
  const termId = (isStudent ? null : chosenTerm) ?? currentTerm?.id ?? '';

  const sections = useOfferings(
    { termId, sortBy: 'course', sortOrder: 'asc', limit: 100 },
    !!termId,
  );
  const { data: existing } = useEnrollments(
    { studentId, termId, limit: 100 },
    !!studentId && !!termId,
  );
  const taken = new Set(
    existing?.data
      .filter((e) => e.status !== 'DROPPED')
      .map((e) => e.courseOffering.courseId),
  );

  const all = sections.data?.data ?? [];
  const needle = search.trim().toLowerCase();
  const visible = all.filter((o) =>
    `${o.course.code} ${o.section} ${o.course.title}`.toLowerCase().includes(needle),
  );
  const units = all
    .filter((o) => pick.picked.has(o.id))
    .reduce((sum, o) => sum + o.course.credits, 0);

  return (
    <FormDialog
      title={isStudent ? 'Enroll in classes' : 'Enroll a student'}
      description={isStudent ? currentTerm?.name : undefined}
      size="lg"
      submitText={
        pick.picked.size > 0
          ? `Enroll in ${count(pick.picked.size, 'class', 'classes')}, ${count(units, 'unit')}`
          : 'Enroll'
      }
      canSubmit={!!studentId && pick.picked.size > 0}
      isSaving={pick.isSaving}
      error={pick.error}
      onClose={onClose}
      onSubmit={(e) => {
        e.preventDefault();
        pick.submit(
          { studentId, courseOfferingIds: [...pick.picked] },
          `Enrolled in ${count(pick.picked.size, 'class', 'classes')}.`,
        );
      }}
    >
      <Refused refused={pick.refused} />
      {!isStudent && (
        <StudentSearchSelect
          label="Student"
          required
          status="ACTIVE"
          value={chosenStudent}
          onChange={(id) => {
            setChosenStudent(id);
            pick.setPicked(new Set());
          }}
        />
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        <SearchInput
          value={search}
          onChange={setSearch}
          label="Search course or section"
          className={isStudent ? 'sm:col-span-2' : ''}
        />
        {!isStudent && (
          <TermSelect
            value={termId}
            onChange={(id) => {
              setChosenTerm(id);
              pick.setPicked(new Set());
            }}
          />
        )}
      </div>
      <PickList
        label="Classes"
        picked={pick.picked}
        onToggle={pick.toggle}
        rows={visible.map((o) => ({
          id: o.id,
          title: `${o.course.code} ${o.section}, ${o.course.title}`,
          detail: [count(o.course.credits, 'unit'), o.schedule || 'schedule not set', o.room]
            .filter(Boolean)
            .join(', '),
          blocked: taken.has(o.courseId) ? 'Enrolled' : o.isFull ? 'Full' : undefined,
          aside: count(o.availableSeats, 'seat'),
        }))}
        empty={
          sections.error?.message ??
          (!termId
            ? 'Choose a term'
            : sections.isLoading
              ? 'Loading classes'
              : 'No class matches this search')
        }
      />
    </FormDialog>
  );
};

export const EnrollModal: FC<EnrollModalProps> = ({ section, ...props }) =>
  section ? <EnrollStudents section={section} {...props} /> : <EnrollInSections {...props} />;
