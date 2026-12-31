import sharp from 'sharp';
import type { Random } from './random.ts';

/** Small label type. The art must not depend on one font being installed, so this is a broad stack. */
export const LABEL_FONT = "'Arial Black', 'Segoe UI Black', 'Helvetica Neue', Arial, sans-serif";

/** Rounds to one decimal so the SVG text stays short. */
export const n = (value: number) => String(Math.round(value * 10) / 10);

export const points = (pairs: [number, number][]) => pairs.map(([x, y]) => `${n(x)},${n(y)}`).join(' ');

export function svgDocument(width: number, height: number, body: string, defs = ''): Buffer {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
      (defs ? `<defs>${defs}</defs>` : '') +
      body +
      '</svg>',
  );
}

/** The small "SAMPLE" mark that every generated cover and page carries. */
export function sampleMark(x: number, y: number, fill: string, anchor: 'start' | 'middle' | 'end' = 'end', size = 17): string {
  return `<text x="${n(x)}" y="${n(y)}" text-anchor="${anchor}" font-family="${LABEL_FONT}" font-size="${size}" letter-spacing="${n(size * 0.28)}" fill="${fill}">SAMPLE</text>`;
}

/** Thin wedges radiating from a point: manga speed lines. */
export function speedLines(rng: Random, cx: number, cy: number, inner: number, outer: number, count: number, fill: string): string {
  let wedges = '';
  for (let i = 0; i < count; i += 1) {
    const angle = ((i + rng.between(-0.3, 0.3)) / count) * Math.PI * 2;
    const spread = rng.between(0.008, 0.034);
    const start = inner * rng.between(0.85, 1.6);
    wedges += `<polygon points="${points([
      [cx + Math.cos(angle) * start, cy + Math.sin(angle) * start],
      [cx + Math.cos(angle - spread) * outer, cy + Math.sin(angle - spread) * outer],
      [cx + Math.cos(angle + spread) * outer, cy + Math.sin(angle + spread) * outer],
    ])}"/>`;
  }
  return `<g fill="${fill}">${wedges}</g>`;
}

/** A speech balloon with a few strokes standing in for lettering. */
export function speechBalloon(
  rng: Random,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  colours: { fill: string; stroke: string; strokeWidth: number },
): string {
  const tailSide = rng.chance(0.5) ? -1 : 1;
  const tail = points([
    [cx + tailSide * rx * 0.25, cy + ry * 0.82],
    [cx + tailSide * rx * 0.62, cy + ry * 1.42],
    [cx + tailSide * rx * 0.6, cy + ry * 0.62],
  ]);
  let lines = '';
  const rows = ry > 70 ? 3 : 2;
  for (let row = 0; row < rows; row += 1) {
    const y = cy + (row - (rows - 1) / 2) * Math.min(30, ry * 0.42);
    const half = rx * rng.between(0.3, 0.58);
    lines += `<line x1="${n(cx - half)}" y1="${n(y)}" x2="${n(cx + half)}" y2="${n(y)}"/>`;
  }
  return (
    `<g fill="${colours.fill}" stroke="${colours.stroke}" stroke-width="${colours.strokeWidth}" stroke-linejoin="round">` +
    `<polygon points="${tail}"/><ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}"/>` +
    `<polygon points="${tail}" stroke="none"/></g>` +
    `<g stroke="${colours.stroke}" stroke-width="${n(Math.max(4, colours.strokeWidth))}" stroke-linecap="round">${lines}</g>`
  );
}

/** Head and shoulders, the simplest readable figure. `x`/`baseline` mark the bottom centre; `scale` 1 is about 300px tall. */
export function figure(x: number, baseline: number, scale: number, fill: string, stroke?: { colour: string; width: number }): string {
  const s = (value: number) => n(value * scale);
  const outline = stroke ? ` stroke="${stroke.colour}" stroke-width="${stroke.width}" stroke-linejoin="round"` : '';
  return (
    `<g transform="translate(${n(x)} ${n(baseline)})" fill="${fill}"${outline}>` +
    `<path d="M ${s(-150)} 0 C ${s(-150)} ${s(-110)} ${s(-95)} ${s(-150)} ${s(-40)} ${s(-160)} L ${s(40)} ${s(-160)} C ${s(95)} ${s(-150)} ${s(150)} ${s(-110)} ${s(150)} 0 Z"/>` +
    `<circle cx="0" cy="${s(-225)}" r="${s(72)}"/>` +
    '</g>'
  );
}

/** Renders an SVG to WebP. Flat art compresses well, so quality stays high and the encoder effort low, which keeps generation quick. */
export function renderWebp(svg: Buffer): Promise<Buffer> {
  return sharp(svg).webp({ quality: 88, effort: 1 }).toBuffer();
}
