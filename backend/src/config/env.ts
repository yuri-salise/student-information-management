import { existsSync } from 'node:fs';

// Variables already set in the shell win over the file.
if (existsSync('.env')) process.loadEnvFile('.env');

type Env = Record<string, string | undefined>;

export function requireEnv(name: string, env: Env = process.env): string {
  const value = env[name];
  if (!value || value.includes('replace-me')) {
    throw new Error(
      `${name} is not set. Copy backend/.env.example to backend/.env and fill in ${name}.`,
    );
  }
  return value;
}

/** The seed deletes every row first, so it must never fall back to a guessed database. */
export function requireSeedDatabaseUrl(env: Env = process.env): string {
  if (env.NODE_ENV === 'production') {
    throw new Error('The seed deletes all data and will not run with NODE_ENV=production.');
  }
  return requireEnv('DATABASE_URL', env);
}
