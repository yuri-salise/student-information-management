import type { FC } from 'react';
import { Search, X } from 'lucide-react';

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  className?: string;
}

/** The label is also the placeholder, so the field says what it searches. */
export const SearchInput: FC<SearchInputProps> = ({ value, onChange, label, className = '' }) => (
  <div className={`relative ${className}`}>
    <Search
      className="pointer-events-none absolute inset-y-0 left-3 my-auto size-4 text-muted"
      aria-hidden="true"
    />
    <input
      type="text"
      role="searchbox"
      aria-label={label}
      placeholder={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="field px-9!"
    />
    {value && (
      <button
        type="button"
        onClick={() => onChange('')}
        aria-label="Clear search"
        className="absolute inset-y-0 right-1 my-auto grid size-8 place-items-center rounded text-muted hover:text-ink"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    )}
  </div>
);
