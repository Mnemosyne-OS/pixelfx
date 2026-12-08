// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { exportAll, stopsTheRun, type BulkDeps } from './bulkExport';
import type { FxEntry } from './catalogue';

const entry = (id: string) => ({ id }) as unknown as FxEntry;
const layout = { n: 1, cols: 1, rows: 1, w: 1, h: 1 };

type Answer = { kind: 'saved' } | { kind: 'refused'; code: string } | 'throw';

function deps(answers: Record<string, Answer>): BulkDeps & { written: string[] } {
  const written: string[] = [];
  return {
    written,
    render: (e) => {
      if (answers[e.id] === 'throw') throw new Error('effect crashed');
      return { canvas: {} as HTMLCanvasElement, layout };
    },
    encode: async () => 'AAAA',
    nameOf: (e) => `sheets/${e.id}.png`,
    write: async (rel) => {
      written.push(rel);
      const a = answers[rel.slice('sheets/'.length, -'.png'.length)];
      return a && a !== 'throw' ? a : { kind: 'saved' };
    },
    pause: async () => {},
  };
}

describe('exportAll', () => {
  it('saves each effect once, keeps the names already there, skips the sheet that cannot be made', async () => {
    const d = deps({ b: { kind: 'refused', code: 'EXISTS' }, c: { kind: 'refused', code: 'TOO_LARGE' }, d: 'throw' });
    const seen: number[] = [];
    const res = await exportAll(['a', 'b', 'c', 'd', 'e'].map(entry), d, (p) => seen.push(p.done));
    expect(res).toEqual({ done: 5, total: 5, saved: 2, kept: 1, skipped: 2, cancelled: false });
    expect(d.written).toEqual(['sheets/a.png', 'sheets/b.png', 'sheets/c.png', 'sheets/e.png']);
    expect(seen).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('stops at a refusal that every other sheet would meet too', async () => {
    const d = deps({ b: { kind: 'refused', code: 'Unauthorized: dialog:open' } });
    const res = await exportAll(['a', 'b', 'c'].map(entry), d, () => {});
    expect(res.stoppedBy).toBe('Unauthorized: dialog:open');
    expect(res.saved).toBe(1);
    expect(d.written).toEqual(['sheets/a.png', 'sheets/b.png']);
    expect(stopsTheRun('TOO_LARGE')).toBe(false);
    expect(stopsTheRun('Host did not reply to "dialog.writeAppBytes" within 30s')).toBe(true);
  });

  it('stops between two sheets when asked', async () => {
    const ctrl = new AbortController();
    const d = deps({});
    const write = d.write;
    d.write = vi.fn(async (rel: string, b64: string) => {
      ctrl.abort();
      return write(rel, b64);
    });
    const res = await exportAll(['a', 'b', 'c'].map(entry), d, () => {}, ctrl.signal);
    expect(res).toMatchObject({ cancelled: true, saved: 1, done: 1 });
  });
});
