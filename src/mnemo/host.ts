/**
 * host.ts — Pixel FX's one SDK client, and the host doors it uses.
 *
 * - `state.get` / `state.set` (doc 73): the favourites' mirror. Ungated.
 * - `dialog.appFolder` then `dialog.writeAppBytes` (doc 179 §12): a PNG sheet
 *   saved in the folder the OS gives the app, never over an existing file.
 * - `dialog.openInOS`: shows a saved sheet in its folder. `shell.openExternal`:
 *   the credits' links (a cartridge frame cannot open a tab itself).
 */
import { MnemoCartridgeSDK } from './sdk/mnemo-sdk';
import type { FavoritesPorts } from './state/favorites';

/** The bridge to the host. The id must match "name" in mnemo-plugin.json: the host keys the state on it. */
export const sdk = new MnemoCartridgeSDK('@mnemosyne-plugins/mnemo-pixel-fx');

/** Inside a Mnemosyne OS window (a frame with a parent), not a plain browser tab. */
export const inHost = (): boolean => window.parent !== window;

/** The host half of the favourites' ports. */
export const hostStatePorts: Pick<FavoritesPorts, 'hostGet' | 'hostSet'> = {
  async hostGet() {
    const res = await sdk.invoke<{ state?: unknown } | null>('state.get');
    const state = res?.state;
    return state && typeof state === 'object' && !Array.isArray(state) ? (state as Record<string, unknown>) : null;
  },
  async hostSet(state) {
    await sdk.invoke('state.set', { state });
  },
};

export type SaveOutcome =
  | { kind: 'saved'; path: string; bytes: number }
  | { kind: 'refused'; code: string };

/** How many names are tried when the file already exists (EXISTS): -2, -3, … */
export const NAME_TRIES = 20;
/** One write of the sheet's bytes; the host's own bound is 30 s too. */
export const WRITE_TIMEOUT_MS = 30_000;

const codeOf = (err: unknown) => (err instanceof Error ? err.message : String(err));

/**
 * Saves PNG bytes in the app's own folder under the first free name.
 * `nameFor(copy)` gives the relative path for the 1st, 2nd, … try.
 *
 * The folder is asked for first, with no time limit: the first time, the
 * host asks the person for `dialog:open` in a native dialog, and a 30 s clock
 * running while they read it said "not saved" for a file that was then
 * written (verification of 2026-11-14). The writes themselves are bounded.
 */
export async function savePngInAppFolder(base64: string, nameFor: (copy: number) => string): Promise<SaveOutcome> {
  try {
    await sdk.invoke<{ folder: string }>('dialog.appFolder', {}, 0);
  } catch (err) {
    console.error('[pixel-fx] no app folder for the sheet', err);
    return { kind: 'refused', code: codeOf(err) };
  }
  for (let copy = 1; copy <= NAME_TRIES; copy++) {
    try {
      const res = await sdk.invoke<{ path: string; bytes: number }>('dialog.writeAppBytes', { rel: nameFor(copy), base64 }, WRITE_TIMEOUT_MS);
      return { kind: 'saved', path: res.path, bytes: res.bytes };
    } catch (err) {
      const code = codeOf(err);
      if (code === 'EXISTS') continue;
      console.error('[pixel-fx] sheet not saved', err);
      return { kind: 'refused', code };
    }
  }
  return { kind: 'refused', code: 'EXISTS' };
}

/**
 * The app's folder, asked with no time limit (the first time, the host asks
 * the person for `dialog:open`). Its path, or the refusal's code.
 */
export async function appFolder(): Promise<{ kind: 'ok'; folder: string } | { kind: 'refused'; code: string }> {
  try {
    const res = await sdk.invoke<{ folder: string }>('dialog.appFolder', {}, 0);
    return { kind: 'ok', folder: res.folder };
  } catch (err) {
    console.error('[pixel-fx] no app folder', err);
    return { kind: 'refused', code: codeOf(err) };
  }
}

/** Writes PNG bytes under one name only: `EXISTS` when it is taken, never a copy name. */
export async function writePngOnce(rel: string, base64: string): Promise<{ kind: 'saved' } | { kind: 'refused'; code: string }> {
  try {
    await sdk.invoke<{ path: string; bytes: number }>('dialog.writeAppBytes', { rel, base64 }, WRITE_TIMEOUT_MS);
    return { kind: 'saved' };
  } catch (err) {
    const code = codeOf(err);
    if (code !== 'EXISTS') console.error('[pixel-fx] sheet not saved', err);
    return { kind: 'refused', code };
  }
}

/** Shows a saved file selected in its folder, in the OS's file manager. */
export async function showInFolder(path: string): Promise<void> {
  const res = await sdk.invoke<{ success?: boolean; error?: string } | null>('dialog.openInOS', { filePath: path });
  if (res && res.success === false) throw new Error(res.error || 'OPEN_FAILED');
}

/** Opens a link in the person's browser (inside the OS), or a new tab outside it. */
export async function openLink(url: string): Promise<void> {
  if (!inHost()) {
    window.open(url, '_blank', 'noopener');
    return;
  }
  await sdk.invoke('shell.openExternal', { url });
}
