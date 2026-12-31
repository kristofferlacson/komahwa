import path from 'node:path';
import type { Format } from '../../../shared/contract.ts';

export interface NameSuggestion {
  name: string;
  chapterNumber: number | null;
}

/** "Chapter 12", "Ch.12", "ch3", "Episode 3", "Ep 3", "#12". */
const WORD_MARKER = /(?:\b(?:chapter|chap|ch|episode|ep)\s*[.#-]?\s*|#\s*)(\d{1,5}(?:\.\d{1,3})?)(?!\d)/i;
/** "c012", "e07": a single letter glued to the number. */
const LETTER_MARKER = /\b[ce](\d{1,5}(?:\.\d{1,3})?)(?!\d)/i;
/** "Vol. 3", "v02": dropped from the name, never read as the chapter. */
const VOLUME_MARKER = /\b(?:volume|vol|v)\s*\.?\s*\d{1,4}\b/gi;
/** A bare number at the end: "My Series 012". */
const TRAILING_NUMBER = /^(.*\D)\s+(\d{1,4}(?:\.\d{1,3})?)$/;
/** Names that describe a page, not a series. */
const GENERIC = new Set(['page', 'pages', 'p', 'img', 'image', 'images', 'scan', 'scans', 'pic', 'picture', 'photo', 'screenshot', 'cover', 'file', 'untitled', 'download']);

const tidy = (text: string) =>
  text
    .replace(/\s+/g, ' ')
    .replace(/^[\s\-–—_:,.#]+|[\s\-–—_:,.#]+$/g, '')
    .trim();

/** Reads a series name and chapter number out of one file name, without its extension. */
function parseBaseName(baseName: string): NameSuggestion {
  let text = baseName
    .replace(/[\[({][^\])}]*[\])}]/g, ' ') // "[Group]", "(2021)", "{Digital}"
    .replace(/_/g, ' ')
    .replace(/\.(?!\d)/g, ' '); // dots used as spaces, but not decimal points
  text = text.replace(VOLUME_MARKER, ' ');

  const marker = WORD_MARKER.exec(text) ?? LETTER_MARKER.exec(text);
  if (marker) {
    const before = tidy(text.slice(0, marker.index));
    // The series name normally comes first; if the marker leads, the name is what follows it.
    const name = before || tidy(text.slice(marker.index + marker[0].length));
    return { name, chapterNumber: Number(marker[1]) };
  }

  const trailing = TRAILING_NUMBER.exec(tidy(text));
  if (trailing?.[1] && trailing[2]) {
    const number = Number(trailing[2]);
    const looksLikeYear = /^\d{4}$/.test(trailing[2]) && number >= 1900 && number <= 2100;
    if (!looksLikeYear) return { name: tidy(trailing[1]), chapterNumber: number };
  }
  return { name: tidy(text), chapterNumber: null };
}

function sharedPrefix(values: string[]): string {
  let prefix = values[0] ?? '';
  for (const value of values) {
    let length = 0;
    while (length < prefix.length && length < value.length && prefix[length] === value[length]) length += 1;
    prefix = prefix.slice(0, length);
  }
  return prefix;
}

/**
 * Best guess at the series name and chapter number for the import form.
 * "My Series - Chapter 012.cbz" gives { name: "My Series", chapterNumber: 12 }.
 * For a set of images the guess comes from what their names share ("Tower Run ch3 - 01.jpg", "... - 02.jpg").
 */
export function suggestFromNames(fileNames: string[]): NameSuggestion {
  const baseNames = fileNames.map((fileName) => path.basename(fileName, path.extname(fileName)));
  // The part the names share ends mid-counter ("page0" of "page01", "page02"), so drop the trailing digits.
  const source = baseNames.length === 1 ? (baseNames[0] ?? '') : sharedPrefix(baseNames).replace(/\d+$/, '');
  const suggestion = parseBaseName(source);
  const name = GENERIC.has(suggestion.name.toLowerCase()) || /^\d*$/.test(suggestion.name) ? '' : suggestion.name;
  return { name: name.slice(0, 200), chapterNumber: suggestion.chapterNumber };
}

/** Manhwa pages are tall strips: a median page much taller than wide means vertical reading. */
export function suggestFormat(heightOverWidth: number[]): Format {
  if (heightOverWidth.length === 0) return 'MANGA';
  const sorted = [...heightOverWidth].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? (sorted[middle] ?? 0) : ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2;
  return median > 2.2 ? 'MANHWA' : 'MANGA';
}
