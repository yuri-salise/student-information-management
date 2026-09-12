import { useState, useMemo, useRef, useEffect, type FC, type KeyboardEvent } from 'react';
import { Sparkles, Layers, Check, Search, X } from 'lucide-react';

export interface SectionComboboxProps {
  id?: string;
  value: string;
  onChange: (section: string) => void;
  courseCode?: string;
  existingSections?: string[];
  disabled?: boolean;
  error?: string;
  helperText?: string;
  required?: boolean;
}

interface SectionCandidate {
  code: string;
  label: string;
  isRecommended?: boolean;
}

export const SectionCombobox: FC<SectionComboboxProps> = ({
  id = 'section-combobox',
  value,
  onChange,
  courseCode,
  existingSections = [],
  disabled = false,
  error,
  helperText,
  required = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Generate all candidate suggestions
  const allCandidates = useMemo(() => {
    const list: SectionCandidate[] = [];
    const seen = new Set<string>();

    if (courseCode) {
      const alpha = courseCode.replace(/[0-9]/g, '').toUpperCase();
      const numMatch = courseCode.match(/[0-9]+/);
      const level = numMatch ? numMatch[0][0] : '1';

      let shortPrefix = alpha;
      if (alpha.startsWith('EDUC')) shortPrefix = 'ED';
      else if (alpha.startsWith('ENGR')) shortPrefix = 'EN';
      else if (alpha.startsWith('ACCT') || alpha.startsWith('MGMT')) shortPrefix = 'BA';

      const recommended = [
        `${shortPrefix}-${level}A`,
        `${shortPrefix}-${level}B`,
        `${shortPrefix}-${level}C`,
      ];
      recommended.forEach((code) => {
        if (!seen.has(code)) {
          seen.add(code);
          list.push({ code, label: `Recommended for ${courseCode}`, isRecommended: true });
        }
      });
    }

    // Add existing unique sections from active catalog
    existingSections.forEach((sec) => {
      const trimmed = sec?.trim().toUpperCase();
      if (trimmed && !seen.has(trimmed)) {
        seen.add(trimmed);
        list.push({ code: trimmed, label: 'Catalog Section' });
      }
    });

    // Default common sections if list is small
    const defaults = ['CS-1A', 'CS-1B', 'IT-1A', 'IT-2A', 'ED-1A', 'EN-1A', 'BA-1A', 'GE-1A'];
    defaults.forEach((code) => {
      if (!seen.has(code)) {
        seen.add(code);
        list.push({ code, label: 'Standard Cohort' });
      }
    });

    return list;
  }, [courseCode, existingSections]);

  // Filter suggestions according to current input value
  const filteredSuggestions = useMemo(() => {
    const query = value.trim().toUpperCase();
    if (!query) return allCandidates.slice(0, 10);
    return allCandidates
      .filter((item) => item.code.includes(query) || item.label.toUpperCase().includes(query))
      .slice(0, 10);
  }, [allCandidates, value]);

  // Top presets for quick chips
  const quickPresets = useMemo(() => {
    return allCandidates.slice(0, 6).map((c) => c.code);
  }, [allCandidates]);

  useEffect(() => {
    setHighlightedIndex(-1);
  }, [filteredSuggestions]);

  const handleSelectSection = (sec: string) => {
    onChange(sec.toUpperCase());
    setIsOpen(false);
  };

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
          prev < filteredSuggestions.length - 1 ? prev + 1 : prev,
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < filteredSuggestions.length) {
          handleSelectSection(filteredSuggestions[highlightedIndex].code);
        } else if (value.trim()) {
          handleSelectSection(value.trim());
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

  return (
    <div className="w-full space-y-1.5 relative" ref={containerRef}>
      <div className="flex items-center justify-between">
        <label
          htmlFor={id}
          className="block text-xs font-semibold uppercase tracking-wider text-champagne"
        >
          Section Identifier
          {required && <span className="text-flame ml-1">*</span>}
        </label>

        {courseCode && (
          <span className="text-[10px] text-champagne-muted flex items-center gap-1 font-medium">
            <Sparkles className="w-3 h-3 text-flame" />
            <span>Suggested for {courseCode}</span>
          </span>
        )}
      </div>

      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-champagne-muted">
          <Search className="w-3.5 h-3.5" />
        </div>

        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          value={value}
          onChange={(e) => {
            onChange(e.target.value.toUpperCase());
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder="Search or enter section (e.g. CS-1A, IT-2B)"
          required={required}
          className={`w-full pl-9 pr-8 py-2 text-sm font-mono font-bold tracking-wide rounded-lg border transition-colors focus:outline-none focus:ring-2 uppercase disabled:bg-canvas-surface/50 disabled:text-champagne-muted disabled:cursor-not-allowed ${
            error
              ? 'border-rose-500 text-rose-900 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/30 focus:border-rose-400 focus:ring-rose-500/20'
              : 'border-garnet/50 text-champagne bg-canvas-surface focus:border-flame focus:ring-flame/20 placeholder-champagne-muted/60'
          }`}
        />

        {value && !disabled && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              inputRef.current?.focus();
            }}
            className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-champagne-muted hover:text-champagne"
            aria-label="Clear section input"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Floating Suggestion Dropdown */}
        {isOpen && !disabled && (
          <div
            role="listbox"
            className="absolute z-50 mt-1.5 w-full max-h-56 overflow-y-auto rounded-xl bg-canvas-surface border border-garnet/50 shadow-xl shadow-black/40 py-1 divide-y divide-garnet/20"
          >
            <div className="px-3 py-1.5 text-[11px] text-champagne-muted bg-maroon-dark/40 flex items-center justify-between border-b border-garnet/30">
              <span className="font-semibold text-champagne-light flex items-center gap-1.5">
                <Layers className="w-3 h-3 text-flame" /> Section Suggestions
              </span>
              <span className="text-[10px]">Type or select</span>
            </div>

            {filteredSuggestions.length > 0 ? (
              <ul ref={listRef} className="focus:outline-none py-0.5">
                {filteredSuggestions.map((item, index) => {
                  const isSelected = value.trim().toUpperCase() === item.code;
                  const isHighlighted = highlightedIndex === index;

                  return (
                    <li
                      key={item.code}
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelectSection(item.code)}
                      onMouseEnter={() => setHighlightedIndex(index)}
                      className={`px-3 py-2 cursor-pointer flex items-center justify-between gap-2 transition-colors ${
                        isHighlighted
                          ? 'bg-garnet/40 text-champagne-light'
                          : isSelected
                          ? 'bg-garnet/20 text-champagne'
                          : 'hover:bg-garnet/30 text-champagne'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs bg-canvas-surface px-2 py-0.5 rounded border border-garnet/40 text-champagne-light">
                          {item.code}
                        </span>
                        <span className={`text-[11px] ${item.isRecommended ? 'text-flame font-medium' : 'text-champagne-muted'}`}>
                          {item.label}
                        </span>
                      </div>

                      {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="p-3 text-center text-xs text-champagne-muted">
                No preset matching &ldquo;{value}&rdquo;
              </div>
            )}

            {value.trim() && !filteredSuggestions.some((s) => s.code === value.trim().toUpperCase()) && (
              <button
                type="button"
                onClick={() => handleSelectSection(value.trim())}
                className="w-full text-left px-3 py-2 text-xs text-flame hover:bg-garnet/30 flex items-center gap-1.5 font-medium border-t border-garnet/30"
              >
                <span>+ Use custom section: </span>
                <span className="font-mono font-bold text-champagne-light">
                  {value.trim().toUpperCase()}
                </span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Quick Preset Chips */}
      {quickPresets.length > 0 && (
        <div className="pt-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] text-champagne-muted font-medium mr-1 flex items-center gap-1">
              <Layers className="w-3 h-3 text-flame" /> Quick:
            </span>
            {quickPresets.map((sec) => {
              const isSelected = value === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onChange(sec)}
                  disabled={disabled}
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-mono font-bold border transition-all ${
                    isSelected
                      ? 'bg-flame text-white border-flame shadow-xs'
                      : 'bg-canvas-surface text-champagne-muted border-garnet/40 hover:text-champagne hover:border-flame/60 hover:bg-garnet/20'
                  }`}
                >
                  {isSelected && <Check className="w-2.5 h-2.5 text-white shrink-0" />}
                  <span>{sec}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error ? (
        <p className="text-xs text-rose-500 font-medium">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-champagne-muted">{helperText}</p>
      ) : null}
    </div>
  );
};
