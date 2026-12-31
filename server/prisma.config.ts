import { defineConfig } from 'prisma/config';
import { loadDotEnv } from './src/paths.ts';

loadDotEnv();

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    // `prisma generate` works without a database; the other commands need DATABASE_URL.
    url: process.env.DATABASE_URL,
  },
});
