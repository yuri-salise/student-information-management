import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { Field } from './Field';

export interface SearchSelectProps<T extends { id: string }> {
  id?: string;
  label?: ReactNode;
  /** Used as the accessible name when there is no visible label. */
  placeholder: string;
  selected: T | null;
  options: T[];
  search: string;
  onSearch: (text: string) => void;
  onSelect: (item: T | null) => void;
  describe: (item: T) => { title: string; detail?: string };
  isLoading?: boolean;
  isError?: boolean;
  disabled?: boolean;
  required?: boolean;
  error?: string;
  helperText?: string;
}

/** Combobox over a server search. The caller owns the query; this owns focus and keys. */
export function SearchSelect<T extends { id: string }>({
  id,
  label,
  placeholder,
  selected,
  options,
  search,
  onSearch,
  onSelect,
  describe,
  isLoading,
  isError,
  disabled,
  required,
  error,
  helperText,
}: SearchSelectProps<T>) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const listId = `${inputId}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(0);
  const current = Math.min(active, options.length - 1);

  const choose = (item: T | null) => {
    onSelect(item);
    onSearch('');
    setIsOpen(false);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) return setIsOpen(true);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      const next = Math.max(0, Math.min(options.length - 1, current + step));
      setActive(next);
      document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && isOpen) {
      e.preventDefault();
      // While the search runs, the first row still belongs to the last search
      if (!isLoading && options[current]) choose(options[current]);
    } else if (e.key === 'Escape' && isOpen) {
      // Closes the list only, not the dialog around it
      e.preventDefault();
      e.stopPropagation();
      setIsOpen(false);
      onSearch('');
    }
  };

  return (
    <Field id={inputId} label={label} required={required} error={error} helperText={helperText}>
      <div className="relative">
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-label={label ? undefined : placeholder}
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={isOpen && options[current] ? `${listId}-${current}` : undefined}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-error` : undefined}
          disabled={disabled}
          placeholder={isOpen && selected ? describe(selected).title : placeholder}
          value={isOpen ? search : selected ? describe(selected).title : ''}
          onChange={(e) => {
            setIsOpen(true);
            setActive(0);
            onSearch(e.target.value);
          }}
          onClick={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            setIsOpen(false);
            onSearch('');
          }}
          className="field pr-9!"
        />
        {selected && !disabled ? (
          <button
            type="button"
            onClick={() => {
              choose(null);
              inputRef.current?.focus();
            }}
            aria-label={`Clear ${describe(selected).title}`}
            className="absolute inset-y-0 right-1 my-auto grid size-8 place-items-center rounded text-muted hover:text-ink"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : (
          <ChevronDown
            className="pointer-events-none absolute inset-y-0 right-2.5 my-auto size-4 text-muted"
            aria-hidden="true"
          />
        )}

        {isOpen && (
          <ul
            id={listId}
            role="listbox"
            aria-label={placeholder}
            // Keeps focus in the input, so blur does not close the list before the click lands
            onMouseDown={(e) => e.preventDefault()}
            className="absolute inset-x-0 z-30 mt-1 max-h-72 overflow-y-auto rounded-md border border-line bg-surface p-1 shadow-lg"
          >
            {options.map((item, i) => {
              const { title, detail } = describe(item);
              return (
                <li
                  key={item.id}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === current}
                  onMouseMove={() => setActive(i)}
                  onClick={() => choose(item)}
                  className={`rounded px-2.5 py-1.5 ${i === current ? 'bg-sunken' : ''}`}
                >
                  <span className="block">{title}</span>
                  {detail && <span className="block text-xs text-muted">{detail}</span>}
                </li>
              );
            })}
            {options.length === 0 && (
              <li role="presentation" className="px-2.5 py-2 text-muted">
                {isError
                  ? 'The search failed. Type again to retry.'
                  : isLoading
                    ? 'Searching'
                    : 'Nothing matches. Try fewer letters.'}
              </li>
            )}
          </ul>
        )}
      </div>
    </Field>
  );
}
