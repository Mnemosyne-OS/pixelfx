/**
 * The whole screen mounted in a test DOM, outside the OS (no host): the
 * gallery, the filters, the search, the full view, the favourites, the
 * credits. The DOM has no 2D canvas, so a minimal one stands in: the effect
 * of the full view really runs and composites, only the pixels go nowhere.
 * The grid's tiles never scroll into view here (an observer that sees
 * nothing): 244 players at once is what effects.test.ts covers, not this.
 */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import App from './App';

class BlindObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): IntersectionObserverEntry[] { return []; }
}

beforeAll(() => {
  window.IntersectionObserver = BlindObserver as unknown as typeof IntersectionObserver;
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

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const tiles = () => document.querySelectorAll('.fx-grid .tile');

describe('App', () => {
  it('shows the 244 effects, with a tile per category and All and Favourites first', async () => {
    await act(async () => { render(<App />); });
    expect(screen.getByRole('heading', { name: 'Pixel FX' })).toBeInTheDocument();
    expect(screen.getByText('244 effects')).toBeInTheDocument();
    expect(tiles()).toHaveLength(244);
    const filters = within(screen.getByRole('navigation', { name: 'Category' })).getAllByRole('button');
    expect(filters).toHaveLength(23);
    expect(filters[0]).toHaveTextContent('All244');
    expect(filters[1]).toHaveTextContent('Favourites0');
  });

  it('filters by category and by words', async () => {
    await act(async () => { render(<App />); });
    fireEvent.click(screen.getByRole('button', { name: /^Fire\s*12$/ }));
    expect(tiles()).toHaveLength(12);
    fireEvent.click(screen.getByRole('button', { name: /^All\s*244$/ }));
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'frost nova' } });
    expect(screen.getByRole('button', { name: 'Open Frost nova' })).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzzz' } });
    expect(screen.getByText('No effect matches')).toBeInTheDocument();
  });

  it('opens one effect full screen and closes it on a click anywhere or Escape', async () => {
    await act(async () => { render(<App />); });
    fireEvent.click(screen.getByRole('button', { name: 'Open Torch' }));
    const view = screen.getByRole('dialog', { name: 'Torch' });
    expect(within(view).getByRole('button', { name: /PNG sheet/ })).toBeInTheDocument();
    // A control keeps its click: the view stays open.
    fireEvent.click(within(view).getByRole('button', { name: 'Play again from the start' }));
    expect(screen.getByRole('dialog', { name: 'Torch' })).toBeInTheDocument();
    // Anywhere else closes it, the effect included.
    fireEvent.click(view.querySelector('.full-stage canvas')!);
    expect(screen.queryByRole('dialog', { name: 'Torch' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Open Torch' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Torch' })).toBeNull();
  });

  it('keeps a favourite in this frame when there is no host, and lists it under Favourites', async () => {
    await act(async () => { render(<App />); });
    const torch = screen.getByRole('button', { name: 'Open Torch' }).closest('li')!;
    await act(async () => { fireEvent.click(within(torch).getByRole('button', { name: 'Keep in favourites' })); });
    fireEvent.click(screen.getByRole('button', { name: /^Favourites\s*1$/ }));
    expect(tiles()).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem('mnemo-pixel-fx.favorites')!)).toEqual(['fire/torch']);
  });

  it('switches to the effect\'s own colours and remembers it', async () => {
    await act(async () => { render(<App />); });
    const bar = document.querySelector('.pfx-bar') as HTMLElement;
    fireEvent.click(within(bar).getByRole('button', { name: 'The effect\'s own colours' }));
    expect(document.querySelector('.pfx-root')).toHaveClass('palette-original');
    expect(JSON.parse(localStorage.getItem('mnemo-pixel-fx.prefs')!).palette).toBe('original');
  });

  it('shows the credits with the MIT notice whole', async () => {
    await act(async () => { render(<App />); });
    fireEvent.click(screen.getByRole('button', { name: 'Credits and licence' }));
    const credits = screen.getByRole('dialog', { name: 'Credits' });
    expect(within(credits).getByText(/pixelfx, by Patch/)).toBeInTheDocument();
    expect(credits.querySelector('.licence-text')?.textContent).toContain('Copyright (c) 2026 Hugo Duprez');
    expect(within(credits).getByText(/Hugo Duprez · 203 files/)).toBeInTheDocument();
    fireEvent.click(credits.querySelector('.licence-text')!);
    expect(screen.getByRole('dialog', { name: 'Credits' })).toBeInTheDocument();
    fireEvent.click(credits);
    expect(screen.queryByRole('dialog', { name: 'Credits' })).toBeNull();
  });
});
