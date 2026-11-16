// @vitest-environment node
/**
 * Every effect, recoloured: the 244 of the upstream commit each draw a frame
 * in the theme's colours, and the exported sheet holds every frame of one
 * play, checked against frames drawn a second, independent way.
 * No DOM: the engine and the remap are plain JavaScript.
 */
import { describe, expect, it } from 'vitest';
import { clearFrame, composite, createFrame, createFx } from 'pixelfx/core';
import { CATALOGUE, CATEGORIES } from './catalogue';
import { rampAnchors, rampLut, remapPixels } from './themeRamp';
import { renderSheetPixels } from './sheet';

const same = (a: Uint8ClampedArray, b: Uint8ClampedArray) => a.length === b.length && a.every((v, i) => v === b[i]);

// The light theme's accent ramp: the hardest case, a light ground.
const LUT = rampLut(rampAnchors([91, 52, 201], [28, 28, 30], [235, 235, 240]));
const ON_RAMP = new Set<number>();
for (let k = 0; k < 256; k++) ON_RAMP.add((LUT[k * 3]! << 16) | (LUT[k * 3 + 1]! << 8) | LUT[k * 3 + 2]!);

/** A frame around the middle of one play, recoloured. */
function middleFrame(id: string): { shown: number; offRamp: number } {
  const e = CATALOGUE.find((x) => x.id === id)!;
  const [w, h] = e.meta.size;
  const frame = createFrame(w, h);
  const fx = createFx(e.mod, { x: e.meta.origin[0], y: e.meta.origin[1] });
  fx.update(e.meta.duration * 0.5);
  fx.draw(clearFrame(frame));
  const px = new Uint8ClampedArray(w * h * 4);
  composite(frame, px, null);
  remapPixels(px, LUT);
  let shown = 0, offRamp = 0;
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    shown++;
    if (!ON_RAMP.has((px[i]! << 16) | (px[i + 1]! << 8) | px[i + 2]!)) offRamp++;
  }
  return { shown, offRamp };
}

describe('the 244 effects in the theme\'s colours', () => {
  it('each draws its middle frame, every pixel on the theme ramp', () => {
    const empty: string[] = [];
    let pixels = 0;
    for (const e of CATALOGUE) {
      const { shown, offRamp } = middleFrame(e.id);
      expect(offRamp, e.id).toBe(0);
      if (shown === 0) empty.push(e.id);
      pixels += shown;
    }
    // A move's middle can fall between two of its effects: then only its body is drawn
    // by the act, not by createFx. Measured on upstream commit 5294518: one such move.
    expect(empty).toEqual(['moves/dash-strike']);
    expect(pixels).toBeGreaterThan(100_000);
  }, 180_000);
});

describe('the exported sheet', () => {
  // One effect per category: every frame, so the sheet's grid and its colours are checked whole.
  const sample = CATEGORIES.map((c) => CATALOGUE.find((e) => e.cat === c.id && !e.acted) ?? CATALOGUE.find((e) => e.cat === c.id)!);

  it('differs from the plain sheet by the recolouring alone, cell for cell', () => {
    for (const e of sample) {
      const plain = renderSheetPixels(e, { flip: false, lut: null });
      const themed = renderSheetPixels(e, { flip: false, lut: LUT });
      expect(themed.layout, e.id).toEqual(plain.layout);
      expect(themed.pixels.length, e.id).toBe(plain.layout.cols * plain.layout.w * plain.layout.rows * plain.layout.h * 4);
      remapPixels(plain.pixels, LUT);
      expect(same(themed.pixels, plain.pixels), e.id).toBe(true);
      expect(themed.pixels.some((v, i) => i % 4 === 3 && v > 0), e.id).toBe(true);
    }
  }, 180_000);

  it('mirrors the effect when the mirror is on', () => {
    const e = CATALOGUE.find((x) => x.id === 'fire/fire-breath')!;
    const a = renderSheetPixels(e, { flip: false, lut: null }).pixels;
    const b = renderSheetPixels(e, { flip: true, lut: null }).pixels;
    expect(same(a, b)).toBe(false);
  }, 60_000);

  // Cell i is frame i of one play, drawn here a second way: one engine instance
  // stepped 1/fps at a time, composited on the effect's own canvas. Mirrored, the
  // canvas mirrors around its middle, so the origin sits at width - origin.
  const independent = (id: string, flip: boolean, lut: Uint8Array | null) => {
    const e = CATALOGUE.find((x) => x.id === id)!;
    const [w, h] = e.meta.size;
    const frame = createFrame(w, h);
    const fx = createFx(e.mod, { x: flip ? w - e.meta.origin[0] : e.meta.origin[0], y: e.meta.origin[1], flip });
    const cells: Uint8ClampedArray[] = [];
    for (let i = 0; i < e.frames; i++) {
      if (i) fx.update(1 / e.meta.fps);
      fx.draw(clearFrame(frame));
      const px = new Uint8ClampedArray(w * h * 4);
      composite(frame, px, null);
      if (lut) remapPixels(px, lut);
      cells.push(px);
    }
    return { e, cells };
  };
  const cellOf = (pixels: Uint8ClampedArray, layout: { cols: number; w: number; h: number }, i: number) => {
    const out = new Uint8ClampedArray(layout.w * layout.h * 4);
    const x = (i % layout.cols) * layout.w, y = Math.floor(i / layout.cols) * layout.h, width = layout.cols * layout.w;
    for (let row = 0; row < layout.h; row++) out.set(pixels.subarray(((y + row) * width + x) * 4, ((y + row) * width + x + layout.w) * 4), row * layout.w * 4);
    return out;
  };

  it('holds frame i of one play in cell i, one frame step per cell, mirrored and recoloured as asked', () => {
    for (const [id, flip, lut] of [['fire/torch', false, LUT], ['fire/fire-breath', true, null], ['ui/confetti', true, LUT], ['water/drip', false, null]] as const) {
      const { e, cells } = independent(id, flip, lut);
      const { pixels, layout } = renderSheetPixels(e, { flip, lut });
      expect(layout.n, id).toBe(cells.length);
      for (let i = 0; i < layout.n; i++) expect(same(cellOf(pixels, layout, i), cells[i]!), `${id} cell ${i}`).toBe(true);
    }
  }, 120_000);
});
