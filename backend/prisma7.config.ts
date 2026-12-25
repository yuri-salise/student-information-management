import { defineConfig } from 'prisma/config';
import { requireEnv } from './src/config/env.js';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'npx tsx prisma/seed.ts',
  },
  datasource: {
    url: requireEnv('DATABASE_URL'),
  },
});
