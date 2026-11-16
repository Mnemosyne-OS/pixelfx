/**
 * The export's doors: the app folder asked first (the permission question,
 * which the person answers in their own time), then the bytes, under the
 * first free name, never over an existing file.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NAME_TRIES, savePngInAppFolder, sdk, WRITE_TIMEOUT_MS } from './host';

afterEach(() => vi.restoreAllMocks());

/** Answers the SDK's calls from a table: a value resolves, an Error rejects. */
function answer(byAction: Record<string, (payload: { rel?: string }) => unknown>) {
  return vi.spyOn(sdk, 'invoke').mockImplementation(async (action: string, payload?: unknown) => {
    const r = byAction[action]?.((payload ?? {}) as { rel?: string });
    if (r instanceof Error) throw r;
    return r;
  });
}
const name = (copy: number) => `sheets/x${copy > 1 ? `-${copy}` : ''}.png`;

describe('savePngInAppFolder', () => {
  it('asks for the app folder first, with no time limit, then writes with one', async () => {
    const spy = answer({
      'dialog.appFolder': () => ({ folder: 'C:/home/Mnemosyne Apps/Pixel FX' }),
      'dialog.writeAppBytes': (p) => ({ path: `C:/home/Mnemosyne Apps/Pixel FX/${p.rel}`, bytes: 3 }),
    });
    const out = await savePngInAppFolder('AAAA', name);
    expect(out).toEqual({ kind: 'saved', path: 'C:/home/Mnemosyne Apps/Pixel FX/sheets/x.png', bytes: 3 });
    expect(spy.mock.calls[0]).toEqual(['dialog.appFolder', {}, 0]);
    expect(spy.mock.calls[1]).toEqual(['dialog.writeAppBytes', { rel: 'sheets/x.png', base64: 'AAAA' }, WRITE_TIMEOUT_MS]);
  });

  it('takes the next name when the file exists: never over it', async () => {
    const spy = answer({
      'dialog.appFolder': () => ({ folder: 'f' }),
      'dialog.writeAppBytes': (p) => (p.rel === 'sheets/x.png' ? new Error('EXISTS') : { path: p.rel, bytes: 3 }),
    });
    const out = await savePngInAppFolder('AAAA', name);
    expect(out).toEqual({ kind: 'saved', path: 'sheets/x-2.png', bytes: 3 });
    expect(spy.mock.calls.filter((c) => c[0] === 'dialog.writeAppBytes')).toHaveLength(2);
  });

  it('gives up after the last of its names, and says why', async () => {
    const spy = answer({ 'dialog.appFolder': () => ({ folder: 'f' }), 'dialog.writeAppBytes': () => new Error('EXISTS') });
    expect(await savePngInAppFolder('AAAA', name)).toEqual({ kind: 'refused', code: 'EXISTS' });
    expect(spy.mock.calls.filter((c) => c[0] === 'dialog.writeAppBytes')).toHaveLength(NAME_TRIES);
    expect(NAME_TRIES).toBe(20);
  });

  it('stops at the first other refusal', async () => {
    const spy = answer({ 'dialog.appFolder': () => ({ folder: 'f' }), 'dialog.writeAppBytes': () => new Error('TOO_LARGE') });
    expect(await savePngInAppFolder('AAAA', name)).toEqual({ kind: 'refused', code: 'TOO_LARGE' });
    expect(spy.mock.calls.filter((c) => c[0] === 'dialog.writeAppBytes')).toHaveLength(1);
  });

  it('writes nothing when there is no app folder or no permission', async () => {
    for (const refusal of ['NO_VAULT_ROOT', 'Unauthorized: This cartridge does not have the "dialog:open" permission.']) {
      const spy = answer({ 'dialog.appFolder': () => new Error(refusal), 'dialog.writeAppBytes': () => ({ path: 'p', bytes: 1 }) });
      expect(await savePngInAppFolder('AAAA', name)).toEqual({ kind: 'refused', code: refusal });
      expect(spy.mock.calls.some((c) => c[0] === 'dialog.writeAppBytes')).toBe(false);
      spy.mockRestore();
    }
  });
});
