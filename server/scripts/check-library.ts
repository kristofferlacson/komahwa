/**
 * Self-check for the shared library: how a database in which every account had its own copy of a series
 * is brought over (share-series.ts), and that readers of one series never see or change what is another's.
 * Run with: npx tsx scripts/check-library.ts
 * It starts an empty PostgreSQL of its own in a temporary folder, and needs no network.
 */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import { createServer, type AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import { serverDir } from '../src/paths.ts';

const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'komahwa-check-library-'));
const port = await new Promise<number>((resolve) => {
  const probe = createServer().listen(0, '127.0.0.1', () => {
    const { port: free } = probe.address() as AddressInfo;
    probe.close(() => resolve(free));
  });
});
process.env.DATA_DIR = folder;
process.env.DATABASE_URL = `postgresql://postgres:postgres@127.0.0.1:${port}/postgres`;
process.env.BETTER_AUTH_SECRET ||= 'only-for-this-check-only-for-this-check';

const postgres = new EmbeddedPostgres({
  databaseDir: path.join(folder, 'pg'),
  port,
  user: 'postgres',
  password: 'postgres',
  persistent: false,
  initdbFlags: ['--encoding=UTF8', '--locale=C', '--no-sync'],
  postgresFlags: ['-h', '127.0.0.1', '-c', 'fsync=off'],
  onLog: () => {},
  onError: () => {},
});
await postgres.initialise();
await postgres.start();

const db = new pg.Client(process.env.DATABASE_URL);
await db.connect();
const ask = async (sql: string, values: unknown[] = []) => (await db.query(sql, values)).rows;

/** The steps of `npm run db:push` that this is about. */
const run = (...args: string[]) => promisify(execFile)(process.execPath, args, { cwd: serverDir });
const bringOver = () => run('--import', 'tsx', 'scripts/share-series.ts');
const push = () => run('node_modules/prisma/build/index.js', 'db', 'push');

/** A chapter's id at one of two sources. */
const at = (source: string, number: number) => (source === 'asura' ? `asura:gatekeeper:${number}` : `weebcentral:01M96J12SYNW4DKRN9EBMCHH${number}X`);

try {
  /* ------------------------------------------------ bringing a library over */

  // An empty database has nothing to bring over.
  await bringOver();
  await push();
  // Back to how the tables were before series were shared.
  await ask(`ALTER TABLE "ReadingProgress" DROP CONSTRAINT "ReadingProgress_userId_titleId_fkey", DROP COLUMN "pageCount"`);
  await ask(`ALTER TABLE "LibraryEntry" DROP COLUMN source, DROP COLUMN edits`);
  await ask(`DROP INDEX "Title_catalogId_key"`);

  const OLD = '2026-12-01T10:00:00.000Z';
  const LATER = '2026-12-05T10:00:00.000Z';
  for (const id of ['ana', 'ben']) await ask(`INSERT INTO "user" (id, name, email, "updatedAt") VALUES ($1, $1, $1 || '@example.com', $2)`, [id, OLD]);
  const title = async (id: string, owner: string, catalogId: number | null, name: string, updatedAt = OLD) => {
    await ask(`INSERT INTO "Title" (id, "ownerId", "catalogId", name, format, genres, tags, author, "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, 'MANHWA', '{Action}', '{}', 'Kim', $5, $6)`, [id, owner, catalogId, name, OLD, updatedAt]);
    await ask(`INSERT INTO "LibraryEntry" (id, "userId", "titleId", shelf, notes, "updatedAt") VALUES ($1 || '-entry', $2, $1, 'READING', $1, $3)`, [id, owner, updatedAt]);
  };
  const chapter = (id: string, titleId: string, number: number, sourceId: string | null) =>
    ask(`INSERT INTO "Chapter" (id, "titleId", number, "pageCount", "sourceId", "updatedAt") VALUES ($1, $2, $3, 20, $4, $5)`, [id, titleId, number, sourceId, OLD]);
  const place = (owner: string, titleId: string, chapterId: string, pageIndex: number, completedAt: string | null) =>
    ask(`INSERT INTO "ReadingProgress" (id, "userId", "titleId", "chapterId", "pageIndex", "completedAt", "secondsRead", "updatedAt") VALUES ($3 || '-place', $1, $2, $3, $4, $5, 60, $6)`, [owner, titleId, chapterId, pageIndex, completedAt, LATER]);

  // Ana and Ben both have series 1. Ana renamed hers; Ben reads his from another source, where there is a third chapter.
  await title('a1', 'ana', 1, 'My own name for it', LATER);
  await title('b1', 'ben', 1, 'Gatekeeper');
  for (const number of [1, 2]) {
    await chapter(`a1-${number}`, 'a1', number, at('asura', number));
    await chapter(`b1-${number}`, 'b1', number, at('weebcentral', number));
  }
  await chapter('b1-3', 'b1', 3, at('weebcentral', 3));
  await place('ana', 'a1', 'a1-2', 7, null);
  await place('ben', 'b1', 'b1-2', 19, OLD);
  await place('ben', 'b1', 'b1-3', 4, null);
  await ask(`INSERT INTO "Bookmark" (id, "userId", "chapterId", "pageIndex") VALUES ('mark', 'ana', 'a1-1', 3)`);
  // Only Ana has series 2, and changed it. And a title whose pages are stored here.
  await title('a2', 'ana', 2, 'Changed', LATER);
  await title('a3', 'ana', null, 'From an import');
  await chapter('a3-1', 'a3', 1, null);

  await bringOver();
  await push();
  const before = await ask(`SELECT * FROM "Title" ORDER BY id`);
  await bringOver();
  assert.deepEqual(await ask(`SELECT * FROM "Title" ORDER BY id`), before, 'the next start changes nothing');
  assert.deepEqual(before.map((row) => [row.id, row.ownerId, row.catalogId, row.name]), [['a2', null, 2, 'Changed'], ['a3', 'ana', null, 'From an import'], ['b1', null, 1, 'Gatekeeper']], 'one row per series, the untouched one; stored pages stay private');
  assert.deepEqual(await ask(`SELECT count(*)::int AS rows FROM before_sharing."Title"`), [{ rows: 4 }], 'the rows as they were are still there');
  assert.deepEqual(await ask(`SELECT "chapterId", "pageIndex" FROM "Bookmark"`), [{ chapterId: 'b1-1', pageIndex: 3 }], 'bookmarks moved along');

  const { prisma } = await import('../src/db.ts');
  const { kept } = await import('../src/lib/kept.ts');
  const { deleteChapter, getChapterDetail, saveProgress } = await import('../src/library/chapters.ts');
  const { addFromCatalog, deleteTitle, getTitleDetail, listTitles, updateTitle } = await import('../src/library/titles.ts');
  /** A reader's own title for a catalogue entry, in full. */
  const own = async (userId: string, catalogId: number) => {
    const title = (await listTitles(userId)).find((one) => one.catalogId === catalogId);
    return title && getTitleDetail(userId, title.id);
  };

  // Stands in for the internet: AniList knows series 1 and 3, and two sources have chapters of them. Nobody else answers.
  globalThis.fetch = async (input, init) => {
    if (new URL(String(input)).host !== 'graphql.anilist.co') return Response.json({}, { status: 500 });
    const { id } = JSON.parse(String(init!.body)).variables;
    return Response.json({ data: { Media: { id, type: 'MANGA', format: 'MANGA', countryOfOrigin: 'KR', status: 'RELEASING', isAdult: false, genres: ['Action'], title: { english: id === 1 ? 'Gatekeeper' : 'Third' } } } });
  };
  const listing = (key: string, numbers: number[]) => ({
    key,
    name: key,
    listing: { source: { name: key, url: '' }, externalCount: 0, chapters: numbers.map((number) => ({ id: at(key, number), number, name: null, pageCount: 20, group: null, publishedAt: null })) },
  });
  for (const id of [1, 2, 3]) await kept(`chapters:${id}`, 600_000, async () => [listing('weebcentral', [1, 2, 3]), listing('asura', [1, 2])]);

  const ana = (await own('ana', 1))!;
  assert.deepEqual([ana.id, ana.name, ana.author, ana.notes, ana.source, ana.chapterCount], ['b1', 'My own name for it', 'Kim', 'a1', 'asura', 3], 'Ana keeps her name for it, her notes and her source');
  assert.deepEqual([ana.position?.chapterNumber, ana.position?.pageIndex, ana.position?.pageCount, ana.createdAt], [2, 7, 20, OLD], 'and her place');
  const ben = (await own('ben', 1))!;
  assert.deepEqual([ben.name, ben.notes, ben.source, ben.chaptersRead, ben.position?.chapterNumber, ben.position?.pageIndex], ['Gatekeeper', 'b1', 'weebcentral', 1, 3, 4], 'so does Ben');
  assert.equal((await listTitles('ana')).length, 3);
  assert.equal((await own('ana', 2))!.name, 'Changed');

  /* ------------------------------------------------------- sharing a series */

  const [first, second] = await Promise.all([addFromCatalog('ana', 3), addFromCatalog('ben', 3)]);
  assert.equal(first.id, second.id, 'added by two readers at once, a series is there once');
  assert.deepEqual([first.chapterCount, first.position, first.nextChapterId, first.shelf], [3, null, first.chapters[0]!.id, 'PLAN_TO_READ'], 'it has every chapter, and opens at the first');
  await updateTitle('ana', first.id, { rating: 9, notes: 'Mine', name: 'Renamed', author: 'Lee', tags: ['gates'] });
  const again = await addFromCatalog('ana', 3);
  assert.deepEqual([again.rating, again.notes, again.name, again.author, again.tags, again.createdAt], [9, 'Mine', 'Renamed', 'Lee', ['gates'], first.createdAt], 'adding it again changes nothing');
  const others = await getTitleDetail('ben', first.id);
  assert.deepEqual([others.rating, others.notes, others.name, others.author, others.tags], [null, null, 'Third', null, []], 'nobody else sees a change');
  const back = await updateTitle('ana', first.id, { name: 'Third', author: null, favorite: true });
  assert.deepEqual([back.name, back.author, back.tags, back.rating, back.favorite], ['Third', null, ['gates'], 9, true]);
  assert.deepEqual(await ask(`SELECT edits FROM "LibraryEntry" WHERE "userId" = 'ana' AND "titleId" = $1`, [first.id]), [{ edits: { tags: ['gates'] } }], 'a detail put back to the series\' own follows the series again');

  // Nobody has looked up series 4 yet, and the sources take their time.
  void kept('chapters:4', 600_000, () => new Promise((resolve) => setTimeout(resolve, 900, [listing('weebcentral', [1, 2])])));
  const quick = await addFromCatalog('ben', 4);
  assert.deepEqual([quick.chapterCount, quick.nextChapterId], [0, null], 'adding does not wait for a chapter list that has yet to be fetched');
  assert.equal((await getTitleDetail('ben', quick.id)).chapterCount, 2, 'the next look at the title does');

  /* ------------------------------------------- finding a way around in it */

  // This is the browser's part, done on what the server gives it. Its types are the client's own, so they are not looked at here.
  const { findTitles, unfinished } = await import(new URL('../../client/src/lib/library.ts', import.meta.url).href);
  const shelf = (await listTitles('ana')).concat(await listTitles('ben'));
  const names = (titles: typeof shelf) => titles.map((title) => title.name);
  assert.deepEqual(names(findTitles(shelf, { sort: 'name' })), [...names(shelf)].sort((a, b) => a.localeCompare(b, 'en', { numeric: true })));
  assert.deepEqual(names(findTitles(shelf, { q: 'KIM', shelf: 'READING', sort: 'added' })).length, 4, 'a search looks at authors too, in any case');
  assert.deepEqual(names(findTitles(shelf, { genre: 'action', favorite: true })), ['Third']);
  assert.deepEqual(names(unfinished(shelf)), ['Gatekeeper', 'My own name for it'], 'only what was started and has something left is there to continue');
  assert.deepEqual(names(unfinished(shelf.map((title) => ({ ...title, shelf: 'DROPPED' as const })))), []);

  /* ---------------------------------------------------------------- places */

  const [one, two] = first.chapters;
  await saveProgress('ana', one!.id, { pageIndex: 4, pageCount: 18, secondsDelta: 30 });
  await saveProgress('ana', one!.id, { pageIndex: 17, pageCount: 18, completed: true, secondsDelta: 30 });
  await saveProgress('ana', one!.id, { pageIndex: 2, pageCount: 18 });
  const read = await getTitleDetail('ana', first.id);
  assert.deepEqual([read.shelf, read.chaptersRead, read.secondsRead, read.nextChapterId, read.position?.pageIndex, read.position?.percent], ['READING', 1, 60, two!.id, 0, 33], 'a finished chapter stays finished, and the next one is up');
  assert.deepEqual([read.chapters[0]!.read, read.chapters[0]!.pageCount], [true, 18]);
  assert.deepEqual([(await getTitleDetail('ben', first.id)).position, (await getTitleDetail('ben', first.id)).shelf], [null, 'PLAN_TO_READ'], 'a place is the reader\'s own');

  /* ---------------------------------------------------- keeping others out */

  await ask(`INSERT INTO "user" (id, name, email, "updatedAt") VALUES ('cleo', 'cleo', 'cleo@example.com', $1)`, [OLD]);
  const gone = { code: 'NOT_FOUND' };
  await assert.rejects(getTitleDetail('cleo', first.id), gone);
  await assert.rejects(updateTitle('cleo', first.id, { rating: 1 }), gone);
  await assert.rejects(getChapterDetail('cleo', one!.id), gone);
  await assert.rejects(saveProgress('cleo', one!.id, { pageIndex: 1 }), gone);
  await assert.rejects(deleteTitle('cleo', first.id), gone);
  await assert.rejects(deleteChapter('ana', one!.id), gone, 'a chapter everyone shares cannot be deleted');
  await assert.rejects(getTitleDetail('ben', 'a3'), gone, 'a private title is its owner\'s alone');

  await deleteTitle('ana', first.id);
  assert.equal(await own('ana', 3), undefined);
  assert.equal((await getTitleDetail('ben', first.id)).chapterCount, 3, 'taken out of one library, a series stays in the others');
  assert.deepEqual([(await addFromCatalog('ana', 3)).position, (await addFromCatalog('ana', 3)).rating], [null, null], 'and comes back as new');
  await deleteTitle('ana', 'a3');
  assert.deepEqual(await ask(`SELECT id FROM "Title" WHERE id = 'a3'`), [], 'a private title goes for good');

  await prisma.$disconnect();
  console.log('library check passed');
} finally {
  await db.end();
  await postgres.stop();
  await fs.rm(folder, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
}
