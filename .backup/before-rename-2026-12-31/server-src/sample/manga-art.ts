import { createRandom, type Random } from './random.ts';
import { figure, LABEL_FONT, n, points, renderWebp, sampleMark, speechBalloon, speedLines, svgDocument } from './svg.ts';

const WIDTH = 1000;
const HEIGHT = 1500;
const INK = '#141414';
const PAPER = '#FFFFFF';
/** The live area the panels share, inside the page margins. */
const AREA = { x: 62, y: 70, width: 876, height: 1300 };
const GUTTER = 20;
const BORDER = 7;

interface Panel {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Page layouts: each row lists the relative widths of its panels. */
const LAYOUTS: readonly [number[][], ...number[][][]] = [
  [[1], [1, 1], [2, 1]],
  [[1, 1], [1], [1, 2]],
  [[3, 2], [1, 1, 1], [1]],
  [[2, 3], [1], [1, 1]],
  [[1], [1, 2], [2, 1], [1]],
  [[1, 1], [2, 3], [3, 2]],
  [[1], [1]],
  [[1, 2], [1], [1, 1, 1]],
  [[1], [1, 1, 1], [1, 1]],
];

function layOut(rng: Random): Panel[] {
  const rows = rng.pick(LAYOUTS);
  // A full-width panel earns a little more height than a row of small ones.
  const weights = rows.map((columns) => rng.between(0.8, 1.3) * (columns.length === 1 ? 1.2 : 1));
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  const usableHeight = AREA.height - GUTTER * (rows.length - 1);

  const panels: Panel[] = [];
  let y = AREA.y;
  rows.forEach((columns, rowIndex) => {
    const height = (usableHeight * (weights[rowIndex] ?? 1)) / totalWeight;
    const totalColumns = columns.reduce((sum, column) => sum + column, 0);
    const usableWidth = AREA.width - GUTTER * (columns.length - 1);
    let x = AREA.x;
    for (const column of columns) {
      const width = (usableWidth * column) / totalColumns;
      panels.push({ x, y, width, height });
      x += width + GUTTER;
    }
    y += height + GUTTER;
  });
  return panels;
}

const fillRect = (panel: Panel, fill: string) =>
  `<rect x="${n(panel.x)}" y="${n(panel.y)}" width="${n(panel.width)}" height="${n(panel.height)}" fill="${fill}"/>`;

const balloonInk = { fill: PAPER, stroke: INK, strokeWidth: 5 };

/* ------------------------------------------------------------- the scenes */

type Scene = (panel: Panel, rng: Random) => string;

/** A character against tone, hatching, or bare paper, sometimes speaking. */
const character: Scene = (panel, rng) => {
  const { x, y, width, height } = panel;
  const backdrop = rng.pick(['none', 'url(#fine)', 'url(#hatch)', 'none'] as const);
  const onLeft = rng.chance(0.5);
  const scale = (Math.min(width, height * 1.15) / 330) * rng.between(0.78, 1.02);
  const outlined = backdrop !== 'none' && rng.chance(0.5);
  let art = backdrop === 'none' ? '' : fillRect(panel, backdrop);
  art += figure(x + width * (onLeft ? 0.34 : 0.66), y + height + 6, scale, outlined ? PAPER : INK, outlined ? { colour: INK, width: 6 } : undefined);
  if (width > 260 && height > 240 && rng.chance(0.7)) {
    art += speechBalloon(rng, x + width * (onLeft ? 0.72 : 0.28), y + height * 0.26, Math.min(width * 0.2, 120), Math.min(height * 0.15, 74), balloonInk);
  }
  return art;
};

/** A night sky over rooftops. */
const night: Scene = (panel, rng) => {
  const { x, y, width, height } = panel;
  const moon = Math.min(width, height) * rng.between(0.1, 0.17);
  const moonX = x + width * rng.between(0.2, 0.8);
  const moonY = y + height * rng.between(0.2, 0.36);
  let art = fillRect(panel, INK) + `<circle cx="${n(moonX)}" cy="${n(moonY)}" r="${n(moon)}" fill="${PAPER}"/>`;
  if (rng.chance(0.5)) art += `<circle cx="${n(moonX + moon * 0.45)}" cy="${n(moonY - moon * 0.2)}" r="${n(moon * 0.9)}" fill="${INK}"/>`;
  for (let i = rng.int(8, 16); i > 0; i -= 1) {
    art += `<circle cx="${n(x + width * rng.next())}" cy="${n(y + height * rng.between(0.04, 0.6))}" r="${n(rng.between(1.6, 4))}" fill="${PAPER}"/>`;
  }
  for (let left = x - 10; left < x + width; ) {
    const blockWidth = rng.between(46, 110);
    const blockHeight = height * rng.between(0.1, 0.34);
    art += `<rect x="${n(left)}" y="${n(y + height - blockHeight)}" width="${n(blockWidth)}" height="${n(blockHeight + 4)}" fill="${PAPER}"/>`;
    left += blockWidth + rng.between(4, 18);
  }
  return art;
};

/** Speed lines closing in on an impact. */
const impact: Scene = (panel, rng) => {
  const { x, y, width, height } = panel;
  const cx = x + width * rng.between(0.38, 0.62);
  const cy = y + height * rng.between(0.4, 0.6);
  const reach = Math.min(width, height);
  const burst: [number, number][] = [];
  for (let i = 0; i < 20; i += 1) {
    const radius = reach * (i % 2 ? rng.between(0.1, 0.14) : rng.between(0.2, 0.28));
    const angle = (i / 20) * Math.PI * 2;
    burst.push([cx + Math.cos(angle) * radius * 1.25, cy + Math.sin(angle) * radius]);
  }
  return (
    speedLines(rng, cx, cy, reach * 0.3, Math.hypot(width, height), rng.int(30, 42), INK) +
    `<polygon points="${points(burst)}" fill="${PAPER}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`
  );
};

/** Mountains, a horizon, and a sun. */
const landscape: Scene = (panel, rng) => {
  const { x, y, width, height } = panel;
  const horizon = y + height * rng.between(0.58, 0.72);
  const sun = Math.min(width, height) * rng.between(0.08, 0.14);
  let art = `<circle cx="${n(x + width * rng.between(0.2, 0.8))}" cy="${n(y + height * rng.between(0.18, 0.34))}" r="${n(sun)}" fill="${PAPER}" stroke="${INK}" stroke-width="5"/>`;
  const fills = ['url(#dots)', INK, 'url(#hatch)'] as const;
  const peaks = rng.int(2, 3);
  for (let i = 0; i < peaks; i += 1) {
    const centre = x + (width * (i + rng.between(0.3, 0.7))) / peaks;
    const half = width * rng.between(0.22, 0.4);
    const top = horizon - height * rng.between(0.2, 0.42);
    art += `<polygon points="${points([[centre - half, horizon], [centre, top], [centre + half, horizon]])}" fill="${PAPER}"/>`;
    art += `<polygon points="${points([[centre - half, horizon], [centre, top], [centre + half, horizon]])}" fill="${fills[i % fills.length]}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
  }
  art += `<rect x="${n(x)}" y="${n(horizon)}" width="${n(width)}" height="${n(y + height - horizon)}" fill="${PAPER}"/>`;
  art += `<line x1="${n(x)}" y1="${n(horizon)}" x2="${n(x + width)}" y2="${n(horizon)}" stroke="${INK}" stroke-width="5"/>`;
  for (let i = 1; i <= 4; i += 1) {
    const lineY = horizon + ((y + height - horizon) * i) / 5;
    const start = x + width * rng.between(0, 0.5);
    art += `<line x1="${n(start)}" y1="${n(lineY)}" x2="${n(start + width * rng.between(0.15, 0.45))}" y2="${n(lineY)}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  }
  return art;
};

/** A panel of pure screentone with one graphic shape: a beat, a mood. */
const tone: Scene = (panel, rng) => {
  const { x, y, width, height } = panel;
  const radius = Math.min(width, height) * rng.between(0.24, 0.36);
  const cx = x + width * rng.between(0.35, 0.65);
  const cy = y + height * rng.between(0.4, 0.6);
  if (rng.chance(0.4)) {
    return (
      fillRect(panel, 'url(#dots)') +
      `<polygon points="${points([[x, y + height], [x + width, y + height * rng.between(0.1, 0.5)], [x + width, y + height]])}" fill="${INK}"/>` +
      `<circle cx="${n(cx)}" cy="${n(cy - radius * 0.4)}" r="${n(radius * 0.6)}" fill="${PAPER}" stroke="${INK}" stroke-width="5"/>`
    );
  }
  return (
    fillRect(panel, 'url(#dots)') +
    `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(radius)}" fill="${PAPER}" stroke="${INK}" stroke-width="6"/>` +
    `<circle cx="${n(cx + radius * 0.22)}" cy="${n(cy + radius * 0.18)}" r="${n(radius * 0.42)}" fill="${INK}"/>`
  );
};

/** Two speakers trading lines. */
const conversation: Scene = (panel, rng) => {
  const { x, y, width, height } = panel;
  const scale = (Math.min(width, height) / 330) * 0.62;
  const rx = Math.min(width * 0.23, 130);
  const ry = Math.min(height * 0.16, 76);
  return (
    figure(x + width * 0.16, y + height + 6, scale, INK) +
    figure(x + width * 0.86, y + height + 6, scale * 0.9, PAPER, { colour: INK, width: 6 }) +
    speechBalloon(rng, x + width * 0.36, y + height * 0.25, rx, ry, balloonInk) +
    speechBalloon(rng, x + width * 0.64, y + height * 0.56, rx * 0.9, ry * 0.9, balloonInk)
  );
};

/** An extreme close-up on one eye. */
const closeUp: Scene = (panel, rng) => {
  const { x, y, width, height } = panel;
  const cx = x + width / 2;
  const cy = y + height * 0.54;
  const half = Math.min(width * 0.36, height * 0.9);
  const lift = half * 0.52;
  const iris = lift * 0.7;
  let lashes = '';
  for (let i = 0; i < 5; i += 1) {
    const lashY = cy + lift * 0.62 + i * 9;
    lashes += `<line x1="${n(cx - half * (0.5 - i * 0.06))}" y1="${n(lashY)}" x2="${n(cx + half * (0.5 - i * 0.06))}" y2="${n(lashY)}"/>`;
  }
  return (
    (rng.chance(0.5) ? `<rect x="${n(x)}" y="${n(y)}" width="${n(width)}" height="${n(height * 0.22)}" fill="url(#hatch)"/>` : '') +
    `<path d="M ${n(cx - half)} ${n(cy)} Q ${n(cx)} ${n(cy - lift * 1.5)} ${n(cx + half)} ${n(cy)} Q ${n(cx)} ${n(cy + lift)} ${n(cx - half)} ${n(cy)} Z" fill="${PAPER}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>` +
    `<circle cx="${n(cx)}" cy="${n(cy - lift * 0.12)}" r="${n(iris)}" fill="${INK}"/>` +
    `<circle cx="${n(cx - iris * 0.34)}" cy="${n(cy - lift * 0.12 - iris * 0.36)}" r="${n(iris * 0.26)}" fill="${PAPER}"/>` +
    `<path d="M ${n(cx - half * 1.05)} ${n(cy - lift * 1.25)} Q ${n(cx)} ${n(cy - lift * 2.15)} ${n(cx + half * 1.05)} ${n(cy - lift * 1.45)}" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round"/>` +
    `<g stroke="${INK}" stroke-width="3" stroke-linecap="round">${lashes}</g>`
  );
};

/** A street of buildings under a toned sky. */
const city: Scene = (panel, rng) => {
  const { x, y, width, height } = panel;
  let art = `<rect x="${n(x)}" y="${n(y)}" width="${n(width)}" height="${n(height * 0.62)}" fill="url(#fine)"/>`;
  for (let left = x - 12; left < x + width; ) {
    const blockWidth = rng.between(70, 150);
    const blockHeight = height * rng.between(0.3, 0.82);
    const top = y + height - blockHeight;
    const dark = rng.chance(0.5);
    art += `<rect x="${n(left)}" y="${n(top)}" width="${n(blockWidth)}" height="${n(blockHeight + 10)}" fill="${dark ? INK : PAPER}" stroke="${INK}" stroke-width="5"/>`;
    for (let windowY = top + 22; windowY < y + height - 30; windowY += 40) {
      for (let windowX = left + 16; windowX < left + blockWidth - 24; windowX += 32) {
        if (rng.chance(0.62)) art += `<rect x="${n(windowX)}" y="${n(windowY)}" width="14" height="20" fill="${dark ? PAPER : INK}"/>`;
      }
    }
    left += blockWidth;
  }
  return art;
};

/** Listed more than once to appear more often. Scenes that need a wide panel fall back to a character in a narrow one. */
const SCENES: readonly [Scene, ...Scene[]] = [character, character, conversation, night, impact, landscape, tone, closeUp, city];
const NEEDS_WIDTH = new Set<Scene>([conversation, closeUp, city, landscape]);

/**
 * Screentone and hatching as repeating tiles. The tiles are drawn already slanted (two staggered
 * dots, one diagonal stroke) instead of rotating the pattern, which the SVG renderer handles
 * about a hundred times more slowly.
 */
const DEFS =
  `<pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2.2" fill="${INK}"/><circle cx="12" cy="12" r="2.2" fill="${INK}"/></pattern>` +
  `<pattern id="fine" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.15" fill="${INK}"/><circle cx="9" cy="9" r="1.15" fill="${INK}"/></pattern>` +
  `<pattern id="hatch" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M -3.5 3.5 L 3.5 -3.5 M 0 14 L 14 0 M 10.5 17.5 L 17.5 10.5" stroke="${INK}" stroke-width="2.6"/></pattern>`;

/**
 * One black-and-white manga page: white paper, a panel grid in black ink with gutters, and a
 * simple scene in every panel. The same seed always draws the same page. Returns a 1000x1500 WebP.
 */
export function renderMangaPage(seed: string, pageNumber: number): Promise<Buffer> {
  const rng = createRandom(seed);
  const panels = layOut(rng);

  let clips = '';
  let art = '';
  let previous: Scene | null = null;
  panels.forEach((panel, i) => {
    let scene = rng.pick(SCENES);
    while (scene === previous) scene = rng.pick(SCENES);
    if (NEEDS_WIDTH.has(scene) && panel.width < panel.height * 0.9) scene = character;
    previous = scene;

    const frame = `x="${n(panel.x)}" y="${n(panel.y)}" width="${n(panel.width)}" height="${n(panel.height)}"`;
    clips += `<clipPath id="panel${i}"><rect ${frame}/></clipPath>`;
    art += `<g clip-path="url(#panel${i})">${scene(panel, rng)}</g><rect ${frame} fill="none" stroke="${INK}" stroke-width="${BORDER}"/>`;
  });

  const footer =
    `<text x="${WIDTH / 2}" y="${HEIGHT - 58}" text-anchor="middle" font-family="${LABEL_FONT}" font-size="22" fill="${INK}">${pageNumber}</text>` +
    sampleMark(AREA.x + AREA.width, HEIGHT - 60, '#8E8E8E');

  return renderWebp(svgDocument(WIDTH, HEIGHT, `<rect width="${WIDTH}" height="${HEIGHT}" fill="${PAPER}"/>${art}${footer}`, DEFS + clips));
}
