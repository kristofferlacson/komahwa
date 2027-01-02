import { PrismaPg } from '@prisma/adapter-pg';
import { connectionTo } from './connection.ts';
import { env } from './env.ts';
import { PrismaClient } from './generated/prisma/client.ts';

export const prisma = new PrismaClient({
  adapter: new PrismaPg(connectionTo(env.DATABASE_URL)),
});

/** True for Prisma's "unique constraint failed" error. */
export function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'P2002';
}
