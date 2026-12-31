import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import type { CoverMotif, SamplePalette, SampleTitle } from './catalog.ts';
import { createRandom, type Random } from './random.ts';
import { LABEL_FONT, n, points, svgDocument } from './svg.ts';

const WIDTH = 600;
const HEIGHT = 900;
const MARGIN = 44;
/** The motif fills the top of the cover down to this line; the lettering sits on the flat field below. */
const ART_BOTTOM = 548;
/** A name set on three lines needs more room, so the motif gives some up. */
const ART_BOTTOM_LONG_NAME = 480;
const TITLE_BOTTOM = 806;
const TITLE_GAP = 30;
/**
 * Anton (SIL Open Font License, see assets/fonts/OFL.txt) ships with the server, so the covers
 * come out the same on every machine instead of depending on which fonts the system has.
 */
const TITLE_FONT = 'Anton';
const TITLE_FONT_FILE = fileURLToPath(new URL('../../assets/fonts/Anton-Regular.ttf', import.meta.url));
/** Anton's own line gap is loose for stacked capitals; this closes it up. */
const TITLE_LINE_SPACING = -34;

function isLight(hex: string): boolean {
  const value = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
}

type Motif = (palette: SamplePalette, rng: Random, artBottom: number) => string;

const motifs: Record<CoverMotif, Motif> = {
  // A parcel at speed: one slanted block, and the streaks it leaves behind it.
  speedlines: (p, rng, artBottom) => {
    const rows = 16;
    let streaks = '';
    for (let i = 0; i < rows; i += 1) {
      const y = 104 + (i * (artBottom - 170)) / rows + rng.between(-7, 7);
      streaks += `<rect x="-10" y="${n(y)}" width="${n(rng.between(130, 430))}" height="${n(rng.between(4, 19))}"/>`;
    }
    const block = points([
      [356, 188],
      [566, 188],
      [498, 402],
      [288, 402],
    ]);
    return `<g fill="${p.ink}">${streaks}</g><polygon points="${block}" fill="${p.accent}"/>`;
  },

  // A low sun, sliced by the field colour.
  disc: (p) => {
    let slices = '';
    for (let i = 0; i < 6; i += 1) {
      const thickness = 6 + i * 6;
      slices += `<rect x="60" y="${n(318 + i * 38)}" width="480" height="${thickness}" fill="${p.field}"/>`;
    }
    return `<circle cx="300" cy="304" r="212" fill="${p.accent}"/>${slices}<circle cx="300" cy="304" r="246" fill="none" stroke="${p.ink}" stroke-width="10"/>`;
  },

  // Tide marks: bars of uneven length stacked from the left edge.
  bars: (p) => {
    const lengths = [470, 330, 556, 250, 420, 180, 510, 300];
    return lengths
      .map((length, i) => `<rect x="0" y="${116 + i * 52}" width="${length}" height="30" fill="${i === 2 || i === 5 ? p.ink : p.accent}"/>`)
      .join('');
  },

  // Print dots swelling toward one corner.
  halftone: (p, _rng, artBottom) => {
    let dots = '';
    const step = 46;
    for (let row = 0; row * step < artBottom + step; row += 1) {
      for (let column = 0; column * step < WIDTH + step; column += 1) {
        const x = column * step + (row % 2 ? step / 2 : 0);
        const y = row * step;
        const distance = Math.hypot(WIDTH - x, y) / Math.hypot(WIDTH, artBottom);
        const radius = 27 * (1 - distance) ** 1.25;
        if (radius > 1.2) dots += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(radius)}"/>`;
      }
    }
    return `<g fill="${p.ink}">${dots}</g>`;
  },

  // Blades cut across the frame.
  slashes: (p, _rng, artBottom) => {
    const colours = [p.accent, p.ink, p.accent, p.paper, p.accent];
    const widths = [34, 70, 22, 48, 90];
    let x = 20;
    return widths
      .map((width, i) => {
        const left = x;
        x += width + 42;
        return `<polygon points="${points([
          [left + 250, -20],
          [left + 250 + width, -20],
          [left + width - 80, artBottom + 20],
          [left - 80, artBottom + 20],
        ])}" fill="${colours[i]}"/>`;
      })
      .join('');
  },

  // A staircase climbing out of the frame, with its own shadow.
  steps: (p, _rng, artBottom) => {
    const count = 8;
    const stepWidth = WIDTH / count;
    const stepHeight = 52;
    const outline = (offsetX: number, offsetY: number) => {
      const path: [number, number][] = [[offsetX, artBottom + 40]];
      for (let i = 0; i < count; i += 1) {
        const y = artBottom - 40 - i * stepHeight + offsetY;
        path.push([offsetX + i * stepWidth, y], [offsetX + (i + 1) * stepWidth, y]);
      }
      path.push([offsetX + WIDTH, artBottom + 40]);
      return points(path);
    };
    return `<polygon points="${outline(-26, -30)}" fill="${p.ink}"/><polygon points="${outline(0, 0)}" fill="${p.accent}"/>`;
  },

  // A lamp seen from above: rings thinning as they spread.
  rings: (p) => {
    let rings = '';
    for (let i = 0; i < 7; i += 1) {
      rings += `<circle cx="300" cy="296" r="${70 + i * 52}" fill="none" stroke="${i % 3 === 2 ? p.paper : p.accent}" stroke-width="${n(26 - i * 3.2)}"/>`;
    }
    return `${rings}<circle cx="300" cy="296" r="34" fill="${p.ink}"/>`;
  },

  // A crescent, and a few bars of static beside it.
  crescent: (p) => {
    const bars = [0, 1, 2, 3]
      .map((i) => `<rect x="${n(420 - i * 18)}" y="${n(402 + i * 30)}" width="${n(180 + i * 18)}" height="12" fill="${p.ink}"/>`)
      .join('');
    return `<circle cx="272" cy="286" r="206" fill="${p.accent}"/><circle cx="352" cy="236" r="186" fill="${p.field}"/>${bars}`;
  },
};

function tag(x: number, y: number, width: number, label: string, fill: string, text: string): string {
  return (
    `<rect x="${x}" y="${y}" width="${width}" height="26" fill="${fill}"/>` +
    `<text x="${n(x + width / 2)}" y="${y + 18}" text-anchor="middle" font-family="${LABEL_FONT}" font-size="12" letter-spacing="2.4" fill="${text}">${label}</text>`
  );
}

/** The title in heavy lettering, sized by the text engine to fill its box. */
async function lettering(lines: string[], colour: string, maxHeight: number): Promise<{ data: Buffer; width: number; height: number }> {
  const { data, info } = await sharp({
    text: {
      text: `<span foreground="${colour}">${lines.join('\n')}</span>`,
      font: TITLE_FONT,
      fontfile: TITLE_FONT_FILE,
      width: WIDTH - MARGIN * 2,
      height: maxHeight,
      spacing: TITLE_LINE_SPACING,
      rgba: true,
      wrap: 'none',
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/**
 * A 2:3 poster for a demo title: one flat colour field, one bold graphic motif, the name in
 * heavy lettering, and a small SAMPLE tag. Returns a 600x900 PNG, which the cover store turns into WebP.
 */
export async function renderSampleCover(title: SampleTitle): Promise<Buffer> {
  const p = title.palette;
  const letterColour = isLight(p.field) ? p.ink : p.paper;
  const rng = createRandom(`cover:${title.key}`);
  const artBottom = title.coverLines.length > 2 ? ART_BOTTOM_LONG_NAME : ART_BOTTOM;

  const body =
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="${p.field}"/>` +
    `<g clip-path="url(#art)">${motifs[title.motif](p, rng, artBottom)}</g>` +
    tag(MARGIN, MARGIN, 84, 'SAMPLE', p.paper, p.ink) +
    tag(WIDTH - MARGIN - 86, MARGIN, 86, title.format, p.ink, p.paper) +
    `<rect x="${MARGIN}" y="${HEIGHT - 70}" width="40" height="5" fill="${letterColour}"/>` +
    `<text x="${MARGIN + 54}" y="${HEIGHT - 61}" font-family="${LABEL_FONT}" font-size="15" letter-spacing="2.6" fill="${letterColour}">${title.author.toUpperCase()}</text>`;
  const defs = `<clipPath id="art"><rect width="${WIDTH}" height="${artBottom}"/></clipPath>`;

  const name = await lettering(title.coverLines, letterColour, TITLE_BOTTOM - artBottom - TITLE_GAP);
  return sharp(svgDocument(WIDTH, HEIGHT, body, defs))
    .composite([{ input: name.data, left: MARGIN, top: TITLE_BOTTOM - name.height }])
    .png()
    .toBuffer();
}
