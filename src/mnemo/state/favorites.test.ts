// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { FavoritesStore, localPorts, STATE_VERSION, type FavoriteOp, type FavoritesPorts } from './favorites';

const KNOWN = new Set(['fire/torch', 'ui/confetti', 'ice/frost-nova', 'water/drip']);

/** A host mirror and a frame's localStorage, in memory. Two frames can share one host. */
function world(initial: { host?: Record<string, unknown> | null } = {}) {
  const host = { state: initial.host ?? null, sets: 0, fail: false };
  const frame = (local: string[] | null, pendingAtStart: FavoriteOp[] = []): FavoritesPorts & { local: () => string[] | null; pending: () => FavoriteOp[] } => {
    let mine = local;
    let pending = pendingAtStart;
    return {
      readLocal: () => mine,
      writeLocal: (ids) => { mine = ids; },
      readPending: () => pending,
      writePending: (ops) => { pending = ops.slice(); },
      hostGet: async () => {
        if (host.fail) throw new Error('host down');
        return host.state ? structuredClone(host.state) : null;
      },
      hostSet: async (s) => {
        if (host.fail) throw new Error('host down');
        host.sets++;
        host.state = structuredClone(s);
      },
      local: () => mine,
      pending: () => pending,
    };
  };
  return { host, frame };
}

describe('FavoritesStore.load', () => {
  it('lets the local copy win, and never overwrites a mirror that has favourites', async () => {
    const w = world({ host: { favorites: ['water/drip'], other: 1 } });
    const res = await new FavoritesStore(w.frame(['fire/torch']), KNOWN).load();
    expect(res).toEqual({ ids: ['fire/torch'], restored: false });
    expect(w.host.state).toEqual({ favorites: ['water/drip'], other: 1 });
  });

  it('seeds an empty mirror from the local copy, keeping its other keys', async () => {
    const w = world({ host: { other: 1 } });
    await new FavoritesStore(w.frame(['fire/torch']), KNOWN).load();
    expect(w.host.state).toEqual({ other: 1, v: STATE_VERSION, favorites: ['fire/torch'] });
  });

  it('restores from the mirror when this origin is blank, and says so', async () => {
    const w = world({ host: { favorites: ['ui/confetti', 'gone/away', 42] } });
    const f = w.frame(null);
    const res = await new FavoritesStore(f, KNOWN).load();
    expect(res).toEqual({ ids: ['ui/confetti'], restored: true });
    expect(f.local()).toEqual(['ui/confetti']);
  });

  it('starts empty and quiet when nothing was ever stored', async () => {
    const res = await new FavoritesStore(world().frame(null), KNOWN).load();
    expect(res).toEqual({ ids: [], restored: false });
  });

  it('drops ids of effects that no longer exist', async () => {
    const res = await new FavoritesStore(world().frame(['fire/torch', 'old/effect']), KNOWN).load();
    expect(res.ids).toEqual(['fire/torch']);
  });

  it('sends a change an earlier window could not, before anything else', async () => {
    const w = world({ host: { favorites: ['water/drip'] } });
    const f = w.frame(['water/drip', 'fire/torch'], [{ id: 'fire/torch', on: true }]);
    const store = new FavoritesStore(f, KNOWN);
    await store.load();
    expect(w.host.state?.favorites).toEqual(['water/drip', 'fire/torch']);
    expect(f.pending()).toEqual([]);
    expect(store.unsynced).toBe(false);
  });
});

describe('FavoritesStore.set', () => {
  it('applies one change to the mirror read fresh: another frame\'s favourite survives', async () => {
    const w = world({ host: { favorites: ['fire/torch'] } });
    const stale = new FavoritesStore(w.frame(['fire/torch']), KNOWN);
    const other = new FavoritesStore(w.frame(['fire/torch']), KNOWN);
    await other.set('ui/confetti', true, ['fire/torch']);
    // The stale frame never saw confetti; it adds frost nova from its old list.
    const merged = await stale.set('ice/frost-nova', true, ['fire/torch']);
    expect(merged).toEqual(['fire/torch', 'ui/confetti', 'ice/frost-nova']);
    expect(w.host.state?.favorites).toEqual(merged);
  });

  it('removes one id and keeps the rest of the blob', async () => {
    const w = world({ host: { favorites: ['fire/torch', 'water/drip'], other: 'kept' } });
    const merged = await new FavoritesStore(w.frame(['fire/torch', 'water/drip']), KNOWN).set('fire/torch', false, ['fire/torch', 'water/drip']);
    expect(merged).toEqual(['water/drip']);
    expect(w.host.state).toEqual({ favorites: ['water/drip'], other: 'kept', v: STATE_VERSION });
  });

  it('applies quick changes in order, none lost', async () => {
    const w = world();
    const store = new FavoritesStore(w.frame([]), KNOWN);
    await Promise.all([store.set('fire/torch', true, []), store.set('ui/confetti', true, []), store.set('fire/torch', false, [])]);
    expect(w.host.state?.favorites).toEqual(['ui/confetti']);
  });

  it('keeps a favourite the host refused, and sends it with the next change (P1)', async () => {
    const w = world({ host: { favorites: ['water/drip'] } });
    const f = w.frame(['water/drip']);
    const store = new FavoritesStore(f, KNOWN);
    w.host.fail = true;
    await expect(store.set('fire/torch', true, ['water/drip'])).rejects.toThrow('host down');
    expect(f.local()).toEqual(['water/drip', 'fire/torch']);
    expect(store.unsynced).toBe(true);
    w.host.fail = false;
    const merged = await store.set('ui/confetti', true, ['water/drip', 'fire/torch']);
    expect(merged).toEqual(['water/drip', 'fire/torch', 'ui/confetti']);
    expect(w.host.state?.favorites).toEqual(merged);
    expect(store.unsynced).toBe(false);
  });

  it('sends what is pending on Retry, and only then says it is synced (P2)', async () => {
    const w = world({ host: { favorites: ['water/drip'] } });
    const store = new FavoritesStore(w.frame(['water/drip']), KNOWN);
    w.host.fail = true;
    await expect(store.set('fire/torch', true, ['water/drip'])).rejects.toThrow();
    await expect(store.flush(['water/drip', 'fire/torch'])).rejects.toThrow();
    expect(store.unsynced).toBe(true);
    w.host.fail = false;
    await expect(store.flush(['water/drip', 'fire/torch'])).resolves.toEqual(['water/drip', 'fire/torch']);
    expect(w.host.state?.favorites).toEqual(['water/drip', 'fire/torch']);
    expect(store.unsynced).toBe(false);
  });

  it('does not bring back a removal the host refused (P3)', async () => {
    const w = world({ host: { favorites: ['water/drip', 'fire/torch'] } });
    const store = new FavoritesStore(w.frame(['water/drip', 'fire/torch']), KNOWN);
    w.host.fail = true;
    await expect(store.set('fire/torch', false, ['water/drip', 'fire/torch'])).rejects.toThrow();
    w.host.fail = false;
    const merged = await store.set('ui/confetti', true, ['water/drip']);
    expect(merged).toEqual(['water/drip', 'ui/confetti']);
  });

  it('keeps in the mirror the favourites of effects this version does not know (P5)', async () => {
    const w = world({ host: { favorites: ['water/drip', 'new/effect-of-next-version'] } });
    const merged = await new FavoritesStore(w.frame(['water/drip']), KNOWN).set('fire/torch', true, ['water/drip']);
    expect(w.host.state?.favorites).toEqual(['water/drip', 'new/effect-of-next-version', 'fire/torch']);
    expect(merged).toEqual(['water/drip', 'fire/torch']);
  });

  it('keeps only the last change of each effect pending (the list stays as short as the gallery)', async () => {
    const w = world();
    const f = w.frame([]);
    const store = new FavoritesStore(f, KNOWN);
    w.host.fail = true;
    for (let i = 0; i < 6; i++) await expect(store.set('fire/torch', i % 2 === 0, [])).rejects.toThrow();
    expect(f.pending()).toEqual([{ id: 'fire/torch', on: false }]);
  });
});

describe('localPorts', () => {
  it('reads null for a frame that never stored, keeps what is pending, and survives a refused storage', () => {
    const mem = new Map<string, string>();
    const p = localPorts({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v) });
    expect(p.readLocal()).toBeNull();
    expect(p.readPending()).toEqual([]);
    p.writeLocal(['fire/torch']);
    p.writePending([{ id: 'fire/torch', on: true }]);
    expect(p.readLocal()).toEqual(['fire/torch']);
    expect(p.readPending()).toEqual([{ id: 'fire/torch', on: true }]);
    const refused = localPorts({ getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } });
    expect(refused.readLocal()).toBeNull();
    expect(refused.readPending()).toEqual([]);
    expect(() => refused.writeLocal(['x'])).not.toThrow();
  });
});
