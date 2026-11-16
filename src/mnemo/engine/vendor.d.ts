/**
 * vendor.d.ts — the types of the upstream pixelfx engine, as far as this
 * cartridge uses it.
 *
 * The engine is plain JavaScript, the upstream files of patch-gg/pixelfx left
 * as they are in this fork (src/core and src/fx, MIT, Patch).
 * vite.mnemo.config.ts aliases these two module names to its files, so the
 * cartridge never imports a path inside them and tsc never type-checks the
 * upstream code itself.
 */
declare module 'pixelfx/core' {
  /** w x h pixels; `color` opaque or translucent pixels, `light` additive glow (ABGR in memory, like ImageData). */
  export interface Frame {
    w: number;
    h: number;
    ox: number;
    oy: number;
    color: Uint32Array;
    light: Uint32Array;
  }

  export interface FxMeta {
    name: string;
    desc: string;
    tags: string[];
    /** The effect's own canvas, in art pixels. */
    size: [number, number];
    /** Where the effect's local origin sits on that canvas. */
    origin: [number, number];
    duration: number;
    loop: boolean;
    fps: number;
    bg?: string;
    /** A stock character stands in for status effects, auras and hits (1 or 2). */
    actor?: number | boolean;
    options?: Record<string, unknown>;
  }

  /** One effect module: its `meta`, and either `draw(p, t, o)` (pure) or `create(o)` (simulated). */
  export interface FxModule {
    meta?: Partial<FxMeta>;
    /** Present when a character performs the effect: poses, hits and freezes as data. */
    act?: { target?: unknown; targets?: unknown[]; poses?: unknown[]; hits?: unknown[] };
    create?: unknown;
    draw?: unknown;
  }

  export interface FxOptions {
    x?: number;
    y?: number;
    flip?: boolean;
    angle?: number;
    seed?: number;
    palette?: string[];
    light?: number;
    [key: string]: unknown;
  }

  export interface FxInstance {
    readonly meta: FxMeta;
    readonly options: FxOptions & { actor?: unknown };
    readonly t: number;
    update(dt: number): void;
    /** "back" draws what goes behind a character, "front" what goes in front, nothing both. */
    draw(frame: Frame, layer?: 'back' | 'front'): void;
    stop(): void;
    done(): boolean;
  }

  export interface ActInstance {
    readonly t: number;
    /** How far the whole picture is thrown right now, in px. */
    readonly shake: [number, number];
    update(dt: number): void;
    draw(frame: Frame, opts?: { body?: boolean; target?: boolean }): void;
    stop(): void;
    done(): boolean;
  }

  export interface Painter {
    place(x: number, y: number, flip?: boolean, angle?: number): Painter;
  }

  export function createFrame(w: number, h: number, ox?: number, oy?: number): Frame;
  export function clearFrame(f: Frame): Frame;
  export function createFx(mod: FxModule, o?: FxOptions): FxInstance;
  export function createAct(mod: FxModule, o?: FxOptions): ActInstance;
  export function actBounds(mod: FxModule): { x0: number; y0: number; x1: number; y1: number };
  /** Colour over a background plus light, into RGBA bytes. `bg: null` keeps transparency. */
  export function composite(f: Frame, out: Uint8ClampedArray, bg?: number | Uint32Array | null, lightK?: number): Uint8ClampedArray;
  export function painterFor(frame: Frame): Painter;
  export function stockActor(k?: number): unknown;
  export function drawActor(p: Painter, actor?: unknown, alpha?: number): void;
  export function actorAlphaOf(mod: FxModule, t: number, o: unknown): number;
}

declare module 'pixelfx/fx' {
  import type { FxModule } from 'pixelfx/core';
  /** Every effect, by id ("fire/torch"), in gallery order. */
  export const effects: Record<string, FxModule>;
  /** The 21 categories, in gallery order. */
  export const categories: { id: string; name: string; blurb: string }[];
}
