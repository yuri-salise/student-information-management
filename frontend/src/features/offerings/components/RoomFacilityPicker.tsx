import { useState, useEffect, type FC } from 'react';
import { Building2, Laptop, Check } from 'lucide-react';

export interface RoomFacilityPickerProps {
  id?: string;
  value: string;
  onChange: (room: string) => void;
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
];

const LABORATORY_PRESETS = [
  'Comp Lab 1',
  'Comp Lab 2',
  'Comp Lab 3',
  'Multimedia Lab',
  'Networking Lab',
  'Hardware Lab',
  'Science Lab',
];

export const RoomFacilityPicker: FC<RoomFacilityPickerProps> = ({
  id = 'room-facility-picker',
  value,
  onChange,
  disabled = false,
  error,
  helperText,
}) => {
  // Determine initial type from value
  const [facilityType, setFacilityType] = useState<'CLASSROOM' | 'LABORATORY'>(() => {
    if (value && /lab/i.test(value)) return 'LABORATORY';
    return 'CLASSROOM';
  });

  useEffect(() => {
    if (value && /lab/i.test(value)) {
      setFacilityType('LABORATORY');
    } else if (value && (/room|audi|avr/i.test(value))) {
      setFacilityType('CLASSROOM');
    }
  }, [value]);

  const presets = facilityType === 'CLASSROOM' ? CLASSROOM_PRESETS : LABORATORY_PRESETS;

  const handleSelectPreset = (preset: string) => {
    if (disabled) return;
    onChange(preset);
  };

  const handleToggleType = (type: 'CLASSROOM' | 'LABORATORY') => {
    if (disabled) return;
    setFacilityType(type);
    // If current value was a preset of the other type, auto-switch to default preset of this type
    const otherPresets = type === 'CLASSROOM' ? LABORATORY_PRESETS : CLASSROOM_PRESETS;
    if (otherPresets.includes(value)) {
      const newPresets = type === 'CLASSROOM' ? CLASSROOM_PRESETS : LABORATORY_PRESETS;
      onChange(newPresets[0]);
    }
  };

  return (
    <div className="w-full space-y-2">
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
        {presets.map((preset) => {
          const isSelected = value === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => handleSelectPreset(preset)}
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

      {/* Manual or Specific Room Input */}
      <div className="relative">
        <input
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          placeholder={
            facilityType === 'CLASSROOM'
              ? 'e.g. Room 204, Lecture Hall B'
              : 'e.g. Comp Lab 1, Network Lab (ICT)'
          }
          className={`w-full px-3.5 py-2 text-sm rounded-lg border transition-colors focus:outline-none focus:ring-2 disabled:bg-canvas-surface/50 disabled:text-champagne-muted disabled:cursor-not-allowed ${
            error
              ? 'border-rose-500 text-rose-900 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/30 focus:border-rose-400 focus:ring-rose-500/20'
              : 'border-garnet/50 text-champagne bg-canvas-surface focus:border-flame focus:ring-flame/20 placeholder-champagne-muted/60'
          }`}
        />
      </div>

      {error ? (
        <p className="text-xs text-rose-500 font-medium">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-champagne-muted">{helperText}</p>
      ) : (
        <p className="text-xs text-champagne-muted">
          Toggle facility type and choose a quick preset or type a custom room location.
        </p>
      )}
    </div>
  );
};
