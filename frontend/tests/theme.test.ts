import { describe, it, expect, vi } from 'vitest';
import {
  THEME_STORAGE_KEY,
  resolveInitialTheme,
  applyThemeClass,
} from '../src/context/ThemeContext';

describe('Theme Context & Utility Functions', () => {
  it('should use the defined storage key', () => {
    expect(THEME_STORAGE_KEY).toBe('sims-theme');
  });

  describe('resolveInitialTheme', () => {
    it('should default to light when stored value is null or invalid', () => {
      expect(resolveInitialTheme(null)).toBe('light');
      expect(resolveInitialTheme(undefined)).toBe('light');
      expect(resolveInitialTheme('')).toBe('light');
      expect(resolveInitialTheme('invalid-theme')).toBe('light');
    });

    it('should restore "light" mode when stored in localStorage', () => {
      expect(resolveInitialTheme('light')).toBe('light');
    });

    it('should restore "dark" mode when stored in localStorage', () => {
      expect(resolveInitialTheme('dark')).toBe('dark');
    });

    it('should respect custom defaultTheme parameter when storage is missing', () => {
      expect(resolveInitialTheme(null, 'light')).toBe('light');
      expect(resolveInitialTheme(null, 'dark')).toBe('dark');
    });
  });

  describe('applyThemeClass', () => {
    it('should add "light" and remove "dark" class when theme is light', () => {
      const mockClassList = {
        add: vi.fn(),
        remove: vi.fn(),
      };
      const mockElement = { classList: mockClassList };

      applyThemeClass(mockElement, 'light');

      expect(mockClassList.add).toHaveBeenCalledWith('light');
      expect(mockClassList.remove).toHaveBeenCalledWith('dark');
    });

    it('should add "dark" and remove "light" class when theme is dark', () => {
      const mockClassList = {
        add: vi.fn(),
        remove: vi.fn(),
      };
      const mockElement = { classList: mockClassList };

      applyThemeClass(mockElement, 'dark');

      expect(mockClassList.add).toHaveBeenCalledWith('dark');
      expect(mockClassList.remove).toHaveBeenCalledWith('light');
    });
  });
});
