import axios from 'axios';
import { normalizeApiError } from './errors';

export const API_BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) ||
  'http://localhost:3000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('sims_access_token') : null;
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const normalized = normalizeApiError(error);
    if (normalized.statusCode === 401) {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem('sims_access_token');
        localStorage.removeItem('sims_user');
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sims:unauthorized'));
      }
    }
    return Promise.reject(normalized);
  },
);
