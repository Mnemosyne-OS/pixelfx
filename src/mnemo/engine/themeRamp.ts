/**
 * themeRamp.ts — an effect recoloured in the colours of the app's theme.
 *
 * Every pixelfx effect is drawn with dark-to-bright ramps (a fire runs from
 * smoulder to white-hot). The cartridge keeps that ladder and swaps its rungs:
 * each drawn pixel takes the colour of the theme ramp found at its own
 * brightness, a gradient map. It works on the composited picture, so it holds
 * for all 244 effects, the character and the smoke included, swaps live when
 * the person changes theme, and leaves the upstream code untouched.
 *
 * The ramp is built from what the host sends (doc: onHostConfig): the theme's
 * ground (--bg-void), its text (--text-primary) and one of its colours (the
 * accent, or the info / success / warning / danger text colours). It never
 * looks at the theme's name: a theme added later needs nothing here.
 */
import { contrast, luma8, mix, relLuminance, type Rgb } from './color';

export const THEME_ROLES = ['accent', 'info', 'success', 'warning', 'danger'] as const;
export type ThemeRole = (typeof THEME_ROLES)[number];
/** A theme colour, or the effect's own palette. */
export type PaletteKey = ThemeRole | 'original';
export const PALETTE_KEYS: readonly PaletteKey[] = [...THEME_ROLES, 'original'];

export function isPaletteKey(v: unknown): v is PaletteKey {
  return typeof v === 'string' && (PALETTE_KEYS as readonly string[]).includes(v);
}

/** The theme colours a ramp is made of, opaque (alpha already laid over the ground). */
export interface ThemeColors {
  /** What the effects are seen on: the theme's --bg-void. */
  ground: Rgb;
  /** The theme's --text-primary. */
  ink: Rgb;
  roles: Record<ThemeRole, Rgb>;
}

/** Where the theme colour sits along the ramp: the middle rungs, where an effect spends most of its pixels. */
export const ROLE_AT = 0.55;

/** The three anchors of a ramp, dark to bright. */
export interface RampAnchors {
  lo: Rgb;
  role: Rgb;
  hi: Rgb;
}

/** The middle of the ramp reads on the ground at least this well (WCAG ratio). */
export const MID_CONTRAST = 3;
/**
 * On a light ground the top goes this far from the middle toward the ground.
 * The middle reads at 3:1 or more, so the top still shows at about 1.7:1 at
 * worst: no bound is needed (a bound written here never fired on any colour
 * of themeRamp.test.ts, mutant M31 of the 2026-11-14 verification).
 */
const LIGHT_TOP = 0.45;
const WHITE: Rgb = [255, 255, 255];
/** How much brighter (relative luminance) the text must be to crown the ramp. */
const CLEARLY_BRIGHTER = 0.15;

/** The smallest step from `from` toward `to` (0..1) that passes `ok`; 1 when none does. */
function firstPassing(from: Rgb, to: Rgb, ok: (c: Rgb) => boolean): number {
  if (ok(from)) return 0;
  let lo = 0, hi = 1;
  for (let i = 0; i < 18; i++) {
    const m = (lo + hi) / 2;
    if (ok(mix(from, to, m))) hi = m;
    else lo = m;
  }
  return hi;
}

/**
 * The anchors of the ramp for one theme colour.
 *
 * - The middle is the theme colour. A colour that does not read on the
 *   ground (3:1) is moved toward the theme's text just enough: an amber
 *   accent on the light theme stood at 1.8:1 (verification of 2026-11-14).
 * - On a dark ground: from the ground tinted by the colour, up to nearly the
 *   brighter of the text and white (the white-hot core). Never toward a text
 *   darker than the colour: Tokyo Night's information colour stepped back.
 * - On a light ground: from the theme's text tinted by the colour, up to a
 *   pale tint 45 % of the way to the ground, which still shows on it.
 * - Never darker at the top than at the bottom.
 */
export function rampAnchors(role: Rgb, ink: Rgb, ground: Rgb): RampAnchors {
  const lightGround = relLuminance(ground) > relLuminance(ink);
  const darkest = lightGround ? ink : ground;
  const mid = mix(role, ink, firstPassing(role, ink, (c) => contrast(c, ground) >= MID_CONTRAST));
  let lo = mix(darkest, mid, lightGround ? 0.15 : 0.28);
  if (relLuminance(lo) > relLuminance(mid)) lo = mid;
  let hi: Rgb;
  if (lightGround) {
    hi = mix(mid, ground, LIGHT_TOP);
  } else {
    // A text barely brighter than the colour makes a ramp that sags on the way
    // up (Tokyo Night's #c0caf5 over its #7dcfff): white then.
    const top = relLuminance(ink) > relLuminance(mid) + CLEARLY_BRIGHTER ? ink : WHITE;
    hi = mix(mid, top, 0.85);
  }
  return { lo, role: mid, hi };
}

/** The ramp's colour at u (0 = darkest rung, 1 = brightest). */
export function rampAt({ lo, role, hi }: RampAnchors, u: number): Rgb {
  const x = Math.min(1, Math.max(0, u));
  return x <= ROLE_AT ? mix(lo, role, x / ROLE_AT) : mix(role, hi, (x - ROLE_AT) / (1 - ROLE_AT));
}

/** n evenly spaced rungs, dark to bright (the swatch a palette button shows). */
export function rampSteps(anchors: RampAnchors, n = 8): Rgb[] {
  return Array.from({ length: n }, (_, i) => rampAt(anchors, n === 1 ? 0.5 : i / (n - 1)));
}

/**
 * The lookup table of a ramp: 256 RGB triples, one per brightness 0..255.
 * Built once per theme change; remapping a frame is then one read per pixel.
 */
export function rampLut(anchors: RampAnchors): Uint8Array {
  const lut = new Uint8Array(256 * 3);
  for (let k = 0; k < 256; k++) {
    const [r, g, b] = rampAt(anchors, k / 255);
    lut[k * 3] = r;
    lut[k * 3 + 1] = g;
    lut[k * 3 + 2] = b;
  }
  return lut;
}

/**
 * Recolours RGBA bytes in place: every pixel that shows (alpha > 0) takes the
 * ramp colour at its own brightness; its alpha is kept, so glow stays glow and
 * transparency stays transparent.
 */
export function remapPixels(rgba: Uint8ClampedArray, lut: Uint8Array): void {
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] === 0) continue;
    const k = Math.round(luma8(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!)) * 3;
    rgba[i] = lut[k]!;
    rgba[i + 1] = lut[k + 1]!;
    rgba[i + 2] = lut[k + 2]!;
  }
}

/** The lookup tables of the five theme colours, or null for the effect's own palette. */
export function lutsFor(colors: ThemeColors): Record<ThemeRole, Uint8Array> {
  const out = {} as Record<ThemeRole, Uint8Array>;
  for (const role of THEME_ROLES) out[role] = rampLut(rampAnchors(colors.roles[role], colors.ink, colors.ground));
  return out;
}
