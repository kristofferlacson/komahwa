import fs from 'node:fs';
import path from 'node:path';
import { rootCertificates } from 'node:tls';
import type { PoolConfig } from 'pg';
import { serverDir } from './paths.ts';

/** True for the database that `npm run db` starts on this computer. Any other, such as one at Supabase, is already running. */
export const isLocalDatabase = (url: string): boolean => ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(url).hostname);

/**
 * How to connect to the database in DATABASE_URL. One that is not on this computer is only talked to
 * encrypted, and only when its certificate is genuine (an `sslmode` in the address overrules this).
 */
export function connectionTo(url: string): PoolConfig {
  if (isLocalDatabase(url)) return { connectionString: url };
  // Supabase signs its own certificates. This is its public root, valid until April 2031.
  const supabase = fs.readFileSync(path.join(serverDir, 'assets', 'supabase-ca.crt'), 'utf8');
  return {
    connectionString: url,
    ssl: { ca: [...rootCertificates, supabase] },
    // Connecting takes several trips there and back, so a connection is kept for five minutes after its last use, not the usual ten seconds.
    idleTimeoutMillis: 300_000,
    // And it is tried every half minute, so that one that died while the computer slept is noticed.
    keepAlive: true,
    keepAliveInitialDelayMillis: 30_000,
  };
}
