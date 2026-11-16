// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { DEFAULT_PREFS, loadPrefs, parsePrefs, savePrefs } from './prefs';

describe('prefs', () => {
  it('starts from the defaults: medium tiles, the accent, normal speed, playing', () => {
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(DEFAULT_PREFS).toMatchObject({ size: 'm', palette: 'accent', speed: 1, flip: false, paused: false, filter: 'all' });
  });

  it('keeps each good field when another is bad', () => {
    const p = parsePrefs(JSON.stringify({ size: 'xl', palette: 'warning', speed: 3, flip: true, paused: 'yes', filter: 'fire' }));
    expect(p).toEqual({ ...DEFAULT_PREFS, palette: 'warning', flip: true, filter: 'fire' });
  });

  it('falls back to the defaults on unreadable text or a refused storage', () => {
    expect(parsePrefs('{not json')).toEqual(DEFAULT_PREFS);
    expect(loadPrefs({ getItem: () => { throw new Error('denied'); } })).toEqual(DEFAULT_PREFS);
    expect(() => savePrefs({ setItem: () => { throw new Error('denied'); } }, DEFAULT_PREFS)).not.toThrow();
  });

  it('reads back what it saved', () => {
    let stored: string | null = null;
    const storage = { getItem: () => stored, setItem: (_k: string, v: string) => { stored = v; } };
    savePrefs(storage, { ...DEFAULT_PREFS, size: 's', palette: 'original', speed: 0.25 });
    expect(loadPrefs(storage)).toMatchObject({ size: 's', palette: 'original', speed: 0.25 });
  });
});
