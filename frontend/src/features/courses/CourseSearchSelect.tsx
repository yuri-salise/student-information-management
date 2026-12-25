import { useState, type FC } from 'react';
import { SearchSelect } from '../../components/ui/SearchSelect';
import { useDebounced } from '../../hooks/useListState';
import { useCourse, useCourses } from './useCourses';

export interface CourseSearchSelectProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (courseId: string) => void;
  disabled?: boolean;
  required?: boolean;
  error?: string;
}

export const CourseSearchSelect: FC<CourseSearchSelectProps> = ({ value, onChange, ...props }) => {
  const [search, setSearch] = useState('');
  const debounced = useDebounced(search.trim(), 250);
  const { data: selected } = useCourse(value);
  const { data, isFetching, isError } = useCourses({
    search: debounced || undefined,
    sortBy: 'code',
    limit: 15,
  });

  return (
    <SearchSelect
      {...props}
      placeholder="Search by course code or title"
      selected={value ? (selected ?? null) : null}
      options={data?.data ?? []}
      isLoading={isFetching || search.trim() !== debounced}
      isError={isError}
      search={search}
      onSearch={setSearch}
      onSelect={(course) => onChange(course?.id ?? '')}
      describe={(c) => ({ title: `${c.code} ${c.title}`, detail: c.department })}
    />
  );
};
