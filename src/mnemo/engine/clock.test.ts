// @vitest-environment node
/**
 * The one frame loop: it runs only while something plays, pause stops every
 * tick, and the full view's effect moves alone. Animation frames are handed
 * out by hand here, one at a time.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Clock, type Tickable } from './clock';

let frames: Array<((t: number) => void) | null> = [];
let now = 0;
const realRaf = globalThis.requestAnimationFrame;
const realCaf = globalThis.cancelAnimationFrame;

beforeEach(() => {
  frames = [];
  now = performance.now();
  globalThis.requestAnimationFrame = ((cb: (t: number) => void) => frames.push(cb)) as typeof requestAnimationFrame;
  globalThis.cancelAnimationFrame = ((id: number) => { frames[id - 1] = null; }) as typeof cancelAnimationFrame;
});
afterEach(() => {
  globalThis.requestAnimationFrame = realRaf;
  globalThis.cancelAnimationFrame = realCaf;
});

/** Runs every frame scheduled so far, as the browser would at its next paint. */
function paint(ms = 16): void {
  const due = frames;
  frames = [];
  now += ms;
  for (const cb of due) cb?.(now);
}
const pending = () => frames.filter(Boolean).length;
const counter = (): Tickable & { n: number } => ({ n: 0, tick() { this.n++; } });

describe('Clock', () => {
  it('runs while something plays and stops by itself once nothing is left', () => {
    const clock = new Clock();
    const a = counter();
    clock.add(a);
    paint();
    expect(a.n).toBe(1);
    expect(pending()).toBe(1);
    clock.remove(a);
    paint();
    expect(a.n).toBe(1);
    expect(pending()).toBe(0);
    expect(clock.running).toBe(false);
  });

  it('stops every tick on pause, even with a frame already asked for, and goes on when resumed', () => {
    const clock = new Clock();
    const a = counter();
    clock.add(a);
    clock.setPaused(true);
    paint();
    expect(a.n).toBe(0);
    expect(pending()).toBe(0);
    clock.setPaused(false);
    paint();
    expect(a.n).toBe(1);
  });

  it('moves only the solo while one is set, then everyone again', () => {
    const clock = new Clock();
    const a = counter(), b = counter(), solo = counter();
    clock.add(a);
    clock.add(b);
    clock.setSolo(solo);
    paint();
    expect([a.n, b.n, solo.n]).toEqual([0, 0, 1]);
    clock.setSolo(null);
    paint();
    expect([a.n, b.n, solo.n]).toEqual([1, 1, 1]);
    expect(clock.size).toBe(2);
  });

  it('never steps more than a tenth of a second at once', () => {
    const clock = new Clock();
    let dt = 0;
    clock.add({ tick: (d) => { dt = d; } });
    paint(5000);
    expect(dt).toBeLessThanOrEqual(0.1);
  });
});
