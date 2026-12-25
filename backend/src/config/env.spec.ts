import { describe, it, expect } from 'vitest';
import { requireEnv, requireSeedDatabaseUrl } from './env.js';

const DATABASE_URL = 'postgresql://user@localhost/test';

describe('environment checks', () => {
  it('returns a value that is set', () => {
    expect(requireEnv('DATABASE_URL', { DATABASE_URL })).toBe(DATABASE_URL);
  });

  it('names the missing variable instead of falling back to a default', () => {
    expect(() => requireEnv('JWT_SECRET', {})).toThrow(/JWT_SECRET is not set/);
    expect(() => requireEnv('DATABASE_URL', { DATABASE_URL: '' })).toThrow(/DATABASE_URL/);
  });

  it('rejects the placeholder copied from .env.example', () => {
    expect(() => requireEnv('JWT_SECRET', { JWT_SECRET: 'replace-me' })).toThrow(/not set/);
  });

  it('refuses to seed in production or without a database URL', () => {
    expect(() => requireSeedDatabaseUrl({ DATABASE_URL, NODE_ENV: 'production' })).toThrow(
      /production/,
    );
    expect(() => requireSeedDatabaseUrl({})).toThrow(/DATABASE_URL is not set/);
    expect(requireSeedDatabaseUrl({ DATABASE_URL })).toBe(DATABASE_URL);
  });
});
