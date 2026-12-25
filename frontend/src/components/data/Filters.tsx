import type { ReactNode } from 'react';
import { Button } from '../ui/Button';
import { SearchInput } from '../ui/SearchInput';

export interface FiltersProps {
  search?: { value: string; onChange: (value: string) => void; label: string };
  /** Selects, laid out in a row on a desk and two per line on a phone. */
  children?: ReactNode;
  /** Shown only while a filter is on. */
  onClear?: () => void;
}

export const Filters = ({ search, children, onClear }: FiltersProps) => (
  <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
    {search && <SearchInput {...search} className="lg:max-w-sm lg:flex-1" />}
    {children && (
      <div className="grid grid-cols-2 gap-2 lg:flex lg:flex-1 lg:[&>*]:w-auto lg:[&>*]:max-w-60 lg:[&>*]:min-w-34">
        {children}
      </div>
    )}
    {onClear && (
      <Button variant="ghost" onClick={onClear} className="self-start lg:self-auto">
        Clear filters
      </Button>
    )}
  </div>
);
