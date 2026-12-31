/**
 * Self-check for how the chapter sources' answers become readable chapters, and how a title is
 * matched to a series at Asura Scans. Run with: npx tsx scripts/check-source.ts
 * It uses fixed data, so it needs no network.
 */
import assert from 'node:assert/strict';
import * as asura from '../src/source/asura.ts';
import { isSourceChapterId } from '../src/source/index.ts';
import { pickChapters, type Feed } from '../src/source/mangadex.ts';

/* -------------------------------------------------------------- MangaDex */

const upload = (id: string, chapter: string | null, pages: number, externalUrl: string | null = null, group = 'Group'): Feed['data'][number] => ({
  id,
  attributes: { chapter, title: null, pages, externalUrl },
  relationships: [{ type: 'scanlation_group', attributes: { name: group } }],
});

const picked = pickChapters([
  upload('b', '2', 20),
  upload('a', '1', 18, null, 'First'),
  upload('a2', '1', 19, null, 'Second'), // a second translation of chapter 1
  upload('c', '10.5', 8),
  upload('x', '3', 0, 'https://publisher.example/3'), // links out only
  upload('y', '2', 0, 'https://publisher.example/2'), // links out, but chapter 2 is also readable
  upload('z', 'extra', 12), // no usable number
  upload('o', null, 30), // a one-shot
]);

assert.deepEqual(
  picked.chapters.map((chapter) => [chapter.number, chapter.id]),
  [[0, 'o'], [1, 'a'], [2, 'b'], [10.5, 'c']],
  'one upload per chapter, ascending, first translation kept',
);
assert.equal(picked.chapters[0]?.name, 'One-shot');
assert.equal(picked.chapters[1]?.group, 'First');
assert.equal(picked.externalCount, 1, 'only chapter 3 is external-only');

/* ----------------------------------------------------------- Asura Scans */

const series = (id: number, slug: string, title: string, alt_titles: string[] = [], type = 'manhwa'): asura.AsuraSeries => ({ id, slug, title, alt_titles, type });
const solo = series(1955, 'solo-leveling', 'Solo Leveling', ['나 혼자만 레벨업', 'Only I Level Up', 'Solo Leveling: Arise']);
const sequel = series(2064, 'solo-leveling-ragnarok', 'Solo Leveling: Ragnarok', ['나 혼자만 레벨업 : 라그나로크', 'Solo Leveling']);
const reader = series(1998, 'omniscient-readers-viewpoint', 'Omniscient Reader’s Viewpoint', ['전지적 독자 시점']);
const match = (names: string[], found: asura.AsuraSeries[]) => asura.matchSeries(names, found)?.slug ?? null;

assert.equal(match(['Solo Leveling', 'Na Honjaman Level Up', '나 혼자만 레벨업'], [sequel, solo]), 'solo-leveling', 'its own title beats a sequel that lists the name');
assert.equal(match(['Solo Leveling: Ragnarok'], [sequel, solo]), 'solo-leveling-ragnarok');
assert.equal(match(["Omniscient Reader's Viewpoint"], [reader]), 'omniscient-readers-viewpoint', 'punctuation and case do not matter');
assert.equal(match(['Jeonjijeok Dokja Sijeom', '전지적 독자 시점'], [reader]), 'omniscient-readers-viewpoint', 'the name in its own script is enough');
assert.equal(match(['Solo Leveling Side Story'], [sequel, solo]), null, 'a name that is only close is no match');
assert.equal(match(['Solo'], [solo]), null, 'part of a name is no match');
assert.equal(match(['The Hero Returns'], [series(1, 'a', 'The Hero Returns'), series(2, 'b', 'The Hero Returns')]), null, 'two series with the name are no match');
assert.equal(match(['Only I Level Up'], [solo, series(3, 'c', 'Leveling Alone', ['Only I Level Up'])]), null, 'two series listing the name are no match');
assert.equal(match(['Solo Leveling'], [series(4, 'solo-leveling', 'Solo Leveling', [], 'manhua')]), null, 'a series from another country is a different one');
assert.equal(match(['Solo Leveling'], [series(5, '../admin', 'Solo Leveling')]), null, 'an odd series address is never used');
assert.equal(match(['Go'], [series(6, 'go', 'Go')]), null, 'a name too short to be sure of is no match');

const soon = new Date(Date.now() + 3_600_000).toISOString();
const past = new Date(Date.now() - 3_600_000).toISOString();
const open = asura.pickChapters('solo-leveling', [
  { number: 3, page_count: 12, early_access_until: soon }, // still early access
  { number: 2, page_count: 10, early_access_until: past },
  { number: 2, page_count: 99 }, // a second copy of chapter 2
  { number: 1.5, page_count: 4, title: ' Side story ', published_at: 'not a date' },
  { number: 1, page_count: 9, published_at: '2026-04-19T08:00:00+08:00' },
  { number: 4, page_count: 8, is_premium: true },
  { number: -1, page_count: 3 },
]);
assert.deepEqual(
  open.map((chapter) => [chapter.number, chapter.id, chapter.pageCount]),
  [[1, 'asura:solo-leveling:1', 9], [1.5, 'asura:solo-leveling:1.5', 4], [2, 'asura:solo-leveling:2', 10]],
  'open chapters only, one per number, ascending',
);
assert.equal(open[1]?.name, 'Side story');
assert.equal(open[0]?.publishedAt, '2026-04-19T00:00:00.000Z', 'a date is kept as an ISO time');
assert.equal(open[1]?.publishedAt, null, 'what is not a date is left out');
assert.equal(open[2]?.publishedAt, null);

/* ------------------------------------------------------------ chapter ids */

for (const id of ['asura:solo-leveling:1', 'asura:solo-leveling:12.5', '0f3a2b1c-1111-2222-3333-444455556666']) assert.ok(isSourceChapterId(id), id);
for (const id of ['', 'not-a-chapter', 'asura:solo-leveling', 'asura:Solo:1', 'asura:../x:1', 'asura:solo:1/../../2', 'comix:abc:1', 'asura:solo:1e3']) assert.ok(!isSourceChapterId(id), id);

console.log('source check passed');
