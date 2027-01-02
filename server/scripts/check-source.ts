/**
 * Self-check for how the chapter sources' answers become readable chapters, how a title is
 * matched to a series at Asura Scans, Lagoon Scans, Weeb Central and manga18fx, how the source a
 * title is read from is settled, and how the sources' lists become one. It also covers which mature
 * titles may be shown and to whom, how artwork is made smaller, how answers are kept, also across a
 * restart, and how the database is reached. Run with: npx tsx scripts/check-source.ts
 * It uses fixed data, so it needs no network.
 */
import assert from 'node:assert/strict';
import { X509Certificate } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { PassThrough, Readable, Writable } from 'node:stream';
import { setTimeout as wait } from 'node:timers/promises';
import type { Response } from 'express';
import sharp from 'sharp';
import { art, isArtAddress, shrink } from '../src/catalog/art.ts';
import { getCatalogNames, heldBack, searchCatalog } from '../src/catalog/catalog.ts';
import { castIsAdult, maturityOf, setInSchool, shows, taggedYoung, type AgeSigns } from '../src/catalog/maturity.ts';
import { pickByName, pickOtherNames, type Series } from '../src/catalog/names.ts';
import { ask } from '../src/catalog/source.ts';
import { connectionTo } from '../src/connection.ts';
import { ApiError } from '../src/errors.ts';
import { isStale, kept, tidyKept } from '../src/lib/kept.ts';
import { passOn } from '../src/lib/send.ts';
import { maturityIn } from '../src/library/genres.ts';
import * as asura from '../src/source/asura.ts';
import { chooseListing, isSourceChapterId, mergeListings, mostUsedSource, pageImage } from '../src/source/index.ts';
import * as lagoon from '../src/source/lagoon.ts';
import * as manga18fx from '../src/source/manga18fx.ts';
import { allAtOnce, type SourceChapter, type SourceListing } from '../src/source/shared.ts';
import { pickChapters, type Feed } from '../src/source/mangadex.ts';
import * as weebcentral from '../src/source/weebcentral.ts';

// Answers are kept in a folder of this run's own, never in the app's.
process.env.DATA_DIR = await fs.mkdtemp(path.join(os.tmpdir(), 'check-source-'));
await tidyKept();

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
    wcRow('01M96J12SYNW4DKRN9EBMCHH72', '# 7', '2026-08-01T00:00:00.000Z'), // some series number their chapters without the word
    wcRow('not-an-id', 'Chapter 5', '2026-08-01T00:00:00.000Z'),
  ].join('\n'),
);
assert.deepEqual(
  wcChapters.map(({ id, number, publishedAt }) => [id, number, publishedAt]),
  [
    ['weebcentral:01M96J12SYNW4DKRN9EBMCHH71', 1, null],
    ['weebcentral:01M96J12SYNW4DKRN9EBMCHH72', 7, '2026-08-01T00:00:00.000Z'],
    ['weebcentral:01M96J12SYNW4DKRN9EBMCHH6Y', 112, '2026-09-06T17:14:43.148Z'],
    ['weebcentral:01M96J12SYNW4DKRN9EBMCHH6X', 112.5, '2026-12-06T20:51:48.158Z'],
  ],
  'plainly numbered chapters only, one per number (the newer upload), ascending',
);
assert.ok(wcChapters.every((chapter) => isSourceChapterId(chapter.id)));
const wcOwnWord = (...rows: string[]) => weebcentral.readChapters(rows.map((text, index) => wcRow(`01M96J12SYNW4DKRN9EBMCH0${10 + index}`, text, '2026-08-01T00:00:00.000Z')).join('\n')).map(({ id, number }) => [id.slice(-2), number]);
assert.deepEqual(wcOwnWord('Extra 1', 'Mission 2', 'Mission 1'), [['12', 1], ['11', 2]], 'a series may count in a word of its own, and an extra is not one of its chapters');
assert.deepEqual(wcOwnWord('Extra 2', 'Extra 1', 'Chapter 1'), [['12', 1]], 'nor where the extras are the most');
assert.deepEqual(wcOwnWord('Volume 2', 'Volume 1'), [], 'volumes are not chapters');
assert.deepEqual(
  weebcentral.readPages('<img\n\t\tsrc="https://scans.example.us/manga/Grand-Blue/0112.5-001.png"\n\t\tclass="mx-auto"\n\t\talt="Page 1" />\n<img src="/static/images/broken_image.jpg" alt="" /><img src="https://scans.example.us/a?b=1&amp;c=2" alt="Page 2">'),
  ['https://scans.example.us/manga/Grand-Blue/0112.5-001.png', 'https://scans.example.us/a?b=1&c=2'],
  'only the pages, in order',
);

/* -------------------------------------------------------------- manga18fx */

const fxResult = (slug: string, title: string) => `<div class="bigor-manga"> <h3 class="tt"> <a href="/manga/${slug}" title="${title}">${title}</a> </h3> </div>`;
const fxFound = manga18fx.readSearch([fxResult('circles', 'Circles'), fxResult('circles-raw-01', 'Circles Raw'), fxResult('hero-s-return', 'The Hero&#039;s Return'), fxResult('../admin', 'Odd')].join('\n'));
assert.deepEqual(fxFound, [{ slug: 'circles', names: ['Circles'] }, { slug: 'hero-s-return', names: ['The Hero s Return'] }], 'translated series with a plain page name only');
assert.equal(manga18fx.matchSeries(["The Hero's Return"], fxFound), 'hero-s-return', 'punctuation does not matter');
assert.equal(manga18fx.matchSeries(['Drama Queens', '동아리'], fxFound), null, 'a series filed under another name is not matched by its title');

const fxRow = (place: string, text: string, day: string) => `<li class="a-h"> <a class="chapter-name text-nowrap mycover" href="/manga/circles/chapter-${place}" title="Circles ${text}">${text}</a> <span class="chapter-time text-nowrap" title="">${day}</span> </li>`;
const fxSeries = manga18fx.readSeries(`<div class="post-content_item"><div class="summary-heading"><h5> Alternative: </h5></div><div class="summary-content"> 동아리 / Drama Queens /Theater Society </div></div>
<ul class="row-content-chapter">${fxRow('215-5', 'Chapter 215.5', '15 Sep 25')}${fxRow('2', 'Chapter 2', 'some day')}${fxRow('2-1', 'Chapter 2', '10 May 21')}${fxRow('1', 'Chapter 1 - Start', '09 May 21')}${fxRow('notice', 'Notice', '01 May 21')}</ul>`);
assert.deepEqual(fxSeries.otherNames, ['동아리', 'Drama Queens', 'Theater Society']);
assert.equal(manga18fx.matchSeries(['Drama Queens', 'Dongari', '동아리'], [{ slug: 'circles', names: fxSeries.otherNames }]), 'circles', 'but by the names its page lists');
assert.equal(manga18fx.matchSeries(['Drama Queens'], [{ slug: 'a', names: ['Drama Queens'] }, { slug: 'b', names: ['Drama Queens'] }]), null, 'two series with the name are no match');
const copies = [{ slug: 'uncensored', names: ['담배피지 마세요!'], chapterCount: 88 }, { slug: 'whole', names: ['담배피지 마세요!', 'Someone Stop Her!'], chapterCount: 127 }];
assert.equal(manga18fx.matchSeries(['Someone Stop Her!', '담배피지 마세요!'], copies), 'whole', 'unless both carry its own Korean name: of two copies the longer is taken');
assert.equal(manga18fx.matchSeries(['Secret', '비밀'], [{ slug: 'a', names: ['비밀'], chapterCount: 9 }, { slug: 'b', names: ['비밀'], chapterCount: 5 }]), null, 'a name as short as that is shared, and settles nothing');
assert.deepEqual(
  fxSeries.chapters.map((chapter) => [chapter.number, chapter.id, chapter.publishedAt]),
  [[1, 'manga18fx:circles:1', '2021-05-09T12:00:00.000Z'], [2, 'manga18fx:circles:2', null], [215.5, 'manga18fx:circles:215-5', '2025-09-15T12:00:00.000Z']],
  'numbered chapters only, one per number, ascending',
);
assert.ok(fxSeries.chapters.every((chapter) => isSourceChapterId(chapter.id)));
assert.deepEqual(manga18fx.readSeries('<p>Gone</p>'), { otherNames: [], chapters: [] });
assert.deepEqual(
  manga18fx.readPages('<img class="loading p1" data-src="https://img02.manga18fx.com/chapters/2101/1/1.jpg" alt=""/><img class="loading p2" data-src="https://img02.manga18fx.com/chapters/2101/1/2.jpg"/><img class="lazy" data-src="https://img02.manga18fx.com/covers/x.jpg"/>'),
  ['https://img02.manga18fx.com/chapters/2101/1/1.jpg', 'https://img02.manga18fx.com/chapters/2101/1/2.jpg'],
  'only the pages, in order',
);

/* ---------------------------------------------------------- mature titles */

assert.deepEqual([{ isAdult: true, genres: [] }, { isAdult: false, genres: ['Hentai'] }, { isAdult: false, genres: ['Ecchi'] }, { isAdult: null, genres: null }].map(maturityOf), ['explicit', 'explicit', 'suggestive', 'general']);
const shownAt = [undefined, 'suggestive', 'explicit'] as const;
assert.deepEqual(shownAt.map((level) => (['general', 'suggestive', 'explicit'] as const).filter((maturity) => shows(level, maturity))), [['general'], ['general', 'suggestive'], ['general', 'suggestive', 'explicit']], 'nothing mature unless it was asked for, and explicit titles only when those were');
assert.deepEqual([['Romance'], ['Romance', 'Suggestive'], ['Romance', '18+']].map(maturityIn), ['general', 'suggestive', 'explicit'], 'a library title keeps its mark');

/** A mature title as AniList describes it: its tags with their votes, and whatever else is said of it. */
const mature = (tags: Record<string, number>, rest: Partial<AgeSigns> = {}): AgeSigns => ({
  isAdult: true,
  genres: ['Romance'],
  title: { english: 'Drama Queens', romaji: 'Dongari', native: '동아리' },
  description: 'A graduate returns to the theatre.',
  tags: Object.entries(tags).map(([name, rank]) => ({ name, rank })),
  ...rest,
});
const grown = { 'Primarily Adult Cast': 80 };
assert.ok(castIsAdult(mature(grown)));
assert.ok(castIsAdult(mature({ College: 96, 'School Club': 80 })), "a college's club is not a school's");
assert.ok(!castIsAdult(mature({})), 'a mature title that does not say how old its cast is stays out');
assert.ok(!castIsAdult(mature({ 'Primarily Adult Cast': 40 })), 'and so does one whose readers do not agree');
assert.ok(!castIsAdult(mature({ 'Office Lady': 95, MILF: 95 })), 'one grown-up character says nothing about the others');
for (const tag of ['Primarily Teen Cast', 'Primarily Child Cast', 'School', 'School Club', 'Boarding School', 'Kids', 'Age Regression']) assert.ok(!castIsAdult(mature({ ...grown, [tag]: 1 })), tag);
for (const description of ['A high school teacher.', 'Two schoolgirls.', 'He is 17 years old.', 'An 11th grader.', 'The student council.', 'A teenager.', 'A young boy.', 'Her child.', 'An underage idol.']) assert.ok(!castIsAdult(mature(grown, { description })), description);
for (const description of ['Childhood friends meet again.', 'She is 27 years old.', 'A college freshman.', 'An old school friend.']) assert.ok(castIsAdult(mature(grown, { description })), description);
assert.ok(!castIsAdult(mature(grown, { synonyms: ['여고생'] })), 'every name is read, in its own script too');
for (const tag of ['Loli', 'Legal Loli', 'Shotacon', 'High School', 'Student Council President', 'Student-Teacher Relationship', 'Pedophilia', 'Child Abuse', 'Teenagers', 'Age Regression', 'Old to Young', 'Adoptive Child Turned Lover', 'Grandfather-Granddaughter Incest', 'Stepfather-Stepdaughter Relationship', 'Statutory Rape', 'Student-Tutor Relationship', 'Age Transformation']) assert.ok(taggedYoung(['Romance', tag]), tag);
for (const tag of ['School Life', 'School Clubs', 'College', 'University/Post-Secondary Students', 'College Student Female Lead', 'Cooking School', 'Childhood Friends', 'Childbirth', 'Older Male Younger Female', 'Teachers']) assert.ok(!taggedYoung([tag]), tag);
assert.ok(setInSchool(['Romance', 'School Life']), 'a school that is not said to be a college leaves the ages open');
const cover = 'https://s4.anilist.co/file/x.jpg';
const found = (maturity: 'general' | 'suggestive' | 'explicit') => ({ name: 'A', maturity, coverUrl: cover, description: 'B' }) as Parameters<typeof heldBack>[0];
assert.deepEqual(heldBack(found('general'), undefined), found('general'), 'a search changes nothing about a general title');
assert.deepEqual(heldBack(found('suggestive'), undefined), { ...found('suggestive'), locked: true }, 'a suggestive one is found with its cover, and locked');
const hidden = heldBack(found('explicit'), 'suggestive');
assert.ok(hidden.locked && hidden.description === null && hidden.coverUrl?.startsWith('/api/catalog/art?') && hidden.coverUrl.includes('blur=1'), 'an explicit one is found locked, with its cover blurred and no summary');
assert.deepEqual(heldBack(found('explicit'), 'explicit'), found('explicit'), 'and as it is once the reader chose to see such titles');
for (const tags of [['School Clubs', 'University/Post-Secondary Students'], ['Cooking School', 'College Student Female Lead'], ['Office Workers', 'Teachers']]) assert.ok(!setInSchool(tags), tags.join(', '));

/* ------------------------------------------------------------ other names */

const known = (id: number | null, ...titles: [string, string][]): Series => ({ source: { anilist: { id } }, titles: titles.map(([language, title]) => ({ language, title })) });
const resign = known(188781, ['ko', '이직로그'], ['en', 'Ctrl+Alt+Resign'], ['ko-Latn', 'Ijik Log'], ['en', 'Job Change Log'], ['en', 'Job Log'], ['en', 'Job-Log'], ['vi', 'Nhật Kí Đổi Việc']);
assert.deepEqual(pickByName('job change log', [known(7, ['en', 'Another Job']), resign, known(null, ['en', 'Job Change Log 2']), resign]), [{ id: 188781, name: 'Job Change Log' }], 'only titles that carry the typed words, once each, and only those the catalogue can show');
assert.deepEqual(pickByName('JOB-CHANGE', [resign]), [{ id: 188781, name: 'Job Change Log' }], 'part of a name finds it, whatever its punctuation');
assert.deepEqual(pickByName('jo', [resign]), [], 'two letters are not a name');
assert.deepEqual(pickOtherNames(resign, ['Ctrl+Alt+Resign', 'Ijik Log', null]), ['Job Change Log', 'Job Log'], 'English names, without the ones already shown and without repeats');
assert.deepEqual(pickOtherNames(null, ['Anything']), []);

/* ------------------------------------------------------------ chapter ids */

for (const id of ['asura:solo-leveling:1', 'asura:solo-leveling:12.5', '0f3a2b1c-1111-2222-3333-444455556666', 'lagoon:ctrlaltresign-chapter-62', 'weebcentral:01M96J12SYNW4DKRN9EBMCHH6X', 'manga18fx:circles:215-5']) assert.ok(isSourceChapterId(id), id);
for (const id of ['', 'not-a-chapter', 'asura:solo-leveling', 'asura:Solo:1', 'asura:../x:1', 'asura:solo:1/../../2', 'comix:abc:1', 'asura:solo:1e3', 'lagoon:', 'lagoon:../x', 'lagoon:a/b', 'lagoon:Chapter-1', 'weebcentral:', 'weebcentral:01M96J12SYNW4DKRN9EBMCHH6', 'weebcentral:01m96j12synw4dkrn9ebmchh6x', 'weebcentral:../../../../../../etc/passwd', 'manga18fx:', 'manga18fx:circles', 'manga18fx:circles:215.5', 'manga18fx:Circles:1', 'manga18fx:../x:1', 'manga18fx:circles:1/../../2']) assert.ok(!isSourceChapterId(id), id);

/* ---------------------------------------------------------------- artwork */

for (const address of ['https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx1-a.jpg', 'https://anilist.co/img/x.png']) assert.ok(isArtAddress(address), address);
for (const address of ['http://s4.anilist.co/x.jpg', 'https://anilist.co.example.com/x.jpg', 'https://notanilist.co/x.jpg', 'https://127.0.0.1/x.jpg', 'file:///etc/passwd', 'x']) assert.ok(!isArtAddress(address), address);

const tall = await sharp({ create: { width: 1000, height: 1500, channels: 3, background: '#663399' } }).jpeg().toBuffer();
const small = await sharp(await shrink(tall, 360)).metadata();
assert.deepEqual([small.format, small.width, small.height], ['webp', 360, 540], 'a cover is made narrower, keeps its shape, and comes out as WebP');
assert.equal((await sharp(await shrink(tall, 1920)).metadata()).width, 1000, 'a picture is never made larger than it is');
const halves = await sharp({ create: { width: 320, height: 480, channels: 3, background: '#000' } }).composite([{ input: { create: { width: 8, height: 480, channels: 3, background: '#fff' } }, left: 156, top: 0 }]).png().toBuffer();
assert.ok((await sharp(await shrink(halves, 160)).stats()).channels[0]!.max > 200 && (await sharp(await shrink(halves, 160, true)).stats()).channels[0]!.max < 60, 'a blurred cover keeps none of its lines');

/* ------------------------------------------------ the catalogue's memory */

// AniList is stood in for here: every ask is counted, and it can be made to fail.
const realFetch = globalThis.fetch;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let asked = 0;
let down = false;
let answer: unknown = null;
globalThis.fetch = (async () => {
  asked += 1;
  if (down) throw new Error('down');
  return new Response(JSON.stringify({ data: answer ?? { answer: asked } }), { status: 200, headers: { 'Content-Type': 'application/json' } });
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

// A second copy of the module starts with an empty memory, as the server does after a restart.
const restarted = (await import(`../src/lib/kept.ts?${Date.now()}`)) as typeof import('../src/lib/kept.ts');
const never = () => Promise.reject(new Error('asked again'));
assert.deepEqual(await restarted.kept(JSON.stringify(['{q}', {}]), 300, never), { answer: 2 }, 'a restart forgets nothing');
assert.ok(restarted.isStale(JSON.stringify(['{q}', {}])), 'and says that it is an older answer');
assert.equal(await kept('short or long', (value) => (value === 'short' ? 0 : 60_000), async () => 'short'), 'short');
assert.ok(isStale('short or long'), 'how long an answer is good for can depend on it');
assert.equal(await kept('short or long', (value) => (value === 'short' ? 0 : 60_000), async () => 'long'), 'short');
await pause(30);
assert.ok((await kept('short or long', 0, never)) === 'long' && !isStale('short or long'));
await assert.rejects(kept('gone', 0, () => Promise.reject(new ApiError('NOT_FOUND', 'gone'))));

// A general title is known from the list it was in. A mature one is looked at first, every time.
down = false;
const listedAs = (id: number, genres: string[], tags: { name: string; rank: number }[] = []) => ({ id, type: 'MANGA', format: 'MANGA', countryOfOrigin: 'KR', isAdult: false, genres, tags, title: { romaji: null, english: `Title ${id}`, native: '제목' }, description: null });
answer = { Page: { media: [listedAs(1, ['Action']), listedAs(2, ['Ecchi'])] } };
await searchCatalog({ page: 1, mature: 'suggestive' });
const before = asked;
assert.deepEqual(await getCatalogNames(1, undefined), { format: 'MANHWA', names: ['Title 1', '제목'], explicit: false });
assert.equal(asked, before, 'the names of a listed title are not asked for again');
answer = { Media: listedAs(2, ['Ecchi']) };
await assert.rejects(getCatalogNames(2, 'suggestive'), { code: 'NOT_FOUND' }, 'and one whose cast is not known to be grown up is turned away');
assert.equal(asked, before + 1);

const turns = allAtOnce([1, 2, 3], async (n) => (n === 3 ? Promise.reject(new Error('nobody waits for this one')) : n));
assert.deepEqual([await turns[0], await turns[1]], [1, 2], 'asked at once, looked at in order, and one that fails after that breaks nothing');

// Which of AniList's two sizes a cover is made from.
const fetched: string[] = [];
globalThis.fetch = (async (address: string) => {
  fetched.push(address);
  return address.includes('/medium/bx2') ? new Response(null, { status: 404 }) : new Response(new Uint8Array(tall));
}) as typeof fetch;
const coverAt = 'https://s4.anilist.co/file/anilistcdn/media/manga/cover/large';
for (const width of [230, 460]) await art(`${coverAt}/bx1-a.jpg`, width);
await art(`${coverAt}/bx2-b.jpg`, 230);
assert.deepEqual(fetched.map((address) => address.split('/').at(-2)), ['medium', 'large', 'medium', 'large'], 'a small picture is made from the small cover, or from the full one where there is no small one');
globalThis.fetch = realFetch;

// The browser left while its page was being asked for. Left open, the page would bring the server down when its time limit passes.
const unread = Readable.from(['a page nobody waits for']);
await passOn(new PassThrough().destroy() as unknown as Response, unread);
assert.ok(unread.destroyed, 'a page whose reader is gone is closed');

// A reader that takes a page slowly does not hold the source up, whose time limit would cut the page short.
const PIECES = 40;
let sent = 0;
const slowReader = new Writable({ write() {} });
globalThis.fetch = (async (url: string) =>
  String(url).includes('/at-home/')
    ? Response.json({ baseUrl: 'https://pages.example', chapter: { hash: 'h', data: ['1.jpg'], dataSaver: ['1.jpg'] } })
    : new Response(
        new ReadableStream({
          pull(body) {
            if (sent === PIECES) return body.close();
            sent += 1;
            body.enqueue(new Uint8Array(64 * 1024));
          },
        }),
        { headers: { 'content-type': 'image/jpeg' } },
      )) as typeof fetch;
const slowly = passOn(slowReader as unknown as Response, (await pageImage('00000000-0000-4000-8000-000000000001', 0)).picture);
await wait(100);
assert.equal(sent, PIECES, 'the whole page is taken in while its reader is still at the first piece');
slowReader.destroy();
await slowly;
await fs.rm(process.env.DATA_DIR, { recursive: true });

/* -------------------------------------------------------------- database */

const here = 'postgresql://postgres:postgres@127.0.0.1:5433/panel';
assert.deepEqual(connectionTo(here), { connectionString: here }, 'the database on this computer is connected to as it always was');
const { ssl } = connectionTo('postgresql://postgres.ref:secret@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres');
assert.ok(typeof ssl === 'object' && ssl.rejectUnauthorized !== false && Array.isArray(ssl.ca), 'one elsewhere is only talked to encrypted, and only when its certificate is genuine');
assert.match(new X509Certificate(ssl.ca.at(-1)!).subject, /Supabase Root/, 'the certificate Supabase signs its own with is known');

console.log('source check passed');
