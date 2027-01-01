import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { ApiError } from '../errors.ts';
import { dataDir } from '../paths.ts';

/**
 * What the catalogue and the chapter sources answered before, so that nobody waits for the same
 * answer twice. Answers are kept in memory and in a folder, which is what makes a page as quick
 * right after a restart as it was before it. Names, summaries and chapter lists are kept this way.
 * A chapter's pages never are, and neither is where they can be found.
 */

const MAX_IN_MEMORY = 400;
/** After its fresh period an answer is still shown for this long, while a new one is fetched. Two days, so what was read one evening opens at once the next. */
const STALE_FOR_MS = 48 * 60 * 60_000;

interface Entry {
  value: unknown;
  freshUntil: number;
  staleUntil: number;
}

const memory = new Map<string, Entry>();
const inFlight = new Map<string, Promise<unknown>>();

const folder = () => path.join(dataDir(), 'answers');
const fileOf = (key: string) => path.join(folder(), `${createHash('sha256').update(key).digest('hex')}.json`);

function hold(key: string, entry: Entry) {
  // Re-inserting moves the key to the end, so the first key is always the oldest.
  memory.delete(key);
  memory.set(key, entry);
  if (memory.size > MAX_IN_MEMORY) memory.delete(memory.keys().next().value as string);
}

function remember(key: string, value: unknown, freshForMs: number) {
  const now = Date.now();
  const entry = { value, freshUntil: now + freshForMs, staleUntil: now + freshForMs + STALE_FOR_MS };
  hold(key, entry);
  // Nobody waits for the file. Without it, the answer is only asked for again after a restart.
  void fs.writeFile(fileOf(key), JSON.stringify(entry)).catch(() => {});
}

function forget(key: string) {
  memory.delete(key);
  void fs.rm(fileOf(key), { force: true }).catch(() => {});
}

/** The last answer: from memory, or from its file when this is the first ask since a restart. */
async function recall(key: string): Promise<Entry | undefined> {
  const known = memory.get(key);
  if (known) return known;
  // No file, or one that was cut short while it was written, both mean there is no last answer.
  const entry = await fs.readFile(fileOf(key), 'utf8').then((text) => JSON.parse(text) as Entry).catch(() => undefined);
  if (entry) hold(key, entry);
  return entry;
}

/**
 * Answers from what is kept while it is fresh. An older answer that is still around is given back
 * at once too, and `load` fetches a new one for whoever asks next. Only a first ask waits, and only
 * a first ask can fail. How long an answer stays fresh may depend on the answer.
 */
export async function kept<T>(key: string, freshFor: number | ((value: T) => number), load: () => Promise<T>): Promise<T> {
  const hit = await recall(key);
  if (hit && hit.freshUntil > Date.now()) return hit.value as T;
  const usable = hit && hit.staleUntil > Date.now() ? hit : null;

  let running = inFlight.get(key) as Promise<T> | undefined;
  if (!running) {
    running = load()
      .then(
        (value) => {
          remember(key, value, typeof freshFor === 'number' ? freshFor : freshFor(value));
          return value;
        },
        (error: unknown) => {
          const missing = error instanceof ApiError && error.code === 'NOT_FOUND';
          // What is gone where it came from is forgotten here too.
          if (missing) forget(key);
          if (!missing && usable) return usable.value as T;
          throw error;
        },
      )
      .finally(() => inFlight.delete(key));
    inFlight.set(key, running);
  }
  if (!usable) return running;
  // Nobody is waiting on this one, so nobody is there to hear that it failed.
  running.catch(() => {});
  return usable.value as T;
}

/** True when the answer `kept` just gave back was an older one, so a newer one is on its way. */
export const isStale = (key: string) => (memory.get(key)?.freshUntil ?? 0) <= Date.now();

/** Makes the folder, and clears out of it what is too old to be shown. Done once, when the server starts. */
export async function tidyKept(): Promise<void> {
  await fs.mkdir(folder(), { recursive: true });
  for (const name of await fs.readdir(folder())) {
    const file = path.join(folder(), name);
    if (Date.now() - (await fs.stat(file)).mtimeMs > STALE_FOR_MS) await fs.rm(file, { force: true });
  }
}
