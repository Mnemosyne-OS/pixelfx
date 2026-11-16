// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { CATALOGUE, CATEGORIES, frameCount, isScreen } from './catalogue';

describe('the catalogue', () => {
  it('lists the 244 effects of the upstream commit in 21 categories', () => {
    expect(CATALOGUE).toHaveLength(244);
    expect(CATEGORIES).toHaveLength(21);
    expect(new Set(CATALOGUE.map((e) => e.id)).size).toBe(244);
  });

  it('files every effect under a category that exists, in gallery order', () => {
    const order = CATEGORIES.map((c) => c.id);
    let last = 0;
    for (const e of CATALOGUE) {
      const at = order.indexOf(e.cat);
      expect(at, e.id).toBeGreaterThanOrEqual(0);
      expect(at, e.id).toBeGreaterThanOrEqual(last);
      last = at;
      expect(e.id).toBe(`${e.cat}/${e.slug}`);
    }
  });

  it('completes every meta with the gallery defaults', () => {
    for (const e of CATALOGUE) {
      expect(e.meta.name, e.id).toBeTruthy();
      expect(e.meta.size, e.id).toHaveLength(2);
      expect(e.meta.origin, e.id).toHaveLength(2);
      expect(e.meta.fps, e.id).toBeGreaterThan(0);
      expect(e.meta.duration, e.id).toBeGreaterThan(0);
      expect(Array.isArray(e.meta.tags), e.id).toBe(true);
      expect(e.mod.meta, e.id).toBe(e.meta);
    }
  });

  it('counts a one-shot\'s last frame and not a loop\'s repeat', () => {
    expect(frameCount({ duration: 2, fps: 12, loop: true })).toBe(24);
    expect(frameCount({ duration: 2, fps: 12, loop: false })).toBe(25);
  });

  it('gives the 12 moves an act and a wide tile, and full-screen effects a wide tile', () => {
    const moves = CATALOGUE.filter((e) => e.cat === 'moves');
    expect(moves).toHaveLength(12);
    for (const e of moves) {
      expect(e.acted, e.id).toBe(true);
      expect(e.wide, e.id).toBe(true);
    }
    for (const e of CATALOGUE.filter((x) => x.screen)) expect(e.wide, e.id).toBe(true);
    expect(isScreen([480, 270])).toBe(true);
    expect(isScreen([96, 96])).toBe(false);
  });
});
