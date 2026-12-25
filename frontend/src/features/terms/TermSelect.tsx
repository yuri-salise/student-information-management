import type { FC } from 'react';
import { Select } from '../../components/ui';
import { useTerms } from './useTerms';

export const TermSelect: FC<{ value: string; onChange: (termId: string) => void }> = ({
  value,
  onChange,
}) => {
  const { data: terms = [] } = useTerms();
  return (
    <Select aria-label="Term" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">All terms</option>
      {terms.map((t) => (
        <option key={t.id} value={t.id}>
          {t.name}
          {t.isCurrent ? ' (current)' : ''}
        </option>
      ))}
    </Select>
  );
};
