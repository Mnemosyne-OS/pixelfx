/**
 * player.ts — one effect playing on one canvas.
 *
 * Adapted from the Player of pixelfx's gallery (gallery/app.js, MIT License,
 * Copyright (c) 2026 Patch): the art-pixel stage stretched to the tile's
 * aspect, the room an act needs for the whole performance, the fixed step at
 * the effect's own frame rate, the short wait before a one-shot plays again.
 *
 * Changed here:
 * - no painted backdrop: the stage is transparent, so the effect sits on the
 *   app's theme (upstream paints its own night, sky or ground scenes);
 * - the theme recolouring (themeRamp.ts) applied to every frame drawn;
 * - a mirrored act or effect stays centred (upstream centres the unmirrored one).
 */
import {
  actBounds,
  actorAlphaOf,
  clearFrame,
  composite,
  createAct,
  createFrame,
  createFx,
  drawActor,
  painterFor,
  stockActor,
  type ActInstance,
  type Frame,
  type FxInstance,
} from 'pixelfx/core';
import type { FxEntry } from './catalogue';
import { remapPixels } from './themeRamp';

export interface PlayerSettings {
  flip: boolean;
  /** Show the stock character (and, for an act, the whole performance). */
  actor: boolean;
  speed: number;
  playing: boolean;
  /** The theme ramp's lookup table, or null for the effect's own colours. */
  lut: Uint8Array | null;
}

/** How long a finished one-shot rests before it plays again, in seconds. */
export const REST_BEFORE_REPLAY = 0.45;

/** One effect on one canvas: its stage, its clock step, its colours and its mirror. */
export class Player {
  readonly canvas: HTMLCanvasElement;
  readonly entry: FxEntry;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly aspect: number;
  private readonly pad: number;
  flip: boolean;
  actor: boolean;
  speed: number;
  playing: boolean;
  lut: Uint8Array | null;
  /** The stage in art pixels. */
  W = 0;
  H = 0;
  private x = 0;
  private y = 0;
  private frame!: Frame;
  private img!: ImageData;
  private inst!: FxInstance | ActInstance;
  private acc = 0;
  private wait = 0;
  private dirty = true;

  constructor(canvas: HTMLCanvasElement, entry: FxEntry, aspect: number, pad: number, settings: Partial<PlayerSettings> = {}) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    this.canvas = canvas;
    this.ctx = ctx;
    this.entry = entry;
    this.aspect = aspect;
    this.pad = pad;
    this.flip = settings.flip ?? false;
    this.actor = settings.actor ?? true;
    this.speed = settings.speed ?? 1;
    this.playing = settings.playing ?? true;
    this.lut = settings.lut ?? null;
    this.layout();
  }

  /** An effect with an act plays it, unless the character is switched off. */
  get acted(): boolean {
    return this.entry.acted && this.actor;
  }

  /** Seconds into the current play. */
  get t(): number {
    return this.inst.t;
  }

  /** Sizes the stage for the effect (or the whole act) and starts it again. */
  layout(): void {
    const { meta, mod } = this.entry;
    const acted = this.acted;
    const b = acted ? { ...actBounds(mod) } : null;
    // an act happens above the floor: don't spend the tile on bricks
    if (b) b.y1 = Math.min(b.y1, 22);
    const [w, h] = b ? [b.x1 - b.x0, b.y1 - b.y0] : meta.size;
    const k = acted ? Math.min(this.pad, 1.1) : this.pad;
    this.W = Math.max(1, Math.ceil(Math.max(w * k, h * k * this.aspect)));
    this.H = Math.max(1, Math.ceil(this.W / this.aspect));
    // Where the local origin lands so the drawing is centred, mirrored or not.
    const left = b ? (this.flip ? b.x1 : -b.x0) : this.flip ? w - meta.origin[0] : meta.origin[0];
    this.x = Math.floor((this.W - w) / 2) + left;
    this.y = b ? Math.max(-b.y0 + 2, this.H - b.y1 - 2) : Math.floor((this.H - h) / 2) + meta.origin[1];
    this.canvas.width = this.W;
    this.canvas.height = this.H;
    this.fitRendering();
    this.frame = createFrame(this.W, this.H);
    this.img = this.ctx.createImageData(this.W, this.H);
    this.restart();
  }

  /** Pixel art scales up square; shrunk nearest-neighbour it drops whole lines, so it is smoothed then. */
  fitRendering(): void {
    const shown = this.canvas.getBoundingClientRect().width * (window.devicePixelRatio || 1);
    this.canvas.style.imageRendering = shown && shown < this.W ? 'auto' : '';
  }

  restart(): void {
    const opts = { x: this.x, y: this.y, flip: this.flip };
    this.inst = this.acted ? createAct(this.entry.mod, opts) : createFx(this.entry.mod, opts);
    this.acc = 0;
    this.wait = 0;
    this.dirty = true;
  }

  /** Advances by dt seconds of wall time, at the effect's own frame rate. */
  tick(dt: number): void {
    const m = this.entry.meta;
    const step = 1 / m.fps;
    if (this.playing) this.acc = Math.min(this.acc + dt * this.speed, 0.25);
    let moved = false;
    while (this.acc >= step) {
      this.acc -= step;
      const over = !m.loop && (this.acted ? this.inst.done() : this.inst.t >= m.duration);
      if (over) {
        this.wait += step;
        if (this.wait > REST_BEFORE_REPLAY) this.restart();
      } else this.inst.update(step);
      moved = true;
    }
    if (moved || this.dirty) this.render();
  }

  /** Shows the frame at t seconds (a still, for reduced motion). */
  seek(t: number): void {
    this.restart();
    if (t > 0) this.inst.update(t);
    this.render();
  }

  /** Draws only if something changed since the last frame drawn. */
  redraw(): void {
    if (this.dirty) this.render();
  }

  setLut(lut: Uint8Array | null): void {
    this.lut = lut;
    this.dirty = true;
  }

  setFlip(flip: boolean): void {
    if (flip === this.flip) return;
    const at = this.inst.t;
    this.flip = flip;
    this.layout();
    if (at > 0) this.inst.update(at);
  }

  setActor(actor: boolean): void {
    if (actor === this.actor) return;
    this.actor = actor;
    // With an act the character IS the performance: off shows the effect alone, as a sheet has it.
    if (this.entry.acted) this.layout();
    else this.dirty = true;
  }

  render(): void {
    const f = clearFrame(this.frame);
    const data = this.img.data;
    if (this.acted) {
      const act = this.inst as ActInstance;
      act.draw(f);
      composite(f, data, null);
      if (this.lut) remapPixels(data, this.lut);
      const [sx, sy] = act.shake;
      if (sx || sy) this.ctx.clearRect(0, 0, this.W, this.H);
      this.ctx.putImageData(this.img, sx, sy);
      this.dirty = false;
      return;
    }
    const fx = this.inst as FxInstance;
    const m = this.entry.meta;
    fx.draw(f, 'back');
    if (m.actor && this.actor) {
      const tt = m.loop ? fx.t % m.duration : Math.min(fx.t, m.duration);
      drawActor(painterFor(f).place(this.x, this.y, this.flip), fx.options.actor ?? stockActor(), actorAlphaOf(this.entry.mod, tt, fx.options));
    }
    fx.draw(f, 'front');
    composite(f, data, null);
    if (this.lut) remapPixels(data, this.lut);
    this.ctx.putImageData(this.img, 0, 0);
    this.dirty = false;
  }
}
