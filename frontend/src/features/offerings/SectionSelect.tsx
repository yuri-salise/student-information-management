import type { FC } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Select } from '../../components/ui';
import { useOfferings } from './useOfferings';

export interface SectionSelectProps {
  termId: string;
  value: string;
  onChange: (sectionId: string) => void;
  /** The first option, which stands for no section. */
  emptyLabel?: string;
}

/** The sections of one term. An instructor is offered only their own. */
export const SectionSelect: FC<SectionSelectProps> = ({
  termId,
  value,
  onChange,
  emptyLabel = 'All sections',
}) => {
  const { user } = useAuth();
  // shortcut: the API returns 100 at most, so a term is needed first; add paging past 100 sections
  const { data, error } = useOfferings(
    {
      termId,
      instructorId: user?.role === 'INSTRUCTOR' ? user.id : undefined,
      sortBy: 'course',
      sortOrder: 'asc',
      limit: 100,
    },
    !!termId,
  );

  return (
    <Select
      aria-label="Section"
      value={value}
      disabled={!termId}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">
        {error
          ? 'Sections could not be loaded'
          : !termId
            ? 'Choose a term first'
            : data?.data.length === 0
              ? 'No sections in this term'
              : emptyLabel}
      </option>
      {data?.data.map((o) => (
        <option key={o.id} value={o.id}>
          {o.course.code} {o.section}, {o.course.title}
        </option>
      ))}
    </Select>
  );
};
