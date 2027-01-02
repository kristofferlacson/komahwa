/**
 * Until 2027-01-02 every account had its own copy of a series and all its chapters. Now a series is
 * kept once and shared, and an account keeps only what is its own. This brings a database from before
 * that over: libraries, reading places, bookmarks and changed details all stay.
 *
 * `npm run db:push` runs this before Prisma compares the tables with the schema. A new database, or one
 * that was brought over already, is left alone. It happens in one transaction: completely, or not at
 * all. The rows as they were stay in a schema of their own, "before_sharing".
 */
import pg from 'pg';
import { connectionTo } from '../src/connection.ts';
import { loadDotEnv } from '../src/paths.ts';

loadDotEnv();

const MOVE = `
  CREATE SCHEMA before_sharing;
  CREATE TABLE before_sharing."Title" AS TABLE "Title";
  CREATE TABLE before_sharing."LibraryEntry" AS TABLE "LibraryEntry";
  CREATE TABLE before_sharing."Chapter" AS TABLE "Chapter";
  CREATE TABLE before_sharing."ReadingProgress" AS TABLE "ReadingProgress";
  CREATE TABLE before_sharing."Bookmark" AS TABLE "Bookmark";

  ALTER TABLE "Title" ALTER COLUMN "ownerId" DROP NOT NULL;
  ALTER TABLE "LibraryEntry" ADD COLUMN source TEXT, ADD COLUMN edits JSONB NOT NULL DEFAULT '{}';
  ALTER TABLE "ReadingProgress" ADD COLUMN "pageCount" INTEGER;

  -- Every title is in its owner's library from the day it was added, and so is every place.
  INSERT INTO "LibraryEntry" (id, "userId", "titleId", "updatedAt")
    SELECT gen_random_uuid()::text, t."ownerId", t.id, t."updatedAt" FROM "Title" t
    WHERE NOT EXISTS (SELECT 1 FROM "LibraryEntry" e WHERE e."userId" = t."ownerId" AND e."titleId" = t.id);
  UPDATE "LibraryEntry" e SET "createdAt" = t."createdAt" FROM "Title" t WHERE t.id = e."titleId";
  DELETE FROM "ReadingProgress" p WHERE NOT EXISTS (SELECT 1 FROM "LibraryEntry" e WHERE e."userId" = p."userId" AND e."titleId" = p."titleId");

  -- A title with pages or a cover of its own stored here stays private.
  UPDATE "Title" t SET "catalogId" = NULL
    WHERE "coverKey" IS NOT NULL OR EXISTS (SELECT 1 FROM "Chapter" c WHERE c."titleId" = t.id AND c."sourceId" IS NULL);

  -- One row per series is kept, if possible one whose details nobody touched.
  CREATE TEMP TABLE series ON COMMIT DROP AS
    SELECT id AS old, first_value(id) OVER same AS kept, "updatedAt" > "createdAt" AS touched, first_value("updatedAt" > "createdAt") OVER same AS "keptTouched"
    FROM "Title" WHERE "catalogId" IS NOT NULL
    WINDOW same AS (PARTITION BY "catalogId" ORDER BY "updatedAt" > "createdAt", "createdAt", id);
  -- And one per chapter: the kept series' own, or that of another copy when it has none by that number.
  CREATE TEMP TABLE chapters ON COMMIT DROP AS
    SELECT c.id AS old, first_value(c.id) OVER (PARTITION BY s.kept, c.number ORDER BY c."titleId" <> s.kept, c."createdAt", c.id) AS kept, s.kept AS title
    FROM "Chapter" c JOIN series s ON s.old = c."titleId";

  -- What a reader changed about their copy becomes theirs. When the kept row was changed too, nobody can tell which details are the series' own, so all of them are written down.
  UPDATE "LibraryEntry" e SET edits = (
      SELECT COALESCE(jsonb_object_agg(key, value), '{}') FROM jsonb_each(to_jsonb(t))
      WHERE key IN ('name', 'format', 'publicationStatus', 'author', 'artist', 'description', 'genres', 'tags', 'releaseYear') AND (s."keptTouched" OR value IS DISTINCT FROM to_jsonb(k) -> key)
    )
    FROM series s JOIN "Title" t ON t.id = s.old JOIN "Title" k ON k.id = s.kept
    WHERE e."titleId" = s.old AND s.touched;
  -- So does a chapter source other than the one the kept series is read from.
  WITH read AS (
    SELECT c."titleId", mode() WITHIN GROUP (ORDER BY CASE WHEN "sourceId" LIKE '%:%' THEN split_part("sourceId", ':', 1) ELSE 'mangadex' END) AS source
    FROM "Chapter" c JOIN series s ON s.old = c."titleId" GROUP BY 1
  )
  UPDATE "LibraryEntry" e SET source = mine.source
    FROM series s JOIN read mine ON mine."titleId" = s.old JOIN read shared ON shared."titleId" = s.kept
    WHERE e."titleId" = s.old AND mine.source <> shared.source;

  -- Should one reader have had a series twice, their newest entry, and their newest place in each chapter, count.
  CREATE TEMP TABLE entries ON COMMIT DROP AS
    SELECT e.id, s.kept, row_number() OVER (PARTITION BY e."userId", s.kept ORDER BY e."updatedAt" DESC, e.id) AS nth
    FROM "LibraryEntry" e JOIN series s ON s.old = e."titleId";
  CREATE TEMP TABLE places ON COMMIT DROP AS
    SELECT p.id, c.kept, c.title, NULLIF(was."pageCount", 0) AS pages, row_number() OVER (one ORDER BY p."updatedAt" DESC, p.id) AS nth, max(p."completedAt") OVER one AS done, sum(p."secondsRead") OVER one AS seconds
    FROM "ReadingProgress" p JOIN chapters c ON c.old = p."chapterId" JOIN "Chapter" was ON was.id = c.old
    WINDOW one AS (PARTITION BY p."userId", c.kept);
  CREATE TEMP TABLE marks ON COMMIT DROP AS
    SELECT b.id, c.kept, row_number() OVER (PARTITION BY b."userId", c.kept, b."pageIndex" ORDER BY b."createdAt", b.id) AS nth
    FROM "Bookmark" b JOIN chapters c ON c.old = b."chapterId";

  DELETE FROM "ReadingProgress" p USING places x WHERE x.id = p.id AND nth > 1;
  UPDATE "ReadingProgress" p SET "chapterId" = x.kept, "titleId" = x.title, "pageCount" = x.pages, "completedAt" = x.done, "secondsRead" = x.seconds FROM places x WHERE x.id = p.id;
  DELETE FROM "Bookmark" b USING marks x WHERE x.id = b.id AND nth > 1;
  UPDATE "Bookmark" b SET "chapterId" = x.kept FROM marks x WHERE x.id = b.id;
  DELETE FROM "LibraryEntry" e USING entries x WHERE x.id = e.id AND nth > 1;
  UPDATE "LibraryEntry" e SET "titleId" = x.kept FROM entries x WHERE x.id = e.id;
  UPDATE "Chapter" c SET "titleId" = x.title FROM chapters x WHERE x.old = c.id AND x.kept = c.id;

  -- Nothing points at the spare copies any more.
  DELETE FROM "Title" t USING series s WHERE s.old = t.id AND s.kept <> t.id;
  UPDATE "Title" SET "ownerId" = NULL WHERE "catalogId" IS NOT NULL;
`;

const db = new pg.Client(connectionTo(process.env.DATABASE_URL!));
await db.connect();
try {
  const { rows } = await db.query<{ old: boolean }>(`SELECT to_regclass('public."Title"') IS NOT NULL AND to_regclass('public."Title_catalogId_key"') IS NULL AS old`);
  if (rows[0]!.old) {
    await db.query('BEGIN');
    await db.query('LOCK TABLE "Title", "LibraryEntry", "Chapter", "ReadingProgress", "Bookmark" IN ACCESS EXCLUSIVE MODE');
    const { rowCount } = await db.query('SELECT 1 FROM "Title" LIMIT 1');
    if (rowCount) await db.query(MOVE);
    // Prisma asks before it adds a unique index to a table that is there already, and nobody can answer it here.
    await db.query('CREATE UNIQUE INDEX "Title_catalogId_key" ON "Title" ("catalogId")');
    await db.query('COMMIT');
    if (rowCount) console.log('[db] Each series is now kept once. Every library and reading place was brought over.');
  }
} finally {
  // Without its COMMIT, all of it is undone.
  await db.end();
}
