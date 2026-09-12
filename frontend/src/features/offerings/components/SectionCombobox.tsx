import { useMemo, type FC } from 'react';
import { Sparkles, Layers, Check } from 'lucide-react';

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
  // Generate smart suggestions based on courseCode
  const suggestedSections = useMemo(() => {
    const suggestions = new Set<string>();

    if (courseCode) {
      // E.g. CS101 -> prefix CS, level 1
      const alpha = courseCode.replace(/[0-9]/g, '').toUpperCase();
      const numMatch = courseCode.match(/[0-9]+/);
      const level = numMatch ? numMatch[0][0] : '1';

      // Shorten common prefixes: EDUC -> ED, ENGR -> EN, ACCT/MGMT -> BA
      let shortPrefix = alpha;
      if (alpha.startsWith('EDUC')) shortPrefix = 'ED';
      else if (alpha.startsWith('ENGR')) shortPrefix = 'EN';
      else if (alpha.startsWith('ACCT') || alpha.startsWith('MGMT')) shortPrefix = 'BA';

      suggestions.add(`${shortPrefix}-${level}A`);
      suggestions.add(`${shortPrefix}-${level}B`);
      suggestions.add(`${shortPrefix}-${level}C`);
    }

    // Add existing unique sections from active catalog
    existingSections.slice(0, 8).forEach((sec) => {
      if (sec && sec.trim()) suggestions.add(sec.trim());
    });

    return Array.from(suggestions).slice(0, 8);
  }, [courseCode, existingSections]);

  return (
    <div className="w-full space-y-1.5">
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
        <input
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          disabled={disabled}
          placeholder="e.g. CS-1A, IT-2B, ED-1A"
          required={required}
          className={`w-full px-3.5 py-2 text-sm font-mono font-bold tracking-wide rounded-lg border transition-colors focus:outline-none focus:ring-2 uppercase disabled:bg-canvas-surface/50 disabled:text-champagne-muted disabled:cursor-not-allowed ${
            error
              ? 'border-rose-500 text-rose-900 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/30 focus:border-rose-400 focus:ring-rose-500/20'
              : 'border-garnet/50 text-champagne bg-canvas-surface focus:border-flame focus:ring-flame/20 placeholder-champagne-muted/60'
          }`}
        />
      </div>

      {/* Suggestion Chips */}
      {suggestedSections.length > 0 && (
        <div className="pt-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] text-champagne-muted font-medium mr-1 flex items-center gap-1">
              <Layers className="w-3 h-3 text-flame" /> Presets:
            </span>
            {suggestedSections.map((sec) => {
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
