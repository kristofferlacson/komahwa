import type { SamplePalette } from './catalog.ts';
import { createRandom, type Random } from './random.ts';
import { figure, n, points, renderWebp, sampleMark, speechBalloon, speedLines, svgDocument } from './svg.ts';

const WIDTH = 800;
const MIN_HEIGHT = 2400;
/** Space under the last panel, where the SAMPLE mark sits. */
const BOTTOM_MARGIN = 170;
/** Background of a dark strip: a neutral black, so the title's own dark colour still reads against it. */
const DARK_GUTTER = '#0B0A0B';

interface Panel {
  x: number;
  y: number;
  width: number;
  height: number;
}

type Scene = (panel: Panel, palette: SamplePalette, rng: Random) => string;

const fillRect = (panel: Panel, fill: string) =>
  `<rect x="${n(panel.x)}" y="${n(panel.y)}" width="${n(panel.width)}" height="${n(panel.height)}" fill="${fill}"/>`;

/* ------------------------------------------------------------- the scenes */

/** Dusk over a skyline. */
const skyline: Scene = (panel, p, rng) => {
  const { x, y, width, height } = panel;
  const horizon = y + height * rng.between(0.62, 0.74);
  let art = fillRect(panel, p.soft);
  art += `<circle cx="${n(x + width * rng.between(0.25, 0.75))}" cy="${n(horizon - height * rng.between(0.08, 0.26))}" r="${n(height * rng.between(0.13, 0.2))}" fill="${p.accent}"/>`;
  for (let left = x - 20; left < x + width; ) {
    const blockWidth = rng.between(50, 120);
    const blockHeight = height * rng.between(0.12, 0.4);
    art += `<rect x="${n(left)}" y="${n(horizon - blockHeight)}" width="${n(blockWidth)}" height="${n(blockHeight + 2)}" fill="${rng.chance(0.5) ? p.field : p.deep}"/>`;
    left += blockWidth + rng.between(0, 14);
  }
  return art + `<rect x="${n(x)}" y="${n(horizon)}" width="${n(width)}" height="${n(y + height - horizon)}" fill="${p.ink}"/>`;
};

/** A character lit from behind, with a line of dialogue. */
const portrait: Scene = (panel, p, rng) => {
  const { x, y, width, height } = panel;
  const onLeft = rng.chance(0.5);
  const cx = x + width * (onLeft ? 0.36 : 0.64);
  const scale = (Math.min(width, height * 1.1) / 330) * rng.between(0.82, 1);
  return (
    fillRect(panel, p.field) +
    `<circle cx="${n(cx)}" cy="${n(y + height - 225 * scale)}" r="${n(150 * scale)}" fill="${p.accent}"/>` +
    figure(cx, y + height + 6, scale, p.ink) +
    speechBalloon(rng, x + width * (onLeft ? 0.76 : 0.24), y + height * 0.24, width * 0.17, Math.min(height * 0.13, 84), {
      fill: p.paper,
      stroke: p.ink,
      strokeWidth: 5,
    })
  );
};

/** Shafts of light cutting through the dark. */
const beams: Scene = (panel, p, rng) => {
  const { x, y, width, height } = panel;
  const colours = [p.field, p.accent, p.soft] as const;
  let art = fillRect(panel, p.deep);
  let left = x + width * rng.between(-0.1, 0.1);
  colours.forEach((colour) => {
    const beamWidth = width * rng.between(0.12, 0.26);
    const lean = width * 0.42;
    art += `<polygon points="${points([[left + lean, y], [left + lean + beamWidth, y], [left + beamWidth, y + height], [left, y + height]])}" fill="${colour}"/>`;
    left += beamWidth + width * rng.between(0.06, 0.16);
  });
  return art + figure(x + width * rng.between(0.3, 0.7), y + height + 4, (Math.min(width, height) / 330) * 0.5, p.ink);
};

/** A climb: steps rising across the panel, and someone on them. */
const stairs: Scene = (panel, p, rng) => {
  const { x, y, width, height } = panel;
  const count = rng.int(5, 7);
  const stepWidth = width / count;
  const stepHeight = (height * 0.7) / count;
  const rising = rng.chance(0.5);
  let art = fillRect(panel, p.soft);
  for (let i = 0; i < count; i += 1) {
    const level = rising ? i : count - 1 - i;
    const top = y + height - (level + 1) * stepHeight;
    art += `<rect x="${n(x + i * stepWidth)}" y="${n(top)}" width="${n(stepWidth + 1)}" height="${n(y + height - top)}" fill="${level % 2 ? p.field : p.deep}"/>`;
  }
  const standing = Math.floor(count / 2);
  const level = rising ? standing : count - 1 - standing;
  const footX = x + (standing + 0.5) * stepWidth;
  const footY = y + height - (level + 1) * stepHeight;
  const size = stepHeight * 1.5;
  return (
    art +
    `<rect x="${n(footX - size * 0.13)}" y="${n(footY - size * 0.72)}" width="${n(size * 0.26)}" height="${n(size * 0.72)}" fill="${p.ink}"/>` +
    `<circle cx="${n(footX)}" cy="${n(footY - size * 0.9)}" r="${n(size * 0.17)}" fill="${p.accent}"/>`
  );
};

/** Something huge, cropped by the frame. */
const giant: Scene = (panel, p, rng) => {
  const { x, y, width, height } = panel;
  const radius = Math.max(width, height) * rng.between(0.42, 0.56);
  const cx = x + width * (rng.chance(0.5) ? 0.2 : 0.8);
  const cy = y + height * rng.between(0.45, 0.75);
  return (
    fillRect(panel, p.accent) +
    `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(radius)}" fill="${p.field}"/>` +
    `<circle cx="${n(cx + radius * 0.12)}" cy="${n(cy - radius * 0.08)}" r="${n(radius * 0.52)}" fill="${p.deep}"/>` +
    `<circle cx="${n(cx - radius * 0.1)}" cy="${n(cy - radius * 0.28)}" r="${n(radius * 0.14)}" fill="${p.paper}"/>`
  );
};

/** Lit windows at night. */
const windows: Scene = (panel, p, rng) => {
  const { x, y, width, height } = panel;
  const columns = 6;
  const cell = width / columns;
  let art = fillRect(panel, p.ink);
  for (let row = 0; row * cell * 1.2 < height; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const lit = rng.next();
      const fill = lit < 0.16 ? p.accent : lit < 0.3 ? p.soft : p.deep;
      art += `<rect x="${n(x + column * cell + cell * 0.2)}" y="${n(y + row * cell * 1.2 + cell * 0.25)}" width="${n(cell * 0.6)}" height="${n(cell * 0.8)}" fill="${fill}"/>`;
    }
  }
  return art;
};

/** Open water under a low sun. */
const sea: Scene = (panel, p, rng) => {
  const { x, y, width, height } = panel;
  const bands = [p.soft, p.field, p.deep, p.ink] as const;
  let art = fillRect(panel, p.paper);
  art += `<circle cx="${n(x + width * rng.between(0.3, 0.7))}" cy="${n(y + height * 0.36)}" r="${n(height * 0.2)}" fill="${p.accent}"/>`;
  bands.forEach((colour, i) => {
    const top = y + height * (0.42 + i * 0.15);
    const swell = height * 0.045;
    let path = `M ${n(x)} ${n(top)}`;
    const waves = 4;
    for (let wave = 0; wave < waves; wave += 1) {
      const start = x + (width * wave) / waves;
      const span = width / waves;
      const direction = (wave + i) % 2 ? -1 : 1;
      path += ` Q ${n(start + span / 2)} ${n(top + direction * swell * 2)} ${n(start + span)} ${n(top)}`;
    }
    art += `<path d="${path} L ${n(x + width)} ${n(y + height)} L ${n(x)} ${n(y + height)} Z" fill="${colour}"/>`;
  });
  return art;
};

/** The moment something hits. */
const impact: Scene = (panel, p, rng) => {
  const { x, y, width, height } = panel;
  const cx = x + width * rng.between(0.4, 0.6);
  const cy = y + height * rng.between(0.42, 0.58);
  const reach = Math.min(width, height);
  const burst: [number, number][] = [];
  for (let i = 0; i < 22; i += 1) {
    const radius = reach * (i % 2 ? rng.between(0.12, 0.16) : rng.between(0.24, 0.32));
    const angle = (i / 22) * Math.PI * 2;
    burst.push([cx + Math.cos(angle) * radius * 1.2, cy + Math.sin(angle) * radius]);
  }
  return (
    fillRect(panel, p.field) +
    speedLines(rng, cx, cy, reach * 0.34, Math.hypot(width, height), 38, p.ink) +
    `<polygon points="${points(burst)}" fill="${p.accent}"/>`
  );
};

const SCENES: readonly [Scene, ...Scene[]] = [skyline, portrait, portrait, beams, stairs, giant, windows, sea, impact];

/** A caption box floating in the gap between two panels. */
function caption(rng: Random, y: number, p: SamplePalette, onDark: boolean): string {
  const width = rng.between(300, 420);
  const x = rng.chance(0.5) ? 70 : WIDTH - 70 - width;
  const rows = rng.int(2, 3);
  const height = 46 + rows * 26;
  let lines = '';
  for (let row = 0; row < rows; row += 1) {
    lines += `<line x1="${n(x + 34)}" y1="${n(y + 38 + row * 26)}" x2="${n(x + 34 + (width - 68) * rng.between(0.55, 1))}" y2="${n(y + 38 + row * 26)}"/>`;
  }
  return (
    `<rect x="${n(x)}" y="${n(y)}" width="${n(width)}" height="${height}" rx="26" fill="${onDark ? p.paper : '#FFFFFF'}" stroke="${p.ink}" stroke-width="${onDark ? 0 : 4}"/>` +
    `<g stroke="${p.ink}" stroke-width="6" stroke-linecap="round" opacity="0.85">${lines}</g>`
  );
}

/**
 * One full-colour manhwa strip: a tall image of stacked panels with generous gaps between them,
 * in the title's own palette. The same seed always draws the same strip. Returns an 800px-wide
 * WebP, 2400px tall or more.
 */
export function renderManhwaStrip(seed: string, palette: SamplePalette, darkGutters: boolean): Promise<Buffer> {
  const rng = createRandom(seed);
  const background = darkGutters ? DARK_GUTTER : palette.paper;

  let art = '';
  let clips = '';
  let y = rng.between(90, 200);
  let previous: Scene | null = null;
  // Panels are stacked until the strip is tall enough: usually three to five of them.
  for (let i = 0; y < MIN_HEIGHT - BOTTOM_MARGIN; i += 1) {
    if (i > 0) {
      const gap = rng.between(150, 330);
      if (gap > 210 && rng.chance(0.7)) art += caption(rng, y + (gap - 110) / 2, palette, darkGutters);
      y += gap;
    }
    // Most panels run edge to edge; some sit inset, like a held breath.
    const inset = rng.chance(0.35) ? 56 : 0;
    const panel: Panel = { x: inset, y, width: WIDTH - inset * 2, height: rng.between(430, 860) };
    let scene = rng.pick(SCENES);
    while (scene === previous) scene = rng.pick(SCENES);
    previous = scene;

    clips += `<clipPath id="panel${i}"><rect x="${n(panel.x)}" y="${n(panel.y)}" width="${n(panel.width)}" height="${n(panel.height)}"/></clipPath>`;
    art += `<g clip-path="url(#panel${i})">${scene(panel, palette, rng)}</g>`;
    y += panel.height;
  }

  const height = Math.round(y + BOTTOM_MARGIN);
  const mark = sampleMark(WIDTH / 2, height - 54, darkGutters ? palette.soft : '#8E8E8E', 'middle');
  return renderWebp(svgDocument(WIDTH, height, `<rect width="${WIDTH}" height="${height}" fill="${background}"/>${art}${mark}`, clips));
}
