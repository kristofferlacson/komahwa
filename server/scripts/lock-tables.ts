/**
 * Supabase offers every table in "public" on the web, to anyone who has the project's public key. Komahwa
 * does not use that door, so it is shut here: with row level security on and no policy, nobody gets a row
 * that way. The app connects as the owner of the tables, whom this does not hold back.
 *
 * `npm run db:push` runs this after every change, so a new table is locked as well. Tables that are not
 * Komahwa's (an add-on can put its own there) are left alone.
 */
import pg from 'pg';
import { connectionTo } from '../src/connection.ts';
import { loadDotEnv } from '../src/paths.ts';

loadDotEnv();

const db = new pg.Client(connectionTo(process.env.DATABASE_URL!));
await db.connect();
const { rows } = await db.query<{ lock: string }>(`
  SELECT format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', oid::regclass) AS lock
  FROM pg_class
  WHERE relnamespace = 'public'::regnamespace AND relkind = 'r' AND NOT relrowsecurity
    AND pg_get_userbyid(relowner) = current_user
`);
for (const { lock } of rows) await db.query(lock);
await db.end();
