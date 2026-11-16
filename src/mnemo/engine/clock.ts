/**
 * clock.ts — one animation frame loop for every effect on screen.
 *
 * Tiles join when they scroll into view and leave when they scroll out, so a
 * hidden tile costs nothing. The loop stops on its own when nobody is left or
 * when everything is paused: at rest, nothing runs (style-cartouche §7).
 * While the full view is open only its player moves (`solo`).
 */

export interface Tickable {
  tick(dt: number): void;
}

/** The longest step taken at once: a tab coming back does not fast-forward. */
export const MAX_STEP = 0.1;

/** The one frame loop of the gallery: it runs only while something plays. */
export class Clock {
  private readonly subs = new Set<Tickable>();
  private solo: Tickable | null = null;
  private paused = false;
  private raf = 0;
  private last = 0;

  /** Starts moving `t` (and the loop, if it was idle). */
  add(t: Tickable): void {
    this.subs.add(t);
    this.wake();
  }

  /** Stops moving `t`; the loop ends at its next frame if nothing is left. */
  remove(t: Tickable): void {
    this.subs.delete(t);
    if (this.solo === t) this.solo = null;
  }

  /** Only this one moves until it is set back to null. */
  setSolo(t: Tickable | null): void {
    this.solo = t;
    this.wake();
  }

  /** Paused, nothing ticks and the loop ends at its next frame. */
  setPaused(paused: boolean): void {
    this.paused = paused;
    if (!paused) this.wake();
  }

  get running(): boolean {
    return this.raf !== 0;
  }

  get size(): number {
    return this.subs.size;
  }

  dispose(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.subs.clear();
    this.solo = null;
  }

  private wake(): void {
    if (this.raf || this.paused || (!this.solo && this.subs.size === 0)) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  private readonly loop = (now: number): void => {
    this.raf = 0;
    const dt = Math.min(MAX_STEP, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    if (this.paused) return;
    if (this.solo) this.solo.tick(dt);
    else for (const s of this.subs) s.tick(dt);
    if (this.solo || this.subs.size) this.raf = requestAnimationFrame(this.loop);
  };
}
