import path from 'node:path';
import { z } from 'zod';
import { dataDir, loadDotEnv } from './paths.ts';

loadDotEnv();

const MB = 1024 * 1024;
const positiveInt = (fallback: number) => z.coerce.number().int().positive().default(fallback);

const schema = z.object({
  DATABASE_URL: z.string({ error: 'DATABASE_URL is missing.' }).min(1, 'DATABASE_URL is missing.'),
  BETTER_AUTH_SECRET: z
    .string({ error: 'BETTER_AUTH_SECRET is missing.' })
    .min(32, 'BETTER_AUTH_SECRET must be at least 32 characters.'),
  BETTER_AUTH_URL: z.url('BETTER_AUTH_URL must be a full URL such as http://localhost:5173.').default('http://localhost:5173'),
  PORT: positiveInt(4000),
  // Local only by default: the browser reaches the API through the web server's proxy.
  HOST: z.string().default('127.0.0.1'),
  TRUSTED_ORIGINS: z.string().default(''),
  MAX_ARCHIVE_BYTES: positiveInt(500 * MB),
  MAX_IMAGE_BYTES: positiveInt(40 * MB),
  MAX_PAGES_PER_CHAPTER: positiveInt(1000),
  MAX_FILES_PER_UPLOAD: positiveInt(500),
  MAX_UNCOMPRESSED_BYTES: positiveInt(2048 * MB),
});

/** Variables set to an empty string (`NAME=`) count as not set. */
const provided = Object.fromEntries(Object.entries(process.env).filter(([, value]) => value?.trim()));
const parsed = schema.safeParse(provided);
if (!parsed.success) {
  console.error('The server cannot start because its settings are incomplete. Check server/.env against server/.env.example:');
  for (const issue of parsed.error.issues) console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  process.exit(1);
}

export const env = parsed.data;

/** Import limits. The first four are published by GET /api/config. */
export const limits = {
  maxArchiveBytes: env.MAX_ARCHIVE_BYTES,
  maxImageBytes: env.MAX_IMAGE_BYTES,
  maxPagesPerChapter: env.MAX_PAGES_PER_CHAPTER,
  maxFilesPerUpload: env.MAX_FILES_PER_UPLOAD,
  /** Everything inside one archive, unpacked. Guards against decompression bombs. */
  maxUncompressedBytes: env.MAX_UNCOMPRESSED_BYTES,
} as const;

export const dirs = {
  storage: path.join(dataDir(), 'storage'),
  tmp: path.join(dataDir(), 'tmp'),
} as const;

/** Browser origins allowed to call the auth routes with cookies. */
export const trustedOrigins = [
  ...new Set([
    new URL(env.BETTER_AUTH_URL).origin,
    'http://localhost:5173',
    `http://localhost:${env.PORT}`,
    ...env.TRUSTED_ORIGINS.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  ]),
];
