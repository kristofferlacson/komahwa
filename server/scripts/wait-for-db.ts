/**
 * Waits until the development database answers a real query, then exits. `npm run dev` runs this
 * before it touches the database.
 *
 * An open port is not enough to go by. PostgreSQL opens its port first and only then finishes
 * starting, and that gap is longer after an unclean shutdown, when it has recovery to do. Anything
 * that connects in the gap is refused with "the database system is starting up".
 */
import pg from 'pg';
import { connectionTo, isLocalDatabase } from '../src/connection.ts';
import { loadDotEnv } from '../src/paths.ts';

loadDotEnv();

const connectionString = process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:5433/panel';
/**
 * Generous here, because the very first run also has to create the database cluster. One elsewhere is
 * already running and is asked once: Supabase locks a computer out after a few tries with a wrong password.
 */
const GIVE_UP_AFTER_MS = isLocalDatabase(connectionString) ? 180_000 : 0;
const RETRY_EVERY_MS = 500;
const SAY_SO_AFTER_MS = 3_000;

let lastReason = 'no answer';

async function answers(): Promise<boolean> {
  const client = new pg.Client({ ...connectionTo(connectionString), connectionTimeoutMillis: 10_000 });
  // A connection dropped mid-start raises an error event; without a listener that would end the script.
  client.on('error', () => {});
  try {
    await client.connect();
    await client.query('SELECT 1');
    return true;
  } catch (error) {
    lastReason = error instanceof Error ? error.message : String(error);
    return false;
  } finally {
    await client.end().catch(() => {});
  }
}

const startedAt = Date.now();
let saidSo = false;

while (!(await answers())) {
  const waited = Date.now() - startedAt;
  if (waited > GIVE_UP_AFTER_MS) {
    console.error(`The database is not answering. Check DATABASE_URL in server/.env. Its last answer: ${lastReason}`);
    process.exit(1);
  }
  if (!saidSo && waited > SAY_SO_AFTER_MS) {
    console.log('Waiting for the database to finish starting.');
    saidSo = true;
  }
  await new Promise((resolve) => setTimeout(resolve, RETRY_EVERY_MS));
}

console.log('The database is ready.');
