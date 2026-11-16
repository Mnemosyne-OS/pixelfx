/**
 * catalogue.ts — the 244 effects as the cartridge lists them.
 *
 * Read once from the upstream registry (`pixelfx/fx`), in the upstream gallery
 * order. Each entry carries the effect's meta with the gallery's defaults
 * filled in, and the few facts the screen needs (acted, full screen, frames).
 */
import { effects, categories } from 'pixelfx/fx';
import { actBounds, type FxMeta, type FxModule } from 'pixelfx/core';

export interface FxEntry {
  /** "fire/torch": the upstream id, stable across versions. */
  id: string;
  /** The category id, the first half of the id ("fire"). */
  cat: string;
  /** The second half of the id ("torch"). */
  slug: string;
  meta: FxMeta;
  /** The module with its meta completed, what the engine is handed. */
  mod: FxModule & { meta: FxMeta };
  /** A character performs it (wind-up, hit, recovery). */
  acted: boolean;
  /** The stock character stands in (status effects, auras, acts). */
  hasActor: boolean;
  /** A full-screen effect (transitions, weather): a 16:9 canvas 320 px wide or more. */
  screen: boolean;
  /** Takes two tiles' width in the grid: full-screen effects, wide or tall ones, and acts with a target. */
  wide: boolean;
  /** Frames in one play: a one-shot's last frame counts, a loop's does not repeat. */
  frames: number;
}

export interface Category {
  id: string;
}

/** The gallery's defaults, under every effect's own meta (upstream gallery/app.js). */
const DEFAULT_META: Omit<FxMeta, 'name' | 'desc' | 'size' | 'origin'> = {
  fps: 30,
  bg: 'dark',
  loop: false,
  duration: 1,
  tags: [],
  options: {},
};

/** Frames in one play of an effect. */
export function frameCount(meta: Pick<FxMeta, 'duration' | 'fps' | 'loop'>): number {
  return Math.max(1, Math.round(meta.duration * meta.fps) + (meta.loop ? 0 : 1));
}

/** A full-screen effect fills a 16:9 stage edge to edge instead of floating in it. */
export function isScreen(size: [number, number]): boolean {
  return size[0] >= 320 && Math.abs(size[0] / size[1] - 16 / 9) < 0.05;
}

/**
 * The upstream gallery's "big" tile: a full-screen effect, a canvas wider than
 * 200 or taller than 170 px, or an act wider than 130 px or with a target
 * (gallery/app.js, MIT, Patch). In a one-wide tile those play tiny.
 */
export function isWide(mod: FxModule & { meta: FxMeta }): boolean {
  if (isScreen(mod.meta.size)) return true;
  const b = mod.act ? actBounds(mod) : null;
  const [w, h] = b ? [b.x1 - b.x0, b.y1 - b.y0] : mod.meta.size;
  return w > 200 || h > 170 || (!!b && (w > 130 || !!mod.act?.target || !!mod.act?.targets));
}

/** Builds the list from a registry (the upstream one by default). */
export function buildCatalogue(registry: Record<string, FxModule> = effects): FxEntry[] {
  return Object.entries(registry).map(([id, mod]) => {
    const meta = { ...DEFAULT_META, ...mod.meta } as FxMeta;
    const [cat, slug] = id.split('/');
    const full = { ...mod, meta };
    return {
      id,
      cat: cat ?? id,
      slug: slug ?? id,
      meta,
      mod: full,
      acted: !!mod.act,
      hasActor: !!meta.actor || !!mod.act,
      screen: isScreen(meta.size),
      wide: isWide(full),
      frames: frameCount(meta),
    };
  });
}

/** The categories in gallery order, the ones that hold at least one effect. */
export function listCategories(list: FxEntry[]): Category[] {
  const present = new Set(list.map((e) => e.cat));
  return categories.filter((c) => present.has(c.id)).map((c) => ({ id: c.id }));
}

/** The whole catalogue, built once for the session. */
export const CATALOGUE: FxEntry[] = buildCatalogue();
export const CATEGORIES: Category[] = listCategories(CATALOGUE);
