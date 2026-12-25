import { useState, type FC } from 'react';
import { SearchSelect } from '../../components/ui/SearchSelect';
import { useDebounced } from '../../hooks/useListState';
import { listName } from '../../utils';
import { useStudent, useStudents } from './useStudents';
import type { StudentStatus } from '../../types';

export interface StudentSearchSelectProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (studentId: string) => void;
  status?: StudentStatus;
  disabled?: boolean;
  required?: boolean;
  error?: string;
}

export const StudentSearchSelect: FC<StudentSearchSelectProps> = ({
  value,
  onChange,
  status,
  ...props
}) => {
  const [search, setSearch] = useState('');
  const debounced = useDebounced(search.trim(), 250);
  const { data: selected } = useStudent(value);
  const { data, isFetching, isError } = useStudents({
    search: debounced || undefined,
    status,
    sortBy: 'lastName',
    limit: 15,
  });

  return (
    <SearchSelect
      {...props}
      placeholder="Search by name, number or email"
      selected={value ? (selected ?? null) : null}
      options={data?.data ?? []}
      isLoading={isFetching || search.trim() !== debounced}
      isError={isError}
      search={search}
      onSearch={setSearch}
      onSelect={(student) => onChange(student?.id ?? '')}
      describe={(s) => ({
        title: listName(s),
        detail: `${s.studentNumber}, ${s.program?.code ?? 'no program'}, year ${s.yearLevel}`,
      })}
    />
  );
};
