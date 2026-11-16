/**
 * themeColors.ts — the theme's colours as numbers, read from the page.
 *
 * The host lands its computed variables on <html> (onHostConfig in main.tsx).
 * A canvas needs them as RGB, and a variable can hold anything CSS accepts
 * (`#141416`, `rgba(…)`, `color-mix(…)`, `oklab(…)`). So each colour is read
 * the way the page itself would paint it: a hidden probe element styled in
 * theme.css (`.pfx-probes`, where the probes' own fallbacks are written, so
 * this file names no colour), its computed `color`, and, when that is not
 * plain rgb(), a 1×1 canvas that paints it and reads the pixel back.
 */
import { over, parseCssColor, type Rgb } from './color';
import { THEME_ROLES, type ThemeColors, type ThemeRole } from './themeRamp';

type Probe = 'ground' | 'ink' | ThemeRole;
const PROBES: readonly Probe[] = ['ground', 'ink', ...THEME_ROLES];
const BLACK: Rgb = [0, 0, 0];

let probeRoot: HTMLElement | null = null;
let ctx: CanvasRenderingContext2D | null | undefined;

function probes(doc: Document): HTMLElement {
  if (probeRoot && probeRoot.isConnected) return probeRoot;
  const root = doc.createElement('div');
  root.className = 'pfx-probes';
  root.setAttribute('aria-hidden', 'true');
  for (const p of PROBES) {
    const span = doc.createElement('span');
    span.dataset.v = p;
    root.appendChild(span);
  }
  doc.body.appendChild(root);
  probeRoot = root;
  return root;
}

/** A computed colour string as [r, g, b, a]; canvas fallback for the non-rgb forms. */
function rgba(text: string, doc: Document): [number, number, number, number] {
  const direct = parseCssColor(text);
  if (direct) return direct;
  if (ctx === undefined) {
    const canvas = doc.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    ctx = canvas.getContext('2d', { willReadFrequently: true });
  }
  if (!ctx) {
    console.warn('[pixel-fx] no 2D canvas to read the colour', text);
    return [0, 0, 0, 1];
  }
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = '#000';
  ctx.fillStyle = text;
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0]!, d[1]!, d[2]!, d[3]! / 255];
}

/** The theme's colours right now, each laid over the ground when translucent. */
export function readThemeColors(doc: Document = document): ThemeColors {
  const root = probes(doc);
  const read = (p: Probe) => {
    const el = root.querySelector<HTMLElement>(`[data-v="${p}"]`);
    return rgba(el ? getComputedStyle(el).color : '', doc);
  };
  const ground = over(read('ground'), BLACK);
  const roles = {} as Record<ThemeRole, Rgb>;
  for (const r of THEME_ROLES) roles[r] = over(read(r), ground);
  return { ground, ink: over(read('ink'), ground), roles };
}

/**
 * Calls `cb` after the theme changed: the host rewrites <html>'s inline
 * variables and its `data-theme` on every config update. The observer hands
 * over all the writes of one update in one batch, so `cb` runs once per
 * update. No animation frame in between: a hidden window gets none, and its
 * colours would wait until it shows (measured in a hidden pane, 2026-11-14).
 * Returns the unsubscribe.
 */
export function watchTheme(cb: () => void, doc: Document = document): () => void {
  const observer = new MutationObserver(() => cb());
  observer.observe(doc.documentElement, { attributes: true, attributeFilter: ['style', 'data-theme', 'class'] });
  return () => observer.disconnect();
}
