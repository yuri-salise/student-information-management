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

  describe('Duplicate Course Offering Prevention & Term Detection Logic', () => {
    interface MockOffering {
      id: string;
      courseId: string;
      termId: string;
      section: string;
    }

    const computeOfferedCourseIds = (
      offerings: MockOffering[],
      termId: string,
      currentOfferingId?: string,
    ): Set<string> => {
      const set = new Set<string>();
      offerings.forEach((item) => {
        if (item.termId === termId) {
          if (!currentOfferingId || item.id !== currentOfferingId) {
            set.add(item.courseId);
          }
        }
      });
      return set;
    };

    const validateOfferingCourse = (
      courseId: string,
      offeredCourseIds: Set<string>,
    ): string | null => {
      if (!courseId) return 'Please select a course';
      if (offeredCourseIds.has(courseId)) {
        return 'This course is already offered in the selected academic term.';
      }
      return null;
    };

    const mockOfferings: MockOffering[] = [
      { id: 'off-1', courseId: 'c-cs101', termId: 'term-1', section: 'CS-1A' },
      { id: 'off-2', courseId: 'c-it101', termId: 'term-1', section: 'IT-1A' },
      { id: 'off-3', courseId: 'c-cs201', termId: 'term-2', section: 'CS-2A' },
    ];

    it('should identify courses already offered in the target term', () => {
      const offeredTerm1 = computeOfferedCourseIds(mockOfferings, 'term-1');
      expect(offeredTerm1.has('c-cs101')).toBe(true);
      expect(offeredTerm1.has('c-it101')).toBe(true);
      expect(offeredTerm1.has('c-cs201')).toBe(false);
    });

    it('should allow offering unoffered courses in the target term', () => {
      const offeredTerm1 = computeOfferedCourseIds(mockOfferings, 'term-1');
      const error = validateOfferingCourse('c-cs201', offeredTerm1);
      expect(error).toBeNull();
    });

    it('should reject offering a course already offered in the target term', () => {
      const offeredTerm1 = computeOfferedCourseIds(mockOfferings, 'term-1');
      const error = validateOfferingCourse('c-cs101', offeredTerm1);
      expect(error).toBe('This course is already offered in the selected academic term.');
    });

    it('should exclude the current offering being edited when checking duplicates', () => {
      const offeredWhenEditingOff1 = computeOfferedCourseIds(mockOfferings, 'term-1', 'off-1');
      expect(offeredWhenEditingOff1.has('c-cs101')).toBe(false);
      const error = validateOfferingCourse('c-cs101', offeredWhenEditingOff1);
      expect(error).toBeNull();
    });
  });

  describe('Section Search Suggestions & Filtering Logic', () => {
    const filterSectionSuggestions = (
      query: string,
      courseCode?: string,
      existingSections: string[] = [],
    ) => {
      const list: Array<{ code: string; label: string }> = [];
      const seen = new Set<string>();

      if (courseCode) {
        const alpha = courseCode.replace(/[0-9]/g, '').toUpperCase();
        const numMatch = courseCode.match(/[0-9]+/);
        const level = numMatch ? numMatch[0][0] : '1';
        let shortPrefix = alpha;
        if (alpha.startsWith('EDUC')) shortPrefix = 'ED';
        else if (alpha.startsWith('ENGR')) shortPrefix = 'EN';
        else if (alpha.startsWith('ACCT') || alpha.startsWith('MGMT')) shortPrefix = 'BA';

        [`${shortPrefix}-${level}A`, `${shortPrefix}-${level}B`, `${shortPrefix}-${level}C`].forEach(
          (code) => {
            seen.add(code);
            list.push({ code, label: `Recommended for ${courseCode}` });
          },
        );
      }

      existingSections.forEach((sec) => {
        const trimmed = sec.trim().toUpperCase();
        if (trimmed && !seen.has(trimmed)) {
          seen.add(trimmed);
          list.push({ code: trimmed, label: 'Catalog Section' });
        }
      });

      const q = query.trim().toUpperCase();
      if (!q) return list;
      return list.filter((item) => item.code.includes(q));
    };

    it('should return recommended sections when query is empty', () => {
      const results = filterSectionSuggestions('', 'CS101', ['IT-1A', 'ED-2A']);
      expect(results.map((r) => r.code)).toEqual(['CS-1A', 'CS-1B', 'CS-1C', 'IT-1A', 'ED-2A']);
    });

    it('should filter suggestions by matching search substring', () => {
      const results = filterSectionSuggestions('1A', 'CS101', ['IT-1A', 'ED-2A']);
      expect(results.map((r) => r.code)).toContain('CS-1A');
      expect(results.map((r) => r.code)).toContain('IT-1A');
      expect(results.map((r) => r.code)).not.toContain('ED-2A');
    });

    it('should return empty list if no section matches query', () => {
      const results = filterSectionSuggestions('XYZ', 'CS101', ['IT-1A']);
      expect(results).toHaveLength(0);
    });
  });

  describe('Facility Location Search Suggestions & Filtering Logic', () => {
    const filterFacilitySuggestions = (
      query: string,
      preferredType: 'CLASSROOM' | 'LABORATORY',
      facilities: Array<{ name: string; type: 'CLASSROOM' | 'LABORATORY' }>,
    ) => {
      const q = query.trim().toLowerCase();
      if (!q) {
        return [
          ...facilities.filter((f) => f.type === preferredType),
          ...facilities.filter((f) => f.type !== preferredType),
        ];
      }
      return facilities.filter(
        (f) => f.name.toLowerCase().includes(q) || f.type.toLowerCase().includes(q),
      );
    };

    const mockFacilities: Array<{ name: string; type: 'CLASSROOM' | 'LABORATORY' }> = [
      { name: 'Room 101', type: 'CLASSROOM' },
      { name: 'Room 204', type: 'CLASSROOM' },
      { name: 'Audi 1', type: 'CLASSROOM' },
      { name: 'Comp Lab 1', type: 'LABORATORY' },
      { name: 'Networking Lab', type: 'LABORATORY' },
    ];

    it('should prioritize the active toggle facility type when query is empty', () => {
      const labResults = filterFacilitySuggestions('', 'LABORATORY', mockFacilities);
      expect(labResults[0].type).toBe('LABORATORY');
      expect(labResults[1].type).toBe('LABORATORY');

      const classResults = filterFacilitySuggestions('', 'CLASSROOM', mockFacilities);
      expect(classResults[0].type).toBe('CLASSROOM');
      expect(classResults[1].type).toBe('CLASSROOM');
    });

    it('should filter facilities matching search keyword (e.g. lab)', () => {
      const results = filterFacilitySuggestions('lab', 'CLASSROOM', mockFacilities);
      expect(results.map((r) => r.name)).toContain('Comp Lab 1');
      expect(results.map((r) => r.name)).toContain('Networking Lab');
      expect(results.map((r) => r.name)).not.toContain('Room 101');
    });

    it('should filter rooms matching room number query', () => {
      const results = filterFacilitySuggestions('204', 'CLASSROOM', mockFacilities);
      expect(results.map((r) => r.name)).toEqual(['Room 204']);
    });
  });
});
