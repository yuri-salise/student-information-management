import {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
  type FC,
  type KeyboardEvent,
} from 'react';
import { Search, X, Loader2, BookOpen, Check } from 'lucide-react';
import { useCourses, useCourse } from './useCourses';
import type { Course } from '../../types';

export interface CourseSearchSelectProps {
  id?: string;
  name?: string;
  label?: string;
  value?: string | null;
  onChange: (courseId: string, course: Course | null) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  helperText?: string;
  error?: string | null;
  className?: string;
  disabledCourseIds?: Set<string> | string[];
  disabledReason?: string;
}

export const CourseSearchSelect: FC<CourseSearchSelectProps> = ({
  id = 'course-search-select',
  label = 'Course Subject',
  value,
  onChange,
  placeholder = 'Search by course code (e.g. CS101) or title...',
  disabled = false,
  required = false,
  helperText,
  error,
  className = '',
  disabledCourseIds,
  disabledReason,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const disabledIdsSet = useMemo(() => {
    if (!disabledCourseIds) return new Set<string>();
    if (disabledCourseIds instanceof Set) return disabledCourseIds;
    return new Set(disabledCourseIds);
  }, [disabledCourseIds]);
  const listRef = useRef<HTMLUListElement>(null);

  // 250ms Debounce
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchTerm.trim());
    }, 250);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Fetch current course if value is provided
  const { data: currentCourse, isLoading: isLoadingCurrent } = useCourse(value || undefined);

  // Search courses
  const { data: coursesResult, isLoading: isSearching } = useCourses({
    search: debouncedQuery || undefined,
    limit: 15,
  });

  const coursesList = coursesResult?.data || [];

  useEffect(() => {
    setHighlightedIndex(-1);
  }, [coursesList]);

  // Handle outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectCourse = useCallback(
    (course: Course) => {
      if (disabledIdsSet.has(course.id)) return;
      onChange(course.id, course);
      setSearchTerm('');
      setDebouncedQuery('');
      setIsOpen(false);
    },
    [onChange, disabledIdsSet],
  );

  const handleClear = useCallback(() => {
    onChange('', null);
    setSearchTerm('');
    setDebouncedQuery('');
    setIsOpen(true);
    setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  }, [onChange]);

  // Keyboard navigation
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev < coursesList.length - 1 ? prev + 1 : prev,
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < coursesList.length) {
          const item = coursesList[highlightedIndex];
          if (!disabledIdsSet.has(item.id)) {
            handleSelectCourse(item);
          }
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        break;
      case 'Tab':
        setIsOpen(false);
        break;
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

  const selectedCourse = currentCourse && currentCourse.id === value ? currentCourse : null;

  return (
    <div className={`w-full ${className}`} ref={containerRef}>
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-semibold uppercase tracking-wider text-champagne mb-1.5"
        >
          {label}
          {required && (
            <span className="text-flame ml-1" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      {/* Selected Course Card Mode */}
      {selectedCourse ? (
        <div
          className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
            disabledIdsSet.has(selectedCourse.id) || error
              ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-500'
              : 'bg-canvas-surface border-garnet/50 hover:border-garnet'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-garnet to-maroon border border-flame/30 flex items-center justify-center text-white shrink-0 shadow-sm">
              <BookOpen className="w-4 h-4 text-champagne-light" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-bold text-champagne text-xs px-2 py-0.5 rounded bg-maroon-dark/60 border border-garnet/40">
                  {selectedCourse.code}
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-flame/15 text-flame border border-flame/30">
                  {selectedCourse.credits} {selectedCourse.credits === 1 ? 'Unit' : 'Units'}
                </span>
                {disabledIdsSet.has(selectedCourse.id) && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 whitespace-nowrap">
                    {disabledReason || 'Already Offered in this Term'}
                  </span>
                )}
                {selectedCourse.department && (
                  <span className="text-[10px] text-champagne-muted truncate">
                    &bull; {selectedCourse.department}
                  </span>
                )}
              </div>
              <p className="text-xs font-semibold text-champagne-light truncate mt-0.5">
                {selectedCourse.title}
              </p>
            </div>
          </div>

          {!disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="ml-2 px-2.5 py-1 text-xs font-medium text-flame hover:text-champagne hover:bg-garnet/40 rounded-lg border border-flame/30 transition-colors shrink-0"
              aria-label="Change selected course"
            >
              Change
            </button>
          )}
        </div>
      ) : (
        /* Asynchronous Search Input */
        <div className="relative">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-champagne-muted">
              {isSearching ? (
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
              aria-autocomplete="list"
              aria-expanded={isOpen}
              aria-haspopup="listbox"
              aria-controls={`${id}-listbox`}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                if (!isOpen) setIsOpen(true);
              }}
              onFocus={() => setIsOpen(true)}
              onKeyDown={handleKeyDown}
              disabled={disabled || isLoadingCurrent}
              placeholder={isLoadingCurrent ? 'Loading selected course...' : placeholder}
              className={`w-full pl-9 pr-9 py-2 text-sm rounded-lg border transition-colors focus:outline-none focus:ring-2 disabled:bg-canvas-surface/50 disabled:text-champagne-muted disabled:cursor-not-allowed ${
                error
                  ? 'border-rose-500 text-rose-900 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/30 focus:border-rose-400 focus:ring-rose-500/20'
                  : 'border-garnet/50 text-champagne bg-canvas-surface focus:border-flame focus:ring-flame/20 placeholder-champagne-muted/60'
              }`}
            />

            {searchTerm && !disabled && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setDebouncedQuery('');
                  inputRef.current?.focus();
                }}
                className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-champagne-muted hover:text-champagne"
                aria-label="Clear search input"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Floating Dropdown Results */}
          {isOpen && !disabled && (
            <div
              id={`${id}-listbox`}
              role="listbox"
              className="absolute z-50 mt-1.5 w-full max-h-64 overflow-y-auto rounded-xl bg-canvas-surface border border-garnet/50 shadow-xl shadow-black/40 py-1 divide-y divide-garnet/20"
            >
              {disabledIdsSet.size > 0 && (
                <div className="px-3 py-1.5 text-[11px] text-amber-300/90 bg-amber-950/30 border-b border-amber-500/30 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                  <span>Courses already scheduled for this academic term are marked and disabled.</span>
                </div>
              )}

              {isSearching ? (
                <div className="py-4 text-center text-xs text-champagne-muted flex items-center justify-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-flame" />
                  <span>Searching course catalog...</span>
                </div>
              ) : coursesList.length > 0 ? (
                <ul ref={listRef} className="focus:outline-none">
                  {coursesList.map((course, index) => {
                    const isSelected = value === course.id;
                    const isHighlighted = highlightedIndex === index;
                    const isAlreadyOffered = disabledIdsSet.has(course.id);

                    return (
                      <li
                        key={course.id}
                        role="option"
                        aria-selected={isSelected}
                        aria-disabled={isAlreadyOffered}
                        onClick={() => !isAlreadyOffered && handleSelectCourse(course)}
                        onMouseEnter={() => !isAlreadyOffered && setHighlightedIndex(index)}
                        className={`px-3 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                          isAlreadyOffered
                            ? 'opacity-60 bg-maroon/20 cursor-not-allowed border-l-2 border-amber-500/50 select-none'
                            : isHighlighted
                            ? 'bg-garnet/40 text-champagne-light cursor-pointer'
                            : isSelected
                            ? 'bg-garnet/20 text-champagne cursor-pointer'
                            : 'hover:bg-garnet/30 text-champagne cursor-pointer'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-bold text-xs text-champagne-light">
                              {course.code}
                            </span>
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-flame/15 text-flame border border-flame/30">
                              {course.credits} {course.credits === 1 ? 'Unit' : 'Units'}
                            </span>
                            {isAlreadyOffered && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 whitespace-nowrap">
                                {disabledReason || 'Already Offered'}
                              </span>
                            )}
                            {course.department && (
                              <span className="text-[10px] text-champagne-muted truncate">
                                &bull; {course.department}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-champagne truncate mt-0.5">
                            {course.title}
                          </p>
                        </div>

                        {isSelected && !isAlreadyOffered && (
                          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="py-4 text-center text-xs text-champagne-muted">
                  {debouncedQuery ? (
                    <>No courses found matching &ldquo;{debouncedQuery}&rdquo;</>
                  ) : (
                    <>Start typing course code or title to search...</>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {error ? (
        <p className="mt-1.5 text-xs text-rose-500 font-medium">{error}</p>
      ) : helperText ? (
        <p className="mt-1.5 text-xs text-champagne-muted">{helperText}</p>
      ) : null}
    </div>
  );
};
