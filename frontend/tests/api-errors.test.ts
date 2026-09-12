import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import axios, { AxiosError } from 'axios';
import { normalizeApiError, AppError } from '../src/api/errors';
import { apiClient } from '../src/api/client';
import { resolveGradeStatus, normalizeRemarks } from '../src/types/grade';

describe('API Error Normalization (normalizeApiError)', () => {
  it('should parse 422 validation errors with field colon format into fieldErrors map', () => {
    const axiosError = {
      isAxiosError: true,
      message: 'Request failed with status code 422',
      response: {
        status: 422,
        statusText: 'Unprocessable Entity',
        headers: {},
        config: {} as any,
        data: {
          statusCode: 422,
          message: 'Validation failed',
          errors: [
            'email: Must be a valid email address',
            'yearLevel: Year level must be between 1 and 5',
          ],
        },
      },
    } as AxiosError<any>;

    vi.spyOn(axios, 'isAxiosError').mockReturnValue(true);

    const normalized = normalizeApiError(axiosError);

    expect(normalized).toBeInstanceOf(AppError);
    expect(normalized.statusCode).toBe(422);
    expect(normalized.message).toBe('Validation failed');
    expect(normalized.fieldErrors).toEqual({
      email: 'Must be a valid email address',
      yearLevel: 'Year level must be between 1 and 5',
    });
    expect(normalized.isNetworkError).toBe(false);
  });

  it('should handle 422 validation errors when messages do not contain field colons', () => {
    const axiosError = {
      isAxiosError: true,
      message: 'Request failed with status code 422',
      response: {
        status: 422,
        statusText: 'Unprocessable Entity',
        headers: {},
        config: {} as any,
        data: {
          statusCode: 422,
          message: 'Validation error occurred',
          errors: ['General validation error without colon'],
        },
      },
    } as AxiosError<any>;

    vi.spyOn(axios, 'isAxiosError').mockReturnValue(true);

    const normalized = normalizeApiError(axiosError);

    expect(normalized).toBeInstanceOf(AppError);
    expect(normalized.statusCode).toBe(422);
    expect(normalized.fieldErrors['_general']).toBe('General validation error without colon');
  });

  it('should handle network connection errors when response is undefined', () => {
    const networkError = {
      isAxiosError: true,
      code: 'ERR_NETWORK',
      message: 'Network Error',
      response: undefined,
    } as AxiosError<any>;

    vi.spyOn(axios, 'isAxiosError').mockReturnValue(true);

    const normalized = normalizeApiError(networkError);

    expect(normalized).toBeInstanceOf(AppError);
    expect(normalized.statusCode).toBe(0);
    expect(normalized.isNetworkError).toBe(true);
    expect(normalized.message).toContain('Unable to connect to the SIMS server');
  });

  it('should preserve standard error codes like 403, 404, 409, and 500', () => {
    vi.spyOn(axios, 'isAxiosError').mockReturnValue(true);

    const statusCodes = [400, 403, 404, 409, 500];
    for (const code of statusCodes) {
      const err = {
        isAxiosError: true,
        message: `HTTP ${code}`,
        response: {
          status: code,
          statusText: 'Error',
          headers: {},
          config: {} as any,
          data: {
            statusCode: code,
            message: `Resource error ${code}`,
          },
        },
      } as AxiosError<any>;

      const normalized = normalizeApiError(err);
      expect(normalized.statusCode).toBe(code);
      expect(normalized.message).toBe(`Resource error ${code}`);
      expect(normalized.isNetworkError).toBe(false);
    }
  });

  it('should handle non-Axios error instances', () => {
    vi.spyOn(axios, 'isAxiosError').mockReturnValue(false);

    const standardError = new Error('Random runtime crash');
    const normalized = normalizeApiError(standardError);

    expect(normalized).toBeInstanceOf(AppError);
    expect(normalized.statusCode).toBe(500);
    expect(normalized.message).toBe('Random runtime crash');

    const unknownError = { strange: 'object' };
    const normalizedUnknown = normalizeApiError(unknownError);
    expect(normalizedUnknown.statusCode).toBe(500);
    expect(normalizedUnknown.message).toBe('An unexpected client error occurred.');
  });

  it('should return the same AppError if already normalized', () => {
    const appErr = new AppError('Already an AppError', 404);
    const result = normalizeApiError(appErr);
    expect(result).toBe(appErr);
  });
});

describe('API Client 401 Interceptor and Unauthorized Event Dispatch', () => {
  let originalWindow: any;
  let originalLocalStorage: any;
  let mockStorage: Record<string, string>;
  let dispatchedEvents: CustomEvent[];

  beforeEach(() => {
    mockStorage = {
      sims_access_token: 'valid-test-token',
      sims_user: JSON.stringify({ email: 'test@sims.edu' }),
    };

    originalLocalStorage = (globalThis as any).localStorage;
    originalWindow = (globalThis as any).window;

    (globalThis as any).localStorage = {
      getItem: (key: string) => mockStorage[key] || null,
      setItem: (key: string, value: string) => {
        mockStorage[key] = value;
      },
      removeItem: (key: string) => {
        delete mockStorage[key];
      },
      clear: () => {
        mockStorage = {};
      },
    };

    dispatchedEvents = [];
    (globalThis as any).window = {
      dispatchEvent: (evt: CustomEvent) => {
        dispatchedEvents.push(evt);
        return true;
      },
    };
  });

  afterEach(() => {
    (globalThis as any).localStorage = originalLocalStorage;
    (globalThis as any).window = originalWindow;
    vi.restoreAllMocks();
  });

  it('should purge localStorage and dispatch sims:unauthorized event on 401 response', async () => {
    // Find the response error interceptor in apiClient
    const responseInterceptor = (apiClient.interceptors.response as any).handlers?.[0];
    expect(responseInterceptor).toBeDefined();
    expect(responseInterceptor.rejected).toBeInstanceOf(Function);

    const fake401AxiosError = {
      isAxiosError: true,
      message: 'Unauthorized',
      response: {
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        config: {} as any,
        data: {
          statusCode: 401,
          message: 'Invalid or expired session token',
        },
      },
    };

    vi.spyOn(axios, 'isAxiosError').mockReturnValue(true);

    await expect(responseInterceptor.rejected(fake401AxiosError)).rejects.toThrow();

    // Verify token and user are cleared from localStorage
    expect((globalThis as any).localStorage.getItem('sims_access_token')).toBeNull();
    expect((globalThis as any).localStorage.getItem('sims_user')).toBeNull();

    // Verify CustomEvent('sims:unauthorized') was dispatched
    expect(dispatchedEvents.length).toBe(1);
    expect(dispatchedEvents[0].type).toBe('sims:unauthorized');
  });
});

describe('Grade Remarks Resolution and Normalization', () => {
  it('should correctly resolve standard and qualitative passing remarks', () => {
    // Standard remarks
    expect(resolveGradeStatus('Passed', 1.0)).toBe('PASSED');
    expect(normalizeRemarks('Passed', 1.0)).toBe('Passed');

    // Qualitative passing remarks must not be treated as INCOMPLETE
    expect(resolveGradeStatus('Excellent', 1.0)).toBe('PASSED');
    expect(normalizeRemarks('Excellent', 1.0)).toBe('Passed');

    expect(resolveGradeStatus('Superior', 1.25)).toBe('PASSED');
    expect(normalizeRemarks('Superior', 1.25)).toBe('Passed');

    expect(resolveGradeStatus('Very Good', 1.5)).toBe('PASSED');
    expect(normalizeRemarks('Very Good', 1.5)).toBe('Passed');

    expect(resolveGradeStatus('Good', 1.75)).toBe('PASSED');
    expect(normalizeRemarks('Good', 1.75)).toBe('Passed');

    expect(resolveGradeStatus('Satisfactory', 2.25)).toBe('PASSED');
    expect(normalizeRemarks('Satisfactory', 2.25)).toBe('Passed');

    expect(resolveGradeStatus('Fair', 2.5)).toBe('PASSED');
    expect(normalizeRemarks('Fair', 2.5)).toBe('Passed');
  });

  it('should correctly identify Failed remarks', () => {
    expect(resolveGradeStatus('Failed', 5.0)).toBe('FAILED');
    expect(normalizeRemarks('Failed', 5.0)).toBe('Failed');
    expect(resolveGradeStatus(null, 5.0)).toBe('FAILED');
  });

  it('should correctly identify Incomplete / INC remarks', () => {
    expect(resolveGradeStatus('Incomplete', null)).toBe('INCOMPLETE');
    expect(normalizeRemarks('Incomplete', null)).toBe('Incomplete');

    expect(resolveGradeStatus('INC', null)).toBe('INCOMPLETE');
    expect(normalizeRemarks('INC', null)).toBe('Incomplete');
  });
});

