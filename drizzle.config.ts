import { config } from 'dotenv';
import { defineConfig } from 'drizzle-kit';

config({path: './env/.dev.vars'});

export default defineConfig({
  dialect: 'postgresql',
  schema: [
    'packages/shared/src/lib/auth-schema.ts',
    'packages/api/src/db/schema/*.ts',
    'packages/api/src/db/schema/**/*.ts',
  ],
  out: './packages/api/src/migrations',
  dbCredentials: {
    url: process.env.DATABASE_URL as string,
  },
});
