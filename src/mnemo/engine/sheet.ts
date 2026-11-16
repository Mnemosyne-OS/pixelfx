/**
 * sheet.ts — an effect laid out frame by frame on one transparent PNG.
 *
 * Same sheet as pixelfx's gallery and `tools/render.mjs --sheet` (MIT, Patch):
 * every frame of one play on the effect's own canvas, at its own frame rate,
 * left to right then top to bottom, in a grid about as tall as it is wide.
 * The effect alone: no character, as upstream sheets have it. Mirror and
 * colours are the ones on screen. A pixel may still differ from a tile's:
 * the engine's ordered dithering follows the stage's coordinates, and a sheet
 * cell sits elsewhere on its stage (measured by the verification of
 * 2026-11-14: identical when the offset is a multiple of the pattern).
 */
import { clearFrame, composite, createFrame, createFx } from 'pixelfx/core';
import type { FxEntry } from './catalogue';
import { remapPixels, type PaletteKey } from './themeRamp';

export interface SheetLayout {
  /** Frames on the sheet. */
  n: number;
  cols: number;
  rows: number;
  /** One frame, in px. */
  w: number;
  h: number;
}

/** The grid for n frames of w x h: about square overall, never more columns than frames. */
export function sheetLayout(n: number, w: number, h: number): SheetLayout {
  const frames = Math.max(1, Math.floor(n));
  const cols = Math.min(frames, Math.max(1, Math.ceil(Math.sqrt((frames * h) / w))));
  return { n: frames, cols, rows: Math.ceil(frames / cols), w, h };
}

/** Where frame i sits on the sheet, in px. */
export function cellOrigin(layout: SheetLayout, i: number): [number, number] {
  return [(i % layout.cols) * layout.w, Math.floor(i / layout.cols) * layout.h];
}

export interface SheetOptions {
  flip: boolean;
  lut: Uint8Array | null;
}

/**
 * The whole sheet as RGBA bytes, (cols × w) by (rows × h). No DOM: the same
 * code runs in the cartridge and in the tests that check what is exported.
 */
export function renderSheetPixels(entry: FxEntry, opts: SheetOptions): { pixels: Uint8ClampedArray; layout: SheetLayout } {
  const { meta, mod } = entry;
  const [w, h] = meta.size;
  const layout = sheetLayout(entry.frames, w, h);
  const width = layout.cols * w;
  const pixels = new Uint8ClampedArray(width * layout.rows * h * 4);
  const frame = createFrame(w, h);
  const cell = new Uint8ClampedArray(w * h * 4);
  // Mirrored, the effect's canvas mirrors around its origin: the origin moves to the other side.
  const x = opts.flip ? w - meta.origin[0] : meta.origin[0];
  const inst = createFx(mod, { x, y: meta.origin[1], flip: opts.flip });
  for (let i = 0; i < layout.n; i++) {
    if (i) inst.update(1 / meta.fps);
    inst.draw(clearFrame(frame));
    cell.fill(0);
    composite(frame, cell, null);
    if (opts.lut) remapPixels(cell, opts.lut);
    const [cx, cy] = cellOrigin(layout, i);
    for (let row = 0; row < h; row++) pixels.set(cell.subarray(row * w * 4, (row + 1) * w * 4), ((cy + row) * width + cx) * 4);
  }
  return { pixels, layout };
}

/** Draws the sheet on a new canvas. */
export function renderSheet(entry: FxEntry, opts: SheetOptions, doc: Document = document): { canvas: HTMLCanvasElement; layout: SheetLayout } {
  const { pixels, layout } = renderSheetPixels(entry, opts);
  const canvas = doc.createElement('canvas');
  canvas.width = layout.cols * layout.w;
  canvas.height = layout.rows * layout.h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  ctx.putImageData(new ImageData(pixels, canvas.width, canvas.height), 0, 0);
  return { canvas, layout };
}

/**
 * The file's name inside the app's folder: what an engine needs to slice it
 * is in the name (frame size, frame count, grid, frame rate).
 * "sheets/fire-torch_48x64_24f_6x4_12fps_accent.png"; `copy` 2.. on a clash.
 */
export function sheetFileName(entry: FxEntry, layout: SheetLayout, palette: PaletteKey, flip: boolean, copy = 1): string {
  const parts = [
    `${entry.cat}-${entry.slug}`,
    `${layout.w}x${layout.h}`,
    `${layout.n}f`,
    `${layout.cols}x${layout.rows}`,
    `${entry.meta.fps}fps`,
    palette,
    ...(flip ? ['mirrored'] : []),
  ];
  const base = parts.join('_').replace(/[^a-z0-9_.-]/gi, '-');
  return `sheets/${base}${copy > 1 ? `-${copy}` : ''}.png`;
}

/**
 * How long the PNG encoder may take. The biggest sheet of the 244 (6000 x 6080
 * px) took part of 7 s, click to saved, on a loaded CPU: a minute leaves room
 * and still frees the button if the encoder never calls back.
 */
export const ENCODE_TIMEOUT_MS = 60_000;

/** The PNG's bytes as base64, what the host's `dialog.writeAppBytes` takes. */
export async function canvasToBase64Png(canvas: HTMLCanvasElement, timeoutMs = ENCODE_TIMEOUT_MS): Promise<string> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const blob = await Promise.race([
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png')),
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('PNG_ENCODE_TIMEOUT')), timeoutMs);
    }),
  ]).finally(() => clearTimeout(timer));
  if (!blob) throw new Error('PNG_ENCODE_FAILED');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
