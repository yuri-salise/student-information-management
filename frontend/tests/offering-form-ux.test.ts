import { describe, it, expect } from 'vitest';

describe('Course Offering Form UX & Interactive Components', () => {
  describe('Schedule Parsing & Formatting Logic', () => {
    const parseSchedule = (val: string) => {
      if (!val) return { days: 'MWF', time: '08:00 - 09:30' };
      const parts = val.trim().split(/\s+(.+)/);
      if (parts.length >= 2) {
        return { days: parts[0], time: parts[1] };
      }
      return { days: val, time: '08:00 - 09:30' };
    };

    const formatSchedule = (days: string, time: string) => {
      return `${days} ${time}`.trim();
    };

    it('should parse standard MWF schedule into days and time parts', () => {
      const parsed = parseSchedule('MWF 08:00 - 09:30');
      expect(parsed.days).toBe('MWF');
      expect(parsed.time).toBe('08:00 - 09:30');
    });

    it('should parse TTH afternoon schedule accurately', () => {
      const parsed = parseSchedule('TTH 14:00 - 15:30');
      expect(parsed.days).toBe('TTH');
      expect(parsed.time).toBe('14:00 - 15:30');
    });

    it('should parse Saturday block schedule', () => {
      const parsed = parseSchedule('Sat 09:00 - 12:00');
      expect(parsed.days).toBe('Sat');
      expect(parsed.time).toBe('09:00 - 12:00');
    });

    it('should format days and time back into standard backend schedule string', () => {
      const formatted = formatSchedule('TTH', '10:00 - 11:30');
      expect(formatted).toBe('TTH 10:00 - 11:30');
    });
  });

  describe('Facility Type & Room Auto-Detection Logic', () => {
    const detectFacilityType = (val: string): 'CLASSROOM' | 'LABORATORY' => {
      if (val && /lab/i.test(val)) return 'LABORATORY';
      return 'CLASSROOM';
    };

    it('should detect Laboratory facility when room name contains Lab', () => {
      expect(detectFacilityType('Lab 1')).toBe('LABORATORY');
      expect(detectFacilityType('Comp Lab 2')).toBe('LABORATORY');
      expect(detectFacilityType('Multimedia Lab (ICT Bldg)')).toBe('LABORATORY');
    });

    it('should detect Classroom facility when room name contains Room, Audi, or AVR', () => {
      expect(detectFacilityType('Room 101')).toBe('CLASSROOM');
      expect(detectFacilityType('Room 204')).toBe('CLASSROOM');
      expect(detectFacilityType('Audi 1')).toBe('CLASSROOM');
      expect(detectFacilityType('AVR (Bldg A)')).toBe('CLASSROOM');
    });

    it('should default to Classroom for empty or unassigned rooms', () => {
      expect(detectFacilityType('')).toBe('CLASSROOM');
    });
  });

  describe('Section Code Suggestion & Generation Logic', () => {
    const generateSectionSuggestions = (
      courseCode?: string,
      existingSections: string[] = [],
    ) => {
      const suggestions = new Set<string>();

      if (courseCode) {
        const alpha = courseCode.replace(/[0-9]/g, '').toUpperCase();
        const numMatch = courseCode.match(/[0-9]+/);
        const level = numMatch ? numMatch[0][0] : '1';

        let shortPrefix = alpha;
        if (alpha.startsWith('EDUC')) shortPrefix = 'ED';
        else if (alpha.startsWith('ENGR')) shortPrefix = 'EN';
        else if (alpha.startsWith('ACCT') || alpha.startsWith('MGMT')) shortPrefix = 'BA';

        suggestions.add(`${shortPrefix}-${level}A`);
        suggestions.add(`${shortPrefix}-${level}B`);
        suggestions.add(`${shortPrefix}-${level}C`);
      }

      existingSections.forEach((sec) => {
        if (sec && sec.trim()) suggestions.add(sec.trim());
      });

      return Array.from(suggestions);
    };

    it('should generate standard cohort sections for Computer Science CS101', () => {
      const suggestions = generateSectionSuggestions('CS101');
      expect(suggestions).toContain('CS-1A');
      expect(suggestions).toContain('CS-1B');
      expect(suggestions).toContain('CS-1C');
    });

    it('should generate appropriate abbreviated sections for Education EDUC201', () => {
      const suggestions = generateSectionSuggestions('EDUC201');
      expect(suggestions).toContain('ED-2A');
      expect(suggestions).toContain('ED-2B');
    });

    it('should generate appropriate abbreviated sections for Engineering ENGR101', () => {
      const suggestions = generateSectionSuggestions('ENGR101');
      expect(suggestions).toContain('EN-1A');
    });

    it('should incorporate and deduplicate existing catalog sections', () => {
      const suggestions = generateSectionSuggestions('CS101', ['CS-1A', 'IT-2A', 'BA-1A']);
      expect(suggestions).toContain('CS-1A');
      expect(suggestions).toContain('IT-2A');
      expect(suggestions).toContain('BA-1A');
      // CS-1A should appear once
      const cs1aCount = suggestions.filter((s) => s === 'CS-1A').length;
      expect(cs1aCount).toBe(1);
    });
  });
});
