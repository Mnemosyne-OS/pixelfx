/**
 * bulkExport.ts — every effect shown, saved as PNG sheets in one go.
 *
 * Other apps of Mnemosyne OS (MascotStudio's montage) read the sheets this
 * app saves in its folder: a sheet per effect makes the whole gallery usable
 * there without opening 244 effects one by one. Same sheet and same name as
 * the full view's export (sheet.ts), one after the other so a single big sheet
 * (6000 x 6080 px) is the most held in memory at a time.
 *
 * A sheet whose name is already there is kept, never written again under a
 * copy name: running it twice changes nothing. A refusal that would refuse
 * every sheet (permission, no folder) stops the run; one that is about one
 * sheet (too large) skips it and goes on.
 */
import type { FxEntry } from './catalogue';
import type { SheetLayout } from './sheet';

export interface BulkDeps {
  /** Draws one sheet; returns what to encode and its layout. */
  render: (entry: FxEntry) => { canvas: HTMLCanvasElement; layout: SheetLayout };
  encode: (canvas: HTMLCanvasElement) => Promise<string>;
  /** Writes one file under its relative name; `EXISTS` when that name is taken. */
  write: (rel: string, base64: string) => Promise<{ kind: 'saved' } | { kind: 'refused'; code: string }>;
  /** The sheet's relative name (`sheets/…png`). */
  nameOf: (entry: FxEntry, layout: SheetLayout) => string;
  /** Lets the window paint between two sheets. */
  pause?: () => Promise<void>;
}

export interface BulkProgress {
  done: number;
  total: number;
  saved: number;
  kept: number;
  skipped: number;
}

export interface BulkResult extends BulkProgress {
  /** Set when a refusal stopped the run before its end. */
  stoppedBy?: string;
  cancelled: boolean;
}

/** Refusals that would come back for every other sheet: the run stops on them. */
export function stopsTheRun(code: string): boolean {
  return code !== 'TOO_LARGE' && code !== 'EXISTS' && code !== 'SHEET_FAILED';
}

const nextTick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

export async function exportAll(
  entries: readonly FxEntry[],
  deps: BulkDeps,
  onProgress: (p: BulkProgress) => void,
  signal?: AbortSignal,
): Promise<BulkResult> {
  const pause = deps.pause ?? nextTick;
  const p: BulkProgress = { done: 0, total: entries.length, saved: 0, kept: 0, skipped: 0 };
  onProgress({ ...p });
  for (const entry of entries) {
    if (signal?.aborted) return { ...p, cancelled: true };
    let code: string | null = null;
    try {
      const { canvas, layout } = deps.render(entry);
      const out = await deps.write(deps.nameOf(entry, layout), await deps.encode(canvas));
      if (out.kind === 'saved') p.saved++;
      else code = out.code;
    } catch (err) {
      // Drawing or encoding this one sheet failed: the others may still go
      console.error(`[pixel-fx] ${entry.id} sheet not exported`, err);
      code = 'SHEET_FAILED';
    }
    if (code === 'EXISTS') p.kept++;
    else if (code !== null) {
      if (stopsTheRun(code)) {
        onProgress({ ...p });
        return { ...p, stoppedBy: code, cancelled: false };
      }
      p.skipped++;
    }
    p.done++;
    onProgress({ ...p });
    await pause();
  }
  return { ...p, cancelled: false };
}
