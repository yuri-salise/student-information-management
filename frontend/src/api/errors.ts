import axios from 'axios';
import type { AxiosError } from 'axios';

export interface BackendErrorPayload {
  statusCode: number;
  message: string | string[];
  errors?: string[];
  timestamp?: string;
  path?: string;
}

export class AppError extends Error {
  statusCode: number;
  fieldErrors: Record<string, string>;
  isNetworkError: boolean;

  constructor(
    message: string,
    statusCode: number = 500,
    fieldErrors: Record<string, string> = {},
    isNetworkError: boolean = false,
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.fieldErrors = fieldErrors;
    this.isNetworkError = isNetworkError;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export function normalizeApiError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  if (!axios.isAxiosError(error)) {
    if (error instanceof Error) {
      return new AppError(error.message, 500);
    }
    return new AppError('An unexpected client error occurred.', 500);
  }

  const axiosErr = error as AxiosError<BackendErrorPayload>;

  if (!axiosErr.response) {
    return new AppError(
      'Unable to connect to the SIMS server. Please check your network.',
      0,
      {},
      true,
    );
  }

  const { status, data } = axiosErr.response;
  const rawMessage = data?.message;
  const message =
    typeof rawMessage === 'string'
      ? rawMessage
      : axiosErr.message || 'Request failed';
  const fieldErrors: Record<string, string> = {};

  const errorItems: string[] = Array.isArray(data?.errors)
    ? data.errors
    : Array.isArray(data?.message)
    ? data.message
    : [];

  if (status === 422 && errorItems.length > 0) {
    for (const item of errorItems) {
      if (typeof item === 'string') {
        const separatorIdx = item.indexOf(':');
        if (separatorIdx !== -1) {
          const field = item.substring(0, separatorIdx).trim();
          const msg = item.substring(separatorIdx + 1).trim();
          fieldErrors[field] = msg;
        } else {
          fieldErrors['_general'] = fieldErrors['_general']
            ? `${fieldErrors['_general']}; ${item}`
            : item;
        }
      }
    }
  }

  return new AppError(message, status, fieldErrors, false);
}
