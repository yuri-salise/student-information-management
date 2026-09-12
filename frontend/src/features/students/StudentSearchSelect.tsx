import {
  useState,
  useEffect,
  useRef,
  useCallback,
  type FC,
  type KeyboardEvent,
} from 'react';
import { Search, X, Loader2, Check, ArrowRight } from 'lucide-react';
import { useStudents, useStudent } from './useStudents';
import type { Student, StudentStatus } from '../../types';

export interface StudentSearchSelectProps {
  id?: string;
  name?: string;
  label?: string;
  value?: string | null;
  onChange: (studentId: string, student: Student | null) => void;
  status?: StudentStatus;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  helperText?: string;
  error?: string | null;
  className?: string;
  compact?: boolean;
}

export const StudentSearchSelect: FC<StudentSearchSelectProps> = ({
  id = 'student-search-select',
  label,
  value,
  onChange,
  status = 'ACTIVE',
  placeholder = 'Search by student #, name, or email...',
  disabled = false,
  required = false,
  helperText,
  error,
  className = '',
  compact = false,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // Debounce search query by 250ms
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchTerm.trim());
    }, 250);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Fetch current student if value is provided and not in search cache
  const { data: currentStudent, isLoading: isLoadingCurrent } = useStudent(value || undefined);

  // Fetch students matching search or active list
  const { data: studentsResult, isLoading: isSearching } = useStudents({
    search: debouncedQuery || undefined,
    status: status || 'ACTIVE',
    limit: 15,
  });

  const studentsList = studentsResult?.data || [];

  // Reset highlight index when results change
  useEffect(() => {
    setHighlightedIndex(-1);
  }, [studentsList]);

  // Handle outside click to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectStudent = useCallback(
    (student: Student) => {
      onChange(student.id, student);
      setSearchTerm('');
      setDebouncedQuery('');
      setIsOpen(false);
    },
    [onChange],
  );

  const handleClear = useCallback(() => {
    onChange('', null);
    setSearchTerm('');
    setDebouncedQuery('');
    setIsOpen(false);
    setTimeout(() => inputRef.current?.focus(), 50);
  }, [onChange]);

  // Keyboard navigation
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev < studentsList.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : studentsList.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIndex >= 0 && highlightedIndex < studentsList.length) {
        handleSelectStudent(studentsList[highlightedIndex]);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
    }
  };

  // Scroll highlighted item into view
  useEffect(() => {
    if (highlightedIndex >= 0 && listRef.current) {
      const highlightedEl = listRef.current.children[highlightedIndex] as HTMLElement;
      if (highlightedEl) {
        highlightedEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [highlightedIndex]);

  // Render full selected card mode (for forms & modals when not compact)
  if (!compact && currentStudent && value) {
    return (
      <div className={`space-y-1.5 ${className}`}>
        {label && (
          <label className="block text-xs font-semibold text-champagne uppercase tracking-wider">
            {label}
            {required && <span className="text-flame ml-1">*</span>}
          </label>
        )}
        <div className="p-3 rounded-xl bg-canvas-surface border border-garnet/40 shadow-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-garnet to-flame flex items-center justify-center text-white font-bold text-sm shadow-md shrink-0">
              {currentStudent.firstName[0]}
              {currentStudent.lastName[0]}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-sm text-champagne-light truncate">
                  {currentStudent.lastName}, {currentStudent.firstName}
                </span>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-rose-100 dark:bg-garnet/30 text-rose-900 dark:text-champagne font-bold border border-garnet/30">
                  {currentStudent.studentNumber}
                </span>
              </div>
              <div className="text-xs text-champagne-muted truncate mt-0.5">
                {currentStudent.program?.code ? `${currentStudent.program.code} • ` : ''}
                Year {currentStudent.yearLevel} • {currentStudent.email}
              </div>
            </div>
          </div>
          {!disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="px-2.5 py-1.5 rounded-lg border border-garnet/30 text-xs font-medium text-champagne hover:text-white hover:bg-garnet transition-colors shrink-0 flex items-center gap-1 cursor-pointer"
              title="Change Student"
            >
              <X className="w-3.5 h-3.5" />
              <span>Change</span>
            </button>
          )}
        </div>
        {helperText && <p className="text-xs text-champagne-muted">{helperText}</p>}
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`relative space-y-1 ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-champagne uppercase tracking-wider"
        >
          {label}
          {required && <span className="text-flame ml-1">*</span>}
        </label>
      )}

      {/* Input container */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-champagne-muted">
          {isSearching || isLoadingCurrent ? (
            <Loader2 className="w-4 h-4 animate-spin text-flame" />
          ) : (
            <Search className="w-4 h-4" />
          )}
        </div>

        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-controls={`${id}-list`}
          disabled={disabled}
          value={
            isOpen
              ? searchTerm
              : compact && currentStudent
                ? `${currentStudent.studentNumber} — ${currentStudent.lastName}, ${currentStudent.firstName}`
                : searchTerm
          }
          onChange={(e) => {
            setSearchTerm(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={() => {
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={
            compact && currentStudent
              ? `${currentStudent.studentNumber} — ${currentStudent.lastName}, ${currentStudent.firstName}`
              : placeholder
          }
          className={`w-full pl-9 pr-8 py-2 rounded-xl bg-canvas-root border text-xs sm:text-sm text-champagne-light placeholder:text-champagne-muted/70 transition-all duration-200 outline-none ${
            error
              ? 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200'
              : 'border-garnet/30 focus:border-flame focus:ring-1 focus:ring-flame hover:border-garnet/60'
          } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
        />

        {/* Clear or Dropdown Toggle Action */}
        <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center">
          {value || searchTerm ? (
            <button
              type="button"
              disabled={disabled}
              onClick={handleClear}
              className="p-1 rounded text-champagne-muted hover:text-champagne-light transition-colors cursor-pointer"
              title="Clear selection"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Helper text or Error message */}
      {error ? (
        <p className="text-xs text-red-600 dark:text-red-400 font-medium">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-champagne-muted">{helperText}</p>
      ) : null}

      {/* Floating Results Popover */}
      {isOpen && (
        <div
          id={`${id}-list`}
          className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-canvas-surface border border-garnet/40 rounded-xl shadow-2xl overflow-hidden animate-scale-in max-h-72 flex flex-col"
        >
          <div className="px-3 py-2 bg-maroon-dark/40 border-b border-garnet/20 flex items-center justify-between text-[11px] font-semibold text-champagne-muted">
            <span>
              {debouncedQuery
                ? `Results for "${debouncedQuery}"`
                : 'Active Students (Type to search thousands)'}
            </span>
            <span>{studentsList.length} found</span>
          </div>

          <ul ref={listRef} className="overflow-y-auto divide-y divide-garnet/10 flex-1 py-1">
            {isSearching ? (
              <li className="p-4 text-center text-xs text-champagne-muted flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-flame" />
                <span>Searching student records...</span>
              </li>
            ) : studentsList.length === 0 ? (
              <li className="p-4 text-center text-xs text-champagne-muted">
                {debouncedQuery
                  ? `No active students found matching "${debouncedQuery}"`
                  : 'No active students found in the database.'}
              </li>
            ) : (
              studentsList.map((student, index) => {
                const isSelected = student.id === value;
                const isHighlighted = index === highlightedIndex;

                return (
                  <li
                    key={student.id}
                    onClick={() => handleSelectStudent(student)}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    className={`px-3 py-2.5 flex items-center justify-between gap-2.5 cursor-pointer transition-colors text-xs ${
                      isSelected
                        ? 'bg-garnet/20 text-white font-medium'
                        : isHighlighted
                          ? 'bg-maroon-dark/60 text-champagne-light'
                          : 'hover:bg-maroon-dark/40 text-champagne-light'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-garnet to-flame flex items-center justify-center text-white font-bold text-[11px] shrink-0">
                        {student.firstName[0]}
                        {student.lastName[0]}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-champagne-light truncate">
                            {student.lastName}, {student.firstName}
                          </span>
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-rose-100 dark:bg-garnet/30 text-rose-900 dark:text-champagne font-bold border border-garnet/30 shrink-0">
                            {student.studentNumber}
                          </span>
                        </div>
                        <div className="text-[11px] text-champagne-muted truncate">
                          {student.program?.code ? `${student.program.code} • ` : ''}Year{' '}
                          {student.yearLevel} • {student.email}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isSelected ? (
                        <Check className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <ArrowRight className="w-3.5 h-3.5 text-champagne-muted opacity-60" />
                      )}
                    </div>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
};
