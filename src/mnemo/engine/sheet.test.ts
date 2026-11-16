// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { CATALOGUE } from './catalogue';
import { cellOrigin, sheetFileName, sheetLayout } from './sheet';

describe('sheetLayout', () => {
  it('lays n frames about square, never more columns than frames', () => {
    expect(sheetLayout(1, 64, 64)).toEqual({ n: 1, cols: 1, rows: 1, w: 64, h: 64 });
    expect(sheetLayout(16, 64, 64)).toMatchObject({ cols: 4, rows: 4 });
    // tall frames: more columns, so the sheet stays about square
    const tall = sheetLayout(60, 72, 120);
    expect(tall).toMatchObject({ cols: 10, rows: 6 });
    expect(tall.cols * tall.rows).toBeGreaterThanOrEqual(60);
    expect(sheetLayout(3, 400, 20).cols).toBeLessThanOrEqual(3);
  });

  it('places frame i left to right, then top to bottom', () => {
    const l = sheetLayout(10, 32, 16);
    expect(cellOrigin(l, 0)).toEqual([0, 0]);
    expect(cellOrigin(l, 1)).toEqual([32, 0]);
    expect(cellOrigin(l, l.cols)).toEqual([0, 16]);
  });
});

describe('sheetFileName', () => {
  const torch = CATALOGUE.find((e) => e.id === 'fire/torch')!;
  const layout = sheetLayout(torch.frames, torch.meta.size[0], torch.meta.size[1]);

  it('says in its name what an engine needs to slice the sheet', () => {
    expect(sheetFileName(torch, layout, 'accent', false)).toBe(
      `sheets/fire-torch_${layout.w}x${layout.h}_${layout.n}f_${layout.cols}x${layout.rows}_${torch.meta.fps}fps_accent.png`,
    );
  });

  it('names a mirrored sheet and a second copy apart', () => {
    expect(sheetFileName(torch, layout, 'original', true)).toMatch(/_original_mirrored\.png$/);
    expect(sheetFileName(torch, layout, 'accent', false, 3)).toMatch(/_accent-3\.png$/);
  });

  it('keeps every name inside what the host door accepts (plain segments, .png, short)', () => {
    for (const e of CATALOGUE) {
      const l = sheetLayout(e.frames, e.meta.size[0], e.meta.size[1]);
      const name = sheetFileName(e, l, 'warning', true, 20);
      const segments = name.split('/');
      expect(segments).toHaveLength(2);
      for (const s of segments) {
        expect(s, e.id).not.toMatch(/[<>:"|?*\\]/);
        expect(s.length, e.id).toBeLessThanOrEqual(120);
        expect(s, e.id).not.toMatch(/[. ]$/);
      }
      expect(name.endsWith('.png'), e.id).toBe(true);
    }
  });
});
