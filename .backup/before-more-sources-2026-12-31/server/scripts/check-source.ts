/**
 * Self-check for how MangaDex uploads become readable chapters. Run with: npx tsx scripts/check-source.ts
 * It uses fixed data, so it needs no network.
 */
import assert from 'node:assert/strict';
import { pickChapters, type Feed } from '../src/source/mangadex.ts';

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
console.log('source check passed');
