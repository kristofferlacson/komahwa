/**
 * Self-check for how the chapter sources' answers become readable chapters, how a title is
 * matched to a series at Asura Scans, Lagoon Scans and Weeb Central, how the source a title is read
 * from is settled, and how the sources' lists become one. Run with: npx tsx scripts/check-source.ts
 * It also covers how artwork is made smaller and how the catalogue's answers are remembered.
 * It uses fixed data, so it needs no network.
 */
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { isArtAddress, shrink } from '../src/catalog/art.ts';
import { pickByName, pickOtherNames, type Series } from '../src/catalog/names.ts';
import { ask } from '../src/catalog/source.ts';
import * as asura from '../src/source/asura.ts';
import { chooseListing, isSourceChapterId, mergeListings, mostUsedSource } from '../src/source/index.ts';
import * as lagoon from '../src/source/lagoon.ts';
import type { SourceChapter, SourceListing } from '../src/source/shared.ts';
import { pickChapters, type Feed } from '../src/source/mangadex.ts';
import * as weebcentral from '../src/source/weebcentral.ts';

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

/* ---------------------------------------------------------- Lagoon Scans */

const result = (slug: string, title: string, type = 'Manhwa') =>
  `<div class="bsx"> <a href="https://lagoonscans.com/manga/${slug}/" title="${title}"> <div class="limit"> <span class="type ${type}"></span> <img src="x.jpg"/> </div> <div class="tt"> ${title} </div> </a> </div>`;
const results = lagoon.readSearch(`<div class="listupd">${result('ctrlaltresign', 'Ctrl+Alt+Resign')}${result('hero-s-return', 'The Hero&#8217;s Return')}${result('other', 'Ctrl+Alt+Resign', 'Manga')}${result('../admin', 'Odd')}</div>`);
assert.deepEqual(results, [{ slug: 'ctrlaltresign', title: 'Ctrl+Alt+Resign' }, { slug: 'hero-s-return', title: 'The Hero s Return' }], 'only Korean series with a plain page name are read');
assert.equal(lagoon.matchSeries(['Ijik Log', 'Ctrl+Alt+Resign'], results), 'ctrlaltresign');
assert.equal(lagoon.matchSeries(["The Hero's Return"], results), 'hero-s-return', 'punctuation does not matter');
assert.equal(lagoon.matchSeries(['Ctrl'], results), null, 'part of a name is no match');
assert.equal(lagoon.matchSeries(['Twin'], [{ slug: 'a', title: 'Twin' }, { slug: 'b', title: 'Twin' }]), null, 'two series with the name are no match');

const row = (number: string, slug: string, time: string) => `<li data-c="1" data-n="${number}"><a href="https://lagoonscans.com/${slug}/"><span class="n">Chapter ${number}</span><time class="m" datetime="${time}">Some day</time></a></li>`;
const listed = lagoon.readChapters(`<ul class="cl" id="cl"> ${row('62', 'x-chapter-62', '2026-12-28T18:05:20+00:00')}${row('61.5', 'x-chapter-61-5', 'soon')}${row('62', 'x-chapter-62-again', '')}${row('1', '../x', '')}${row('1', 'x-chapter-1', '2025-01-02T00:00:00+00:00')}</ul>`);
assert.deepEqual(listed.map((chapter) => [chapter.number, chapter.id, chapter.publishedAt]), [
  [1, 'lagoon:x-chapter-1', '2025-01-02T00:00:00.000Z'],
  [61.5, 'lagoon:x-chapter-61-5', null],
  [62, 'lagoon:x-chapter-62', '2026-12-28T18:05:20.000Z'],
]);
assert.ok(listed.every((chapter) => lagoon.owns(chapter.id)));

assert.deepEqual(lagoon.readPages('<script>ts_reader.run({"post_id":1,"sources":[{"source":"Server 1","images":["https:\\/\\/lagoonscans.com\\/a\\/01.avif","https:\\/\\/lagoonscans.com\\/a\\/02.avif",3]}]});</script>'), ['https://lagoonscans.com/a/01.avif', 'https://lagoonscans.com/a/02.avif']);
assert.deepEqual(lagoon.readPages('<p>No reader on this page</p>'), []);
assert.deepEqual(lagoon.readPages('<script>ts_reader.run({broken});</script>'), []);

/* ------------------------------------------------------ one list from all */

const from = (name: string | null, numbers: number[], group: string | null = null): SourceListing => ({
  source: name ? { name, url: `https://${name}.example` } : null,
  chapters: numbers.map((number): SourceChapter => ({ id: `${name}-${number}`, number, name: null, pageCount: 0, group, publishedAt: null })),
  externalCount: 0,
});
// The first source is the one read from. It has gaps and is behind; the second fills both; the third has nothing new.
const whole = mergeListings([from('first', [1, 4]), from('second', [1, 2, 3, 4, 5, 6], 'A group'), from('third', [2])]);
assert.deepEqual(whole?.chapters.map((chapter) => chapter.id), ['first-1', 'second-2', 'second-3', 'first-4', 'second-5', 'second-6']);
assert.deepEqual(whole?.source, { name: 'first and second', url: 'https://first.example' }, 'the source read from is credited first, then the ones that fill its gaps');
assert.deepEqual(whole?.chapters.map((chapter) => chapter.group), [null, 'A group', 'A group', null, 'A group', 'A group']);
assert.deepEqual(mergeListings([from('first', [1]), from('second', [2])])?.chapters.map((chapter) => chapter.group), [null, 'second'], 'a chapter from another source says which');
assert.equal(mergeListings([from('first', [1, 2]), from(null, [])])?.source?.name, 'first');
assert.equal(mergeListings([from(null, []), from('lists it', [])])?.source?.name, 'lists it', 'with nothing to read, the source that lists the title answers');
assert.equal(mergeListings([from(null, [])])?.source, null);
assert.equal(mergeListings([]), null);

/* -------------------------------------------- which source a title is on */

const answers = [
  { key: 'a', name: 'first', listing: from('first', [1, 4]) },
  { key: 'b', name: 'second', listing: from('second', [1, 2, 3, 4, 5, 6], 'A group') },
  { key: 'c', name: 'third', listing: from('third', [2]) },
  { key: 'd', name: 'lists it only', listing: from('lists it only', []) },
  { key: 'e', name: 'without it', listing: from(null, []) },
  { key: 'f', name: 'silent', listing: null },
];
const auto = chooseListing(answers);
assert.equal(auto?.key, 'b', 'left alone, a title is read from the source with the most chapters');
assert.deepEqual(auto?.options, [
  { key: 'b', name: 'second', chapterCount: 6 },
  { key: 'a', name: 'first', chapterCount: 2 },
  { key: 'c', name: 'third', chapterCount: 1 },
  { key: 'd', name: 'lists it only', chapterCount: 0 },
  { key: 'e', name: 'without it', chapterCount: 0 },
  { key: 'f', name: 'silent', chapterCount: null },
], 'every source that was asked is named, the largest first; one that did not answer has no count');
assert.ok(auto?.chapters.every((chapter) => chapter.id.startsWith('second-')));
const chosen = chooseListing(answers, 'a');
assert.equal(chosen?.key, 'a', "the reader's choice is the one read from");
assert.deepEqual(chosen?.chapters.map((chapter) => chapter.id), ['first-1', 'second-2', 'second-3', 'first-4', 'second-5', 'second-6'], 'and what it lacks still comes from the others');
assert.equal(chosen?.source?.name, 'first and second');
assert.deepEqual(chosen?.options, auto?.options, 'the choice does not change what is offered');
for (const pick of ['d', 'e', 'f', 'nowhere', null]) assert.equal(chooseListing(answers, pick)?.key, 'b', `a choice that has no chapters of the title (${pick}) is not followed`);
assert.equal(chooseListing([{ key: 'x', name: 'x', listing: from('x', [1, 2]) }, { key: 'y', name: 'y', listing: from('y', [3, 4]) }])?.key, 'x', 'between sources with as many chapters, the one that was asked first');
const nothing = chooseListing(answers.slice(3));
assert.deepEqual([nothing?.key, nothing?.options.map((option) => option.chapterCount), nothing?.source?.name], [null, [0, 0, null], 'lists it only'], 'with nothing to read there is no source to choose');
assert.equal(chooseListing([]), null);
assert.equal(chooseListing(answers.slice(5)), null, 'when no source answered there is nothing to show');

assert.equal(mostUsedSource(['asura:solo:1', 'lagoon:solo-chapter-2', 'asura:solo:3', null, 'not-a-chapter']), 'asura');
assert.equal(mostUsedSource([null]), null);

/* ----------------------------------------------------------- Weeb Central */

const wcSeries = '01J76XYBWA1TEW2EBDYC9E3C9G';
const wcOther = '01J76XYCPSY3C4BNPBRY8JMCBE';
const wcSearch = `
<article class="bg-base-300"><a href="https://weebcentral.com/series/${wcSeries}/Grand-Blue" class="link link-hover" data-tip="Grand Blue Dreaming"><h2>Grand Blue Dreaming</h2></a><section><div>Manga</div></section></article>
<article class="bg-base-300"><a href="https://weebcentral.com/series/${wcOther}/Rock-Paper" class="link link-hover" data-tip="Rock &amp; Paper"><h2>Rock &amp; Paper</h2></a></article>`;
assert.deepEqual(weebcentral.readSearch(wcSearch).map((series) => series.id), [wcSeries, wcOther], 'search results in the order given');
assert.equal(weebcentral.readSearch(wcSearch)[0]?.title, 'Grand Blue Dreaming');
assert.deepEqual(weebcentral.readSearch('<p>No results</p>'), []);
assert.equal(weebcentral.readCatalogId('<li><a href="https://anilist.co/manga/87395" target="_blank">AniList</a></li>'), 87395, 'a series page says which catalogue title it is');
assert.equal(weebcentral.readCatalogId('<li><a href="https://www.mangaupdates.com/series/u63f9zm">MangaUpdates</a></li>'), null);

const wcRow = (id: string, text: string, when: string) => `<div class="flex items-center"><a href="/chapters/${id}" class="flex-1"> <span class="grow"> <span class="">${text}</span> </span> <time class="text-datetime" datetime="${when}">${when}</time> </a></div>`;
const wcChapters = weebcentral.readChapters(
  [
    wcRow('01M96J12SYNW4DKRN9EBMCHH6X', 'Chapter 112.5', '2026-12-06T20:51:48.158Z'),
    wcRow('01M96J12SYNW4DKRN9EBMCHH6Y', 'Chapter 112', '2026-09-06T17:14:43.148Z'),
    wcRow('01M96J12SYNW4DKRN9EBMCHH6Z', 'Chapter 112', '2026-09-01T00:00:00.000Z'),
    wcRow('01M96J12SYNW4DKRN9EBMCHH70', 'S2 - Chapter 3', '2026-08-01T00:00:00.000Z'),
    wcRow('01M96J12SYNW4DKRN9EBMCHH71', 'Episode 1', 'not a date'),
    wcRow('not-an-id', 'Chapter 5', '2026-08-01T00:00:00.000Z'),
  ].join('\n'),
);
assert.deepEqual(
  wcChapters.map(({ id, number, publishedAt }) => [id, number, publishedAt]),
  [
    ['weebcentral:01M96J12SYNW4DKRN9EBMCHH71', 1, null],
    ['weebcentral:01M96J12SYNW4DKRN9EBMCHH6Y', 112, '2026-09-06T17:14:43.148Z'],
    ['weebcentral:01M96J12SYNW4DKRN9EBMCHH6X', 112.5, '2026-12-06T20:51:48.158Z'],
  ],
  'plainly numbered chapters only, one per number (the newer upload), ascending',
);
assert.ok(wcChapters.every((chapter) => isSourceChapterId(chapter.id)));
assert.deepEqual(
  weebcentral.readPages('<img\n\t\tsrc="https://scans.example.us/manga/Grand-Blue/0112.5-001.png"\n\t\tclass="mx-auto"\n\t\talt="Page 1" />\n<img src="/static/images/broken_image.jpg" alt="" /><img src="https://scans.example.us/a?b=1&amp;c=2" alt="Page 2">'),
  ['https://scans.example.us/manga/Grand-Blue/0112.5-001.png', 'https://scans.example.us/a?b=1&c=2'],
  'only the pages, in order',
);

/* ------------------------------------------------------------ other names *//* ------------------------------------------------------------ other names */

const known = (id: number | null, ...titles: [string, string][]): Series => ({ source: { anilist: { id } }, titles: titles.map(([language, title]) => ({ language, title })) });
const resign = known(188781, ['ko', '이직로그'], ['en', 'Ctrl+Alt+Resign'], ['ko-Latn', 'Ijik Log'], ['en', 'Job Change Log'], ['en', 'Job Log'], ['en', 'Job-Log'], ['vi', 'Nhật Kí Đổi Việc']);
assert.deepEqual(pickByName('job change log', [known(7, ['en', 'Another Job']), resign, known(null, ['en', 'Job Change Log 2']), resign]), [{ id: 188781, name: 'Job Change Log' }], 'only titles that carry the typed words, once each, and only those the catalogue can show');
assert.deepEqual(pickByName('JOB-CHANGE', [resign]), [{ id: 188781, name: 'Job Change Log' }], 'part of a name finds it, whatever its punctuation');
assert.deepEqual(pickByName('jo', [resign]), [], 'two letters are not a name');
assert.deepEqual(pickOtherNames(resign, ['Ctrl+Alt+Resign', 'Ijik Log', null]), ['Job Change Log', 'Job Log'], 'English names, without the ones already shown and without repeats');
assert.deepEqual(pickOtherNames(null, ['Anything']), []);

/* ------------------------------------------------------------ chapter ids */

for (const id of ['asura:solo-leveling:1', 'asura:solo-leveling:12.5', '0f3a2b1c-1111-2222-3333-444455556666', 'lagoon:ctrlaltresign-chapter-62', 'weebcentral:01M96J12SYNW4DKRN9EBMCHH6X']) assert.ok(isSourceChapterId(id), id);
for (const id of ['', 'not-a-chapter', 'asura:solo-leveling', 'asura:Solo:1', 'asura:../x:1', 'asura:solo:1/../../2', 'comix:abc:1', 'asura:solo:1e3', 'lagoon:', 'lagoon:../x', 'lagoon:a/b', 'lagoon:Chapter-1', 'weebcentral:', 'weebcentral:01M96J12SYNW4DKRN9EBMCHH6', 'weebcentral:01m96j12synw4dkrn9ebmchh6x', 'weebcentral:../../../../../../etc/passwd']) assert.ok(!isSourceChapterId(id), id);

/* ---------------------------------------------------------------- artwork */

for (const address of ['https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx1-a.jpg', 'https://anilist.co/img/x.png']) assert.ok(isArtAddress(address), address);
for (const address of ['http://s4.anilist.co/x.jpg', 'https://anilist.co.example.com/x.jpg', 'https://notanilist.co/x.jpg', 'https://127.0.0.1/x.jpg', 'file:///etc/passwd', 'x']) assert.ok(!isArtAddress(address), address);

const tall = await sharp({ create: { width: 1000, height: 1500, channels: 3, background: '#663399' } }).jpeg().toBuffer();
const small = await sharp(await shrink(tall, 360)).metadata();
assert.deepEqual([small.format, small.width, small.height], ['webp', 360, 540], 'a cover is made narrower, keeps its shape, and comes out as WebP');
assert.equal((await sharp(await shrink(tall, 1920)).metadata()).width, 1000, 'a picture is never made larger than it is');

/* ------------------------------------------------ the catalogue's memory */

// AniList is stood in for here: every ask is counted, and it can be made to fail.
const realFetch = globalThis.fetch;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let asked = 0;
let down = false;
globalThis.fetch = (async () => {
  asked += 1;
  if (down) throw new Error('down');
  return new Response(JSON.stringify({ data: { answer: asked } }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}) as typeof fetch;

assert.deepEqual(await ask('{q}', {}, 300), { answer: 1 }, 'a first ask waits for AniList');
assert.deepEqual(await ask('{q}', {}, 300), { answer: 1 }, 'a fresh answer is not asked for again');
await pause(350);
assert.deepEqual(await ask('{q}', {}, 300), { answer: 1 }, 'an older answer is shown at once');
await pause(30);
assert.deepEqual(await ask('{q}', {}, 300), { answer: 2 }, 'and whoever asks next gets the new one');
assert.equal(asked, 2, 'which took one more ask, not two');
down = true;
await pause(350);
assert.deepEqual(await ask('{q}', {}, 300), { answer: 2 }, 'AniList failing behind the scenes costs the reader nothing');
await pause(30);
await assert.rejects(ask('{never seen}', {}, 300), 'only a first ask can fail');
globalThis.fetch = realFetch;

console.log('source check passed');
