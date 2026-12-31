/**
 * Colour maths for title sheets. A cover's main colour goes in; the colour of the sheet its title
 * is printed on comes out.
 *
 * The work is done in OKLCH, where lightness means what the eye sees. A sheet is always light
 * stock, so black ink reads on it at one contrast whatever the cover: only the hue, and as much of
 * the strength as the screen can show, are the cover's own.
 */

interface Oklch {
  l: number;
  c: number;
  h: number;
}

const toLinear = (channel: number) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
const fromLinear = (channel: number) => (channel <= 0.0031308 ? channel * 12.92 : 1.055 * channel ** (1 / 2.4) - 0.055);

function hexToOklch(hex: string): Oklch | null {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return null;
  const value = parseInt(match[1]!, 16);
  const r = toLinear(((value >> 16) & 255) / 255);
  const g = toLinear(((value >> 8) & 255) / 255);
  const b = toLinear((value & 255) / 255);

  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  const lightness = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bAxis = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const hue = (Math.atan2(bAxis, a) * 180) / Math.PI;
  return { l: lightness, c: Math.hypot(a, bAxis), h: hue < 0 ? hue + 360 : hue };
}

/** Linear sRGB for an OKLCH colour. Channels outside 0..1 mean the screen cannot show it. */
function oklchToLinear({ l, c, h }: Oklch): [number, number, number] {
  const angle = (h * Math.PI) / 180;
  const a = c * Math.cos(angle);
  const b = c * Math.sin(angle);
  const lRoot = l + 0.3963377774 * a + 0.2158037573 * b;
  const mRoot = l - 0.1055613458 * a - 0.0638541728 * b;
  const sRoot = l - 0.0894841775 * a - 1.291485548 * b;
  const long = lRoot ** 3;
  const medium = mRoot ** 3;
  const short = sRoot ** 3;
  return [
    4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short,
    -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short,
    -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short,
  ];
}

const inGamut = (channels: number[]) => channels.every((channel) => channel >= -0.0005 && channel <= 1.0005);

function toHex(channels: number[]): string {
  return `#${channels
    .map((channel) =>
      Math.round(Math.min(1, Math.max(0, fromLinear(Math.min(1, Math.max(0, channel))))) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/** Below this strength a cover has no colour worth printing on; its sheet stays plain stock. */
const GREY = 0.035;
/** Light enough for black ink at small sizes, dark enough not to glare on a dark page. */
const LIGHTEST = 0.86;
const DARKEST = 0.76;
/** Pale covers are brought up to a tint that still reads as a colour; loud ones are held back. */
const WEAKEST = 0.075;
const STRONGEST = 0.165;

/**
 * The sheet colour for a cover colour, as #rrggbb. Null when the cover has no colour to give, so
 * the caller leaves the sheet on plain stock.
 */
export function sheetColor(cover: string | null | undefined): string | null {
  const source = cover ? hexToOklch(cover) : null;
  if (!source || source.c < GREY) return null;

  const sheet: Oklch = {
    l: Math.min(LIGHTEST, Math.max(DARKEST, source.l)),
    c: Math.min(STRONGEST, Math.max(WEAKEST, source.c)),
    h: source.h,
  };
  // Blues and violets cannot be both this light and this strong on a screen. They give up
  // strength, never lightness, so the ink keeps its contrast.
  let channels = oklchToLinear(sheet);
  while (!inGamut(channels) && sheet.c > 0.02) {
    sheet.c -= 0.004;
    channels = oklchToLinear(sheet);
  }
  return toHex(channels);
}
