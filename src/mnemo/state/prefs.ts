/**
 * prefs.ts — how the gallery was left: tile size, colours, speed, mirror,
 * pause, category. Only a comfort (style-cartouche §4), so localStorage and
 * nothing else: losing it costs a click.
 */
import { isPaletteKey, type PaletteKey } from '../engine/themeRamp';

export type TileSize = 's' | 'm' | 'l';
export const TILE_SIZES: readonly TileSize[] = ['s', 'm', 'l'];
export const SPEEDS: readonly number[] = [0.25, 0.5, 1, 2];

export interface Prefs {
  size: TileSize;
  palette: PaletteKey;
  speed: number;
  flip: boolean;
  paused: boolean;
  /** 'all', 'favorites' or a category id. */
  filter: string;
}

export const DEFAULT_PREFS: Prefs = { size: 'm', palette: 'accent', speed: 1, flip: false, paused: false, filter: 'all' };
const KEY = 'mnemo-pixel-fx.prefs';

/** Whatever was stored, each field checked on its own: one bad field does not lose the others. */
export function parsePrefs(raw: string | null): Prefs {
  if (!raw) return { ...DEFAULT_PREFS };
  let v: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    v = parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch (err) {
    console.warn('[pixel-fx] stored preferences unreadable, defaults used', err);
    return { ...DEFAULT_PREFS };
  }
  return {
    size: TILE_SIZES.includes(v.size as TileSize) ? (v.size as TileSize) : DEFAULT_PREFS.size,
    palette: isPaletteKey(v.palette) ? v.palette : DEFAULT_PREFS.palette,
    speed: typeof v.speed === 'number' && SPEEDS.includes(v.speed) ? v.speed : DEFAULT_PREFS.speed,
    flip: typeof v.flip === 'boolean' ? v.flip : DEFAULT_PREFS.flip,
    paused: typeof v.paused === 'boolean' ? v.paused : DEFAULT_PREFS.paused,
    filter: typeof v.filter === 'string' && v.filter ? v.filter : DEFAULT_PREFS.filter,
  };
}

export function loadPrefs(storage: Pick<Storage, 'getItem'> | null): Prefs {
  try {
    return parsePrefs(storage?.getItem(KEY) ?? null);
  } catch (err) {
    console.warn('[pixel-fx] preferences not read', err);
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(storage: Pick<Storage, 'setItem'> | null, prefs: Prefs): void {
  try {
    storage?.setItem(KEY, JSON.stringify(prefs));
  } catch (err) {
    console.warn('[pixel-fx] preferences not saved', err);
  }
}

/** The frame's localStorage, or null when the browser refuses it. */
export function safeStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch (err) {
    console.warn('[pixel-fx] no localStorage in this frame', err);
    return null;
  }
}
