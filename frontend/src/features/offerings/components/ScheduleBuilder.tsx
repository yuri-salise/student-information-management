import { useState, useEffect, useMemo, type FC } from 'react';
import { Clock, Calendar, Check } from 'lucide-react';

export interface ScheduleBuilderProps {
  id?: string;
  value: string;
  onChange: (schedule: string) => void;
  disabled?: boolean;
  error?: string;
  helperText?: string;
}

const DAY_PRESETS = [
  { label: 'MWF', value: 'MWF', desc: 'Mon / Wed / Fri' },
  { label: 'TTH', value: 'TTH', desc: 'Tue / Thu' },
  { label: 'MW', value: 'MW', desc: 'Mon / Wed' },
  { label: 'FS', value: 'FS', desc: 'Fri / Sat' },
  { label: 'Sat', value: 'Sat', desc: 'Saturday Only' },
];

const TIME_PRESETS = [
  { label: '07:30 – 09:00', value: '07:30 - 09:00', period: 'Morning' },
  { label: '08:00 – 09:30', value: '08:00 - 09:30', period: 'Morning' },
  { label: '09:30 – 11:00', value: '09:30 - 11:00', period: 'Morning' },
  { label: '10:00 – 11:30', value: '10:00 - 11:30', period: 'Morning' },
  { label: '13:00 – 14:30', value: '13:00 - 14:30', period: 'Afternoon' },
  { label: '14:00 – 15:30', value: '14:00 - 15:30', period: 'Afternoon' },
  { label: '15:30 – 17:00', value: '15:30 - 17:00', period: 'Afternoon' },
  { label: '16:00 – 17:30', value: '16:00 - 17:30', period: 'Late PM' },
  { label: '17:30 – 19:00', value: '17:30 - 19:00', period: 'Evening' },
  { label: '18:00 – 19:30', value: '18:00 - 19:30', period: 'Evening' },
];

export const ScheduleBuilder: FC<ScheduleBuilderProps> = ({
  id = 'schedule-builder',
  value,
  onChange,
  disabled = false,
  error,
  helperText,
}) => {
  // Parse initial days and time from value
  const parseSchedule = (val: string) => {
    if (!val) return { days: 'MWF', time: '08:00 - 09:30' };
    const parts = val.trim().split(/\s+(.+)/);
    if (parts.length >= 2) {
      return { days: parts[0], time: parts[1] };
    }
    return { days: val, time: '08:00 - 09:30' };
  };

  const initial = useMemo(() => parseSchedule(value), []);
  const [selectedDays, setSelectedDays] = useState(initial.days);
  const [selectedTime, setSelectedTime] = useState(initial.time);

  // Synchronize when value changes externally (e.g. edit mode load)
  useEffect(() => {
    if (value) {
      const parsed = parseSchedule(value);
      setSelectedDays(parsed.days);
      setSelectedTime(parsed.time);
    }
  }, [value]);

  const updateSchedule = (days: string, time: string) => {
    const formatted = `${days} ${time}`.trim();
    onChange(formatted);
  };

  const handleSelectDayPreset = (days: string) => {
    if (disabled) return;
    setSelectedDays(days);
    updateSchedule(days, selectedTime);
  };

  const handleSelectTimePreset = (time: string) => {
    if (disabled) return;
    setSelectedTime(time);
    updateSchedule(selectedDays, time);
  };

  const formattedPreview = value || `${selectedDays} ${selectedTime}`;

  return (
    <div className="w-full space-y-3">
      <div className="flex items-center justify-between">
        <label
          htmlFor={id}
          className="block text-xs font-semibold uppercase tracking-wider text-champagne"
        >
          Class Meeting Schedule
        </label>

        {/* Live Preview Badge */}
        {formattedPreview && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-flame/15 text-flame border border-flame/30">
            <Clock className="w-3.5 h-3.5" />
            <span>{formattedPreview}</span>
          </span>
        )}
      </div>

      {/* 1. Day Pattern Presets */}
      <div>
        <div className="flex items-center justify-between text-[11px] text-champagne-muted mb-1.5">
          <span className="font-semibold uppercase tracking-wider flex items-center gap-1">
            <Calendar className="w-3 h-3 text-flame" /> Meeting Days
          </span>
          <span>Select day pattern</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {DAY_PRESETS.map((dp) => {
            const isSelected = selectedDays === dp.value;
            return (
              <button
                key={dp.value}
                type="button"
                onClick={() => handleSelectDayPreset(dp.value)}
                disabled={disabled}
                title={dp.desc}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium border transition-all ${
                  isSelected
                    ? 'bg-gradient-to-r from-garnet to-flame text-white border-flame shadow-xs font-semibold'
                    : 'bg-canvas-surface text-champagne-muted border-garnet/40 hover:text-champagne hover:border-flame/60 hover:bg-garnet/20'
                }`}
              >
                {isSelected && <Check className="w-3 h-3 text-white shrink-0" />}
                <span>{dp.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Common Time Slot Presets */}
      <div>
        <div className="flex items-center justify-between text-[11px] text-champagne-muted mb-1.5">
          <span className="font-semibold uppercase tracking-wider flex items-center gap-1">
            <Clock className="w-3 h-3 text-flame" /> Time Block
          </span>
          <span>Select meeting time block</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {TIME_PRESETS.map((tp) => {
            const isSelected = selectedTime === tp.value;
            return (
              <button
                key={tp.value}
                type="button"
                onClick={() => handleSelectTimePreset(tp.value)}
                disabled={disabled}
                className={`px-2 py-1.5 rounded-md text-xs font-medium border text-center transition-all ${
                  isSelected
                    ? 'bg-flame text-white border-flame shadow-xs font-semibold'
                    : 'bg-canvas-surface text-champagne-muted border-garnet/40 hover:text-champagne hover:border-flame/60 hover:bg-garnet/20'
                }`}
              >
                <div className="leading-tight truncate">{tp.label}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Manual Refinement Input */}
      <div>
        <div className="relative">
          <input
            id={id}
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            placeholder="e.g. MWF 08:00 - 09:30 or Sat 09:00 - 12:00"
            className={`w-full px-3.5 py-2 text-sm rounded-lg border transition-colors focus:outline-none focus:ring-2 disabled:bg-canvas-surface/50 disabled:text-champagne-muted disabled:cursor-not-allowed ${
              error
                ? 'border-rose-500 text-rose-900 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/30 focus:border-rose-400 focus:ring-rose-500/20'
                : 'border-garnet/50 text-champagne bg-canvas-surface focus:border-flame focus:ring-flame/20 placeholder-champagne-muted/60'
            }`}
          />
        </div>
      </div>

      {error ? (
        <p className="text-xs text-rose-500 font-medium">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-champagne-muted">{helperText}</p>
      ) : (
        <p className="text-xs text-champagne-muted">
          Pick meeting days and time block above, or type a custom schedule.
        </p>
      )}
    </div>
  );
};
