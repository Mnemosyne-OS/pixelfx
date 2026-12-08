/**
 * The screen inside the OS: the host doors are faked (state, export), the
 * sheet's canvas work is stubbed (a test DOM has no PNG encoder), and a tile
 * is seen when the test says so. What is checked is the screen's rules: the
 * favourites, the export's settings, what moves and what stays still.
 */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const host = vi.hoisted(() => ({
  state: { favorites: ['water/drip'] } as Record<string, unknown> | null,
  failSet: false,
  hold: false,
  release: null as null | (() => void),
  saved: [] as string[],
  written: [] as string[],
  taken: new Set<string>(),
}));

vi.mock('./host', () => ({
  inHost: () => true,
  hostStatePorts: {
    hostGet: async () => {
      if (host.hold) await new Promise<void>((r) => { host.release = r; });
      return host.state ? structuredClone(host.state) : null;
    },
    hostSet: async (s: Record<string, unknown>) => {
      if (host.failSet) throw new Error('Host did not reply to "state.set" within 15s');
      host.state = structuredClone(s);
    },
  },
  savePngInAppFolder: vi.fn(async (_b64: string, nameFor: (copy: number) => string) => {
    host.saved.push(nameFor(1));
    return { kind: 'saved', path: `C:/home/Mnemosyne Apps/Pixel FX/${nameFor(1)}`, bytes: 3 };
  }),
  appFolder: vi.fn(async () => ({ kind: 'ok', folder: 'C:/home/Mnemosyne Apps/Pixel FX' })),
  writePngOnce: vi.fn(async (rel: string) => {
    if ([...host.taken].some((prefix) => rel.startsWith(prefix))) return { kind: 'refused', code: 'EXISTS' };
    host.written.push(rel);
    return { kind: 'saved' };
  }),
  showInFolder: vi.fn(async () => undefined),
  openLink: vi.fn(async () => undefined),
}));

vi.mock('./engine/sheet', async (importOriginal) => {
  const real = await importOriginal<typeof import('./engine/sheet')>();
  return {
    ...real,
    renderSheet: vi.fn((entry: { frames: number; meta: { size: [number, number] } }) => ({
      canvas: document.createElement('canvas'),
      layout: real.sheetLayout(entry.frames, entry.meta.size[0], entry.meta.size[1]),
    })),
    canvasToBase64Png: vi.fn(async () => 'AAAA'),
  };
});

import App from './App';
import { Clock } from './engine/clock';
import { Player } from './engine/player';
import { renderSheet } from './engine/sheet';
import { STILL_AT } from './ui/constants';

/** Sees the first `seen` tiles observed, and nothing else. */
let seen = 0;
class SomeObserver {
  private readonly cb: IntersectionObserverCallback;
  constructor(cb: IntersectionObserverCallback) { this.cb = cb; }
  observe(el: Element): void {
    if (seen <= 0) return;
    seen--;
    this.cb([{ target: el, isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
  }
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): IntersectionObserverEntry[] { return []; }
}

let reduced = false;
beforeAll(() => {
  window.IntersectionObserver = SomeObserver as unknown as typeof IntersectionObserver;
  window.matchMedia = ((q: string) => ({
    matches: reduced && q.includes('reduce'),
    media: q,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia;
  const ctx = {
    createImageData: (w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: () => undefined,
    clearRect: () => undefined,
    fillRect: () => undefined,
    getImageData: () => ({ data: new Uint8ClampedArray(4) }),
    fillStyle: '',
  };
  HTMLCanvasElement.prototype.getContext = (() => ctx) as unknown as HTMLCanvasElement['getContext'];
});

beforeEach(() => {
  seen = 0;
  reduced = false;
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.mocked(renderSheet).mockClear();
  Object.assign(host, { hold: false, failSet: false, state: { favorites: ['water/drip'] }, release: null, saved: [], written: [], taken: new Set() });
});

const tiles = () => document.querySelectorAll('.fx-grid .tile');
const star = (name: string) => within(screen.getByRole('button', { name: `Open ${name}` }).closest('li')!).getByRole('button', { name: /favourites/ });

describe('favourites inside the OS', () => {
  it('shows this frame\'s favourites at once, before the host answers', async () => {
    localStorage.setItem('mnemo-pixel-fx.favorites', JSON.stringify(['water/drip', 'fire/torch']));
    localStorage.setItem('mnemo-pixel-fx.prefs', JSON.stringify({ filter: 'favorites' }));
    host.hold = true;
    await act(async () => { render(<App />); });
    expect(tiles()).toHaveLength(2);
    expect(screen.queryByText(/No favourite yet/)).toBeNull();
    await act(async () => { host.release?.(); });
    expect(tiles()).toHaveLength(2);
  });

  it('keeps a favourite the host refused, says so, and Retry sends it and clears the warning', async () => {
    localStorage.setItem('mnemo-pixel-fx.favorites', JSON.stringify(['water/drip']));
    await act(async () => { render(<App />); });
    host.failSet = true;
    await act(async () => { fireEvent.click(star('Torch')); });
    expect(screen.getByRole('alert')).toHaveTextContent('Favourites kept in this window only');
    host.failSet = false;
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Retry' })); });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(host.state?.favorites).toEqual(['water/drip', 'fire/torch']);
    await act(async () => { fireEvent.click(star('Confetti')); });
    expect(JSON.parse(localStorage.getItem('mnemo-pixel-fx.favorites')!)).toEqual(['water/drip', 'fire/torch', 'ui/confetti']);
  });

  it('clears the warning when a later change gets everything through', async () => {
    localStorage.setItem('mnemo-pixel-fx.favorites', JSON.stringify(['water/drip']));
    await act(async () => { render(<App />); });
    host.failSet = true;
    await act(async () => { fireEvent.click(star('Torch')); });
    expect(screen.getByRole('alert')).toBeInTheDocument();
    host.failSet = false;
    await act(async () => { fireEvent.click(star('Confetti')); });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(host.state?.favorites).toEqual(['water/drip', 'fire/torch', 'ui/confetti']);
  });
});

describe('the export', () => {
  it('saves the sheet in the mirror and the colours on screen', async () => {
    await act(async () => { render(<App />); });
    const bar = document.querySelector('.pfx-bar') as HTMLElement;
    fireEvent.click(within(bar).getByRole('button', { name: 'Mirror' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open Torch' }));
    const view = screen.getByRole('dialog', { name: 'Torch' });
    await act(async () => { fireEvent.click(within(view).getByRole('button', { name: /PNG sheet/ })); });
    const [entry, opts] = vi.mocked(renderSheet).mock.calls[0]!;
    expect(entry.id).toBe('fire/torch');
    expect(opts.flip).toBe(true);
    expect(opts.lut).toBeInstanceOf(Uint8Array);
    expect(host.saved[0]).toMatch(/^sheets\/fire-torch_.*_accent_mirrored\.png$/);
    expect(within(view).getByRole('status')).toHaveTextContent('Sheet saved');
    expect(within(view).getByRole('button', { name: 'Show in folder' })).toBeInTheDocument();

    fireEvent.click(within(view).getByRole('button', { name: 'The effect\'s own colours' }));
    await act(async () => { fireEvent.click(within(view).getByRole('button', { name: /PNG sheet/ })); });
    expect(vi.mocked(renderSheet).mock.calls[1]![1].lut).toBeNull();
  });
});

describe('what moves', () => {
  it('moves only the full view\'s effect while it is open', async () => {
    const solo = vi.spyOn(Clock.prototype, 'setSolo');
    await act(async () => { render(<App />); });
    fireEvent.click(screen.getByRole('button', { name: 'Open Torch' }));
    expect(solo).toHaveBeenLastCalledWith(expect.any(Player));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(solo).toHaveBeenLastCalledWith(null);
  });

  it('draws a tile made during the pause on its still frame, never on its empty first one', async () => {
    localStorage.setItem('mnemo-pixel-fx.prefs', JSON.stringify({ paused: true, filter: 'transitions' }));
    const seek = vi.spyOn(Player.prototype, 'seek');
    seen = 1;
    await act(async () => { render(<App />); });
    expect(seek).toHaveBeenCalledTimes(1);
    expect(seek.mock.calls[0]![0]).toBeCloseTo(0.4 * (seek.mock.contexts[0] as Player).entry.meta.duration, 5);
    expect(STILL_AT).toBe(0.4);
  });

  it('under reduced motion, plays a tile only while it is pointed at', async () => {
    reduced = true;
    const add = vi.spyOn(Clock.prototype, 'add');
    seen = 1;
    await act(async () => { render(<App />); });
    expect(add).not.toHaveBeenCalled();
    fireEvent.pointerEnter(tiles()[0]!);
    expect(add).toHaveBeenCalledTimes(1);
  });

  it('plays a seen tile at once without reduced motion', async () => {
    const add = vi.spyOn(Clock.prototype, 'add');
    seen = 1;
    await act(async () => { render(<App />); });
    // Adding is idempotent (a set): what counts is that the seen tile's player is on the clock.
    expect(add).toHaveBeenCalledWith(expect.any(Player));
    expect(new Set(add.mock.calls.map((c) => c[0])).size).toBe(1);
  });

  it('under reduced motion, opens an effect on its still frame and plays it on Play', async () => {
    reduced = true;
    const seek = vi.spyOn(Player.prototype, 'seek');
    await act(async () => { render(<App />); });
    fireEvent.click(screen.getByRole('button', { name: 'Open Torch' }));
    const view = screen.getByRole('dialog', { name: 'Torch' });
    expect(seek).toHaveBeenCalledTimes(1);
    const player = seek.mock.contexts[0] as Player;
    expect(player.playing).toBe(false);
    fireEvent.click(within(view).getByRole('button', { name: 'Play' }));
    expect(player.playing).toBe(true);
  });

  it('stops the gallery under the credits', async () => {
    const pause = vi.spyOn(Clock.prototype, 'setPaused');
    await act(async () => { render(<App />); });
    fireEvent.click(screen.getByRole('button', { name: 'Credits and licence' }));
    expect(pause).toHaveBeenLastCalledWith(true);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(pause).toHaveBeenLastCalledWith(false);
  });
});

describe('saving every effect shown, for the other apps', () => {
  it('saves one sheet per effect of the filter, under the full view’s names, and keeps the ones already there', async () => {
    localStorage.setItem('mnemo-pixel-fx.prefs', JSON.stringify({ filter: 'favorites', flip: true }));
    localStorage.setItem('mnemo-pixel-fx.favorites', JSON.stringify(['water/drip', 'fire/torch']));
    host.state = { favorites: ['water/drip', 'fire/torch'] };
    await act(async () => { render(<App />); });
    expect(tiles()).toHaveLength(2);
    host.taken.add('sheets/fire-torch_');
    const button = screen.getByRole('button', { name: /Save the 2 effects shown/ });
    expect(button.textContent).toBe('');
    await act(async () => { fireEvent.click(button); });
    await screen.findByText(/1 sheets saved · 1 already there · 0 skipped/);
    expect(host.written).toHaveLength(1);
    expect(host.written[0]).toMatch(/^sheets\/water-drip_.*_mirrored\.png$/);
    // Never a copy name: running it again changes nothing
    expect(host.written[0]).not.toMatch(/-2\.png$/);
  });
});
