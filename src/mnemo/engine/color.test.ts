// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { contrast, mix, over, parseCssColor, toHex } from './color';

describe('parseCssColor', () => {
  it('reads the forms a computed colour comes in', () => {
    expect(parseCssColor('#abc')).toEqual([170, 187, 204, 1]);
    expect(parseCssColor('#7C4DFF')).toEqual([124, 77, 255, 1]);
    expect(parseCssColor('rgb(124, 77, 255)')).toEqual([124, 77, 255, 1]);
    expect(parseCssColor('rgba(140, 190, 255, 0.85)')).toEqual([140, 190, 255, 0.85]);
    expect(parseCssColor('rgb(1 2 3 / 50%)')).toEqual([1, 2, 3, 0.5]);
  });

  it('answers null for what it cannot read (the canvas route takes those)', () => {
    expect(parseCssColor('oklab(0.5 0.1 0.1)')).toBeNull();
    expect(parseCssColor('color(srgb 0.4 0.3 1 / 0.16)')).toBeNull();
    expect(parseCssColor('')).toBeNull();
  });
});

describe('colour arithmetic', () => {
  it('measures contrast like WCAG', () => {
    expect(contrast([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
    expect(contrast([118, 118, 118], [255, 255, 255])).toBeCloseTo(4.54, 1);
  });

  it('mixes end to end', () => {
    expect(mix([20, 20, 22], [124, 77, 255], 0)).toEqual([20, 20, 22]);
    expect(mix([20, 20, 22], [124, 77, 255], 1)).toEqual([124, 77, 255]);
  });

  it('lays a translucent colour over a ground', () => {
    expect(over([255, 255, 255, 0.5], [0, 0, 0])).toEqual([128, 128, 128]);
    expect(toHex([124, 77, 255])).toBe('#7c4dff');
  });
});
