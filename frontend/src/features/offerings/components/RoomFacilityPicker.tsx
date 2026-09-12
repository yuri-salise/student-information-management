import { useState, useEffect, useMemo, useRef, type FC, type KeyboardEvent } from 'react';
import { Building2, Laptop, Check, Search, X, MapPin } from 'lucide-react';

export interface RoomFacilityPickerProps {
  id?: string;
  value: string;
  onChange: (room: string) => void;
  existingRooms?: string[];
  disabled?: boolean;
  error?: string;
  helperText?: string;
}

const CLASSROOM_PRESETS = [
  'Room 101',
  'Room 102',
  'Room 201',
  'Room 202',
  'Room 301',
  'Audi 1',
  'Audi 2',
  'AVR (Bldg A)',
  'Lecture Hall A',
  'Lecture Hall B',
  'Main Auditorium',
];

const LABORATORY_PRESETS = [
  'Comp Lab 1',
  'Comp Lab 2',
  'Comp Lab 3',
  'Multimedia Lab',
  'Networking Lab',
  'Hardware Lab',
  'Science Lab',
  'Physics Lab',
  'Chemistry Lab',
];

interface FacilityItem {
  name: string;
  type: 'CLASSROOM' | 'LABORATORY';
  isPreset?: boolean;
}

export const RoomFacilityPicker: FC<RoomFacilityPickerProps> = ({
  id = 'room-facility-picker',
  value,
  onChange,
  existingRooms = [],
  disabled = false,
  error,
  helperText,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // Determine initial type from value
  const [facilityType, setFacilityType] = useState<'CLASSROOM' | 'LABORATORY'>(() => {
    if (value && /lab/i.test(value)) return 'LABORATORY';
    return 'CLASSROOM';
  });

  useEffect(() => {
    if (value && /lab/i.test(value)) {
      setFacilityType('LABORATORY');
    } else if (value && (/room|audi|avr|hall|audi/i.test(value))) {
      setFacilityType('CLASSROOM');
    }
  }, [value]);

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

  // Build candidate facilities
  const allFacilities = useMemo(() => {
    const list: FacilityItem[] = [];
    const seen = new Set<string>();

    CLASSROOM_PRESETS.forEach((name) => {
      if (!seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        list.push({ name, type: 'CLASSROOM', isPreset: true });
      }
    });

    LABORATORY_PRESETS.forEach((name) => {
      if (!seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        list.push({ name, type: 'LABORATORY', isPreset: true });
      }
    });

    existingRooms.forEach((r) => {
      const trimmed = r?.trim();
      if (trimmed && !seen.has(trimmed.toLowerCase())) {
        seen.add(trimmed.toLowerCase());
        const type: 'CLASSROOM' | 'LABORATORY' = /lab/i.test(trimmed) ? 'LABORATORY' : 'CLASSROOM';
        list.push({ name: trimmed, type, isPreset: false });
      }
    });

    return list;
  }, [existingRooms]);

  // Filter facilities according to search input and prioritized by selected facilityType
  const filteredFacilities = useMemo(() => {
    const query = value.trim().toLowerCase();
    if (!query) {
      // Prioritize the active toggle type, then the other
      return [
        ...allFacilities.filter((f) => f.type === facilityType),
        ...allFacilities.filter((f) => f.type !== facilityType),
      ].slice(0, 10);
    }
    return allFacilities
      .filter(
        (f) =>
          f.name.toLowerCase().includes(query) ||
          f.type.toLowerCase().includes(query),
      )
      .slice(0, 10);
  }, [allFacilities, value, facilityType]);

  const activePresets = facilityType === 'CLASSROOM' ? CLASSROOM_PRESETS.slice(0, 8) : LABORATORY_PRESETS.slice(0, 8);

  useEffect(() => {
    setHighlightedIndex(-1);
  }, [filteredFacilities]);

  const handleSelectFacility = (facilityName: string, type?: 'CLASSROOM' | 'LABORATORY') => {
    onChange(facilityName);
    if (type) {
      setFacilityType(type);
    } else if (/lab/i.test(facilityName)) {
      setFacilityType('LABORATORY');
    } else {
      setFacilityType('CLASSROOM');
    }
    setIsOpen(false);
  };

  const handleToggleType = (type: 'CLASSROOM' | 'LABORATORY') => {
    if (disabled) return;
    setFacilityType(type);
    const otherPresets = type === 'CLASSROOM' ? LABORATORY_PRESETS : CLASSROOM_PRESETS;
    if (otherPresets.includes(value)) {
      const newPresets = type === 'CLASSROOM' ? CLASSROOM_PRESETS : LABORATORY_PRESETS;
      onChange(newPresets[0]);
    }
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
          prev < filteredFacilities.length - 1 ? prev + 1 : prev,
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < filteredFacilities.length) {
          const item = filteredFacilities[highlightedIndex];
          handleSelectFacility(item.name, item.type);
        } else if (value.trim()) {
          handleSelectFacility(value.trim());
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
    <div className="w-full space-y-2 relative" ref={containerRef}>
      <div className="flex items-center justify-between">
        <label
          htmlFor={id}
          className="block text-xs font-semibold uppercase tracking-wider text-champagne"
        >
          Classroom / Laboratory Facility
        </label>

        {/* Facility Type Toggle */}
        <div className="inline-flex rounded-lg p-0.5 bg-maroon-dark/80 border border-garnet/50">
          <button
            type="button"
            onClick={() => handleToggleType('CLASSROOM')}
            disabled={disabled}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
              facilityType === 'CLASSROOM'
                ? 'bg-gradient-to-r from-garnet to-flame text-white shadow-xs'
                : 'text-champagne-muted hover:text-champagne hover:bg-garnet/20'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Classroom / Lecture</span>
          </button>
          <button
            type="button"
            onClick={() => handleToggleType('LABORATORY')}
            disabled={disabled}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
              facilityType === 'LABORATORY'
                ? 'bg-gradient-to-r from-garnet to-flame text-white shadow-xs'
                : 'text-champagne-muted hover:text-champagne hover:bg-garnet/20'
            }`}
          >
            <Laptop className="w-3.5 h-3.5" />
            <span>Laboratory</span>
          </button>
        </div>
      </div>

      {/* Quick Facility Chips */}
      <div className="flex flex-wrap gap-1.5">
        {activePresets.map((preset) => {
          const isSelected = value.toLowerCase() === preset.toLowerCase();
          return (
            <button
              key={preset}
              type="button"
              onClick={() => handleSelectFacility(preset, facilityType)}
              disabled={disabled}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border transition-all ${
                isSelected
                  ? 'bg-flame text-white border-flame shadow-xs font-semibold'
                  : 'bg-canvas-surface text-champagne-muted border-garnet/40 hover:text-champagne hover:border-flame/60 hover:bg-garnet/20'
              }`}
            >
              {isSelected && <Check className="w-3 h-3 text-white shrink-0" />}
              <span>{preset}</span>
            </button>
          );
        })}
      </div>

      {/* Searchable Room Input with Live Suggestions Dropdown */}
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
            onChange(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder={
            facilityType === 'CLASSROOM'
              ? 'Search or enter classroom (e.g. Room 204, Lecture Hall B)'
              : 'Search or enter laboratory (e.g. Comp Lab 1, Network Lab)'
          }
          className={`w-full pl-9 pr-8 py-2 text-sm rounded-lg border transition-colors focus:outline-none focus:ring-2 disabled:bg-canvas-surface/50 disabled:text-champagne-muted disabled:cursor-not-allowed ${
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
            aria-label="Clear room location"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Floating Facility Suggestions Dropdown */}
        {isOpen && !disabled && (
          <div
            role="listbox"
            className="absolute z-50 mt-1.5 w-full max-h-56 overflow-y-auto rounded-xl bg-canvas-surface border border-garnet/50 shadow-xl shadow-black/40 py-1 divide-y divide-garnet/20"
          >
            <div className="px-3 py-1.5 text-[11px] text-champagne-muted bg-maroon-dark/40 flex items-center justify-between border-b border-garnet/30">
              <span className="font-semibold text-champagne-light flex items-center gap-1.5">
                <MapPin className="w-3 h-3 text-flame" /> Facility Location Suggestions
              </span>
              <span className="text-[10px]">Type or select</span>
            </div>

            {filteredFacilities.length > 0 ? (
              <ul ref={listRef} className="focus:outline-none py-0.5">
                {filteredFacilities.map((item, index) => {
                  const isSelected = value.trim().toLowerCase() === item.name.toLowerCase();
                  const isHighlighted = highlightedIndex === index;

                  return (
                    <li
                      key={item.name}
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelectFacility(item.name, item.type)}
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
                        {item.type === 'LABORATORY' ? (
                          <Laptop className="w-3.5 h-3.5 text-flame shrink-0" />
                        ) : (
                          <Building2 className="w-3.5 h-3.5 text-champagne-light shrink-0" />
                        )}
                        <span className="text-xs font-semibold text-champagne-light">
                          {item.name}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-maroon-dark/60 text-champagne-muted border border-garnet/40">
                          {item.type === 'LABORATORY' ? 'Laboratory' : 'Classroom'}
                        </span>
                      </div>

                      {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="p-3 text-center text-xs text-champagne-muted">
                No preset facility matching &ldquo;{value}&rdquo;
              </div>
            )}

            {value.trim() && !filteredFacilities.some((f) => f.name.toLowerCase() === value.trim().toLowerCase()) && (
              <button
                type="button"
                onClick={() => handleSelectFacility(value.trim())}
                className="w-full text-left px-3 py-2 text-xs text-flame hover:bg-garnet/30 flex items-center gap-1.5 font-medium border-t border-garnet/30"
              >
                <span>+ Use custom facility location: </span>
                <span className="font-semibold text-champagne-light">
                  &ldquo;{value.trim()}&rdquo;
                </span>
              </button>
            )}
          </div>
        )}
      </div>

      {error ? (
        <p className="text-xs text-rose-500 font-medium">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-champagne-muted">{helperText}</p>
      ) : (
        <p className="text-xs text-champagne-muted">
          Search room name or select a quick preset. Selecting a facility automatically updates the facility type toggle.
        </p>
      )}
    </div>
  );
};
