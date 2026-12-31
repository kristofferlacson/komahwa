/**
 * Draws Komahwa's icon into client/public. Run it after changing the mark:
 *   npx tsx scripts/make-icons.ts
 *
 * The mark is a K made of three panels: the tall amber one is a manhwa strip, the two slanted
 * ones are manga panels, and the gaps between them are the gutters.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const GROUND = '#0b0b0d';
const AMBER = '#ffb224';
const PAPER = '#f4f2ed';

// Drawn on a 512 square, where it takes up 112 to 400 across and 96 to 416 down.
const MARK = `<rect x="112" y="96" width="84" height="320" rx="14" fill="${AMBER}"/>
  <g fill="${PAPER}" stroke="${PAPER}" stroke-width="16" stroke-linejoin="round">
    <path d="M238.1 236 316.6 104H385.9L307.4 236Z"/>
    <path d="M238.1 276 316.6 408H385.9L307.4 276Z"/>
  </g>`;

const svg = (viewBox: string, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">\n  ${body}\n</svg>\n`;

/** The mark on the app's ground. `corner` rounds the tile; `scale` shrinks the mark where a phone crops the tile to its own shape. */
const tile = (corner: number, scale = 1) =>
  svg('0 0 512 512', `<rect width="512" height="512" rx="${corner}" fill="${GROUND}"/>\n  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">\n  ${MARK}\n  </g>`);

const out = (name: string) => path.resolve(import.meta.dirname, '../../client/public', name);
const png = async (name: string, source: string, size: number) => {
  await sharp(Buffer.from(source), { density: 300 }).resize(size, size).png().toFile(out(name));
  const made = await sharp(out(name)).metadata();
  assert.deepEqual([made.width, made.height, made.format], [size, size, 'png'], `${name} is ${size} pixels square`);
};

// The browser tab, and the name's mark in the app itself (no tile: it sits on the app's own dark bars).
await writeFile(out('favicon.svg'), tile(112));
await writeFile(out('mark.svg'), svg('112 96 288 320', MARK));
// A phone's home screen. iOS and Android cut the tile to their own shape, so these fill the square.
await png('apple-touch-icon.png', tile(0, 0.86), 180);
await png('icon-192.png', tile(112), 192);
await png('icon-512.png', tile(112), 512);
// shortcut: Android may crop to a circle 80% wide, so the mark is drawn inside that.
await png('icon-maskable-512.png', tile(0, 0.78), 512);
// The farthest corner of the mark must stay inside the circle Android keeps (radius 204.8 of 512).
assert.ok(Math.hypot(144, 160) * 0.78 < 204.8, 'the mark fits the maskable safe zone');

console.log('icons written to client/public');
