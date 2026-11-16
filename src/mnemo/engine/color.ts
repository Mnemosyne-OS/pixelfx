/**
 * color.ts — the colour arithmetic the theme ramp needs, nothing more.
 *
 * Pure functions on 8-bit sRGB triples. Mixing goes through OKLab so a ramp
 * from a dark ground to a bright accent keeps its hue instead of greying in
 * the middle, which a plain sRGB mix does.
 */

export type Rgb = readonly [number, number, number];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const byte = (v: number) => Math.round(Math.min(255, Math.max(0, v)));

/** Perceived brightness 0..255, with pixelfx's own weights (core/color.js `luma`). */
export function luma8(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

const toLinear = (c: number) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const toSrgb = (l: number) => {
  const s = l <= 0.0031308 ? l * 12.92 : 1.055 * clamp01(l) ** (1 / 2.4) - 0.055;
  return byte(s * 255);
};

/** WCAG relative luminance, 0..1. */
export function relLuminance([r, g, b]: Rgb): number {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/** WCAG contrast ratio between two colours, 1..21. */
export function contrast(a: Rgb, b: Rgb): number {
  const la = relLuminance(a), lb = relLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

type Lab = [number, number, number];

function toOklab([r, g, b]: Rgb): Lab {
  const lr = toLinear(r), lg = toLinear(g), lb = toLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function fromOklab([L, A, B]: Lab): Rgb {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    toSrgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    toSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    toSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}

/** a → b by t (0..1), through OKLab. */
export function mix(a: Rgb, b: Rgb, t: number): Rgb {
  const u = clamp01(t);
  const la = toOklab(a), lb = toOklab(b);
  return fromOklab([la[0] + (lb[0] - la[0]) * u, la[1] + (lb[1] - la[1]) * u, la[2] + (lb[2] - la[2]) * u]);
}

/** "#rrggbb". */
export function toHex([r, g, b]: Rgb): string {
  return '#' + [r, g, b].map((v) => byte(v).toString(16).padStart(2, '0')).join('');
}

/**
 * An `rgb()`/`rgba()` or `#rgb`/`#rrggbb` string as [r, g, b, a] (a in 0..1),
 * or null. The computed `color` of an element is one of these for sRGB colours;
 * the canvas route in themeColors.ts covers the rest (oklab, color()).
 */
export function parseCssColor(text: string): [number, number, number, number] | null {
  const s = text.trim();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
  if (hex) {
    const h = hex[1]!.length === 3 ? hex[1]!.replace(/./g, (c) => c + c) : hex[1]!;
    const v = parseInt(h, 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255, 1];
  }
  const fn = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(s);
  if (!fn) return null;
  const alphaText = fn[4];
  const a = alphaText === undefined ? 1 : alphaText.endsWith('%') ? parseFloat(alphaText) / 100 : parseFloat(alphaText);
  return [byte(parseFloat(fn[1]!)), byte(parseFloat(fn[2]!)), byte(parseFloat(fn[3]!)), clamp01(a)];
}

/** A translucent colour laid over an opaque one. */
export function over([r, g, b, a]: readonly [number, number, number, number], base: Rgb): Rgb {
  return [byte(r * a + base[0] * (1 - a)), byte(g * a + base[1] * (1 - a)), byte(b * a + base[2] * (1 - a))];
}
