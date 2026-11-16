/**
 * favorites.ts — the effects the person kept, in the cartridge's durable state.
 *
 * Doc 73's doctrine (Pheme's shape): the frame's localStorage is the primary,
 * synchronous and always there; the host keeps a mirror (`state.get` /
 * `state.set`) that survives the frame's origin changing (dev server, then the
 * packaged `mnemo-plugin://` copy), which would otherwise look like a wipe.
 *
 * - Local wins. The mirror is read back only when this origin has nothing:
 *   that is a cartridge that just started somewhere else, and the screen says
 *   the favourites were restored.
 * - A change is an operation (add or remove one id). It is applied to the
 *   blob read fresh from the host, never by writing this frame's whole list:
 *   a frame that was open for an hour does not erase what another wrote.
 * - An operation the host did not take stays pending, in this frame's
 *   storage too, and goes with the next write (a change, Retry, the next
 *   load). Measured before (verification of 2026-11-14): a favourite kept
 *   "in this window only" vanished at the next successful change.
 * - Host writes go one at a time, in order.
 */

export const STATE_VERSION = 1;
const LOCAL_KEY = 'mnemo-pixel-fx.favorites';
const PENDING_KEY = 'mnemo-pixel-fx.favorites.pending';

/** One change: this id is now a favourite (on) or no longer (off). */
export interface FavoriteOp {
  id: string;
  on: boolean;
}

export interface FavoritesPorts {
  /** The ids kept on this origin, or null when this origin never stored any. */
  readLocal(): string[] | null;
  writeLocal(ids: string[]): void;
  /** The changes the host has not taken yet, oldest first. */
  readPending(): FavoriteOp[];
  writePending(ops: FavoriteOp[]): void;
  /** The cartridge's whole durable blob, or null (never stored, or unreadable). */
  hostGet(): Promise<Record<string, unknown> | null>;
  hostSet(state: Record<string, unknown>): Promise<void>;
}

export interface LoadResult {
  ids: string[];
  /** Read back from the host's mirror because this origin had nothing. */
  restored: boolean;
}

/** The favourite ids a blob holds, keeping only effects that exist. */
export function favoritesOf(state: Record<string, unknown> | null, known: ReadonlySet<string>): string[] | null {
  const list = state?.favorites;
  if (!Array.isArray(list)) return null;
  return [...new Set(list.filter((x): x is string => typeof x === 'string' && known.has(x)))];
}

/**
 * Every id the blob holds, known here or not. Written back as it is: a
 * favourite of an effect that a newer version added must survive an older
 * window (verification of 2026-11-14, P5).
 */
function allIdsOf(state: Record<string, unknown> | null): string[] | null {
  const list = state?.favorites;
  if (!Array.isArray(list)) return null;
  return [...new Set(list.filter((x): x is string => typeof x === 'string'))];
}

/** A list with one change applied. Applying the same change twice changes nothing. */
export function applyOp(list: readonly string[], op: FavoriteOp): string[] {
  return op.on ? [...new Set([...list, op.id])] : list.filter((x) => x !== op.id);
}

/** Keeps the favourites in step between this frame and the host's mirror. */
export class FavoritesStore {
  private readonly ports: FavoritesPorts;
  private readonly known: ReadonlySet<string>;
  private queue: Promise<unknown> = Promise.resolve();
  private pending: FavoriteOp[] = [];

  constructor(ports: FavoritesPorts, known: ReadonlySet<string>) {
    this.ports = ports;
    this.known = known;
  }

  /** Some change has not reached the host yet. */
  get unsynced(): boolean {
    return this.pending.length > 0;
  }

  /**
   * Local first; the mirror only when this origin is blank. A mirror with no
   * favourites is seeded from the local list, and changes left pending by an
   * earlier window are sent first.
   */
  async load(): Promise<LoadResult> {
    const local = this.ports.readLocal();
    this.pending = this.ports.readPending().filter((op) => this.known.has(op.id));
    if (local !== null) {
      const ids = local.filter((x) => this.known.has(x));
      await this.enqueue(async () => {
        const host = await this.ports.hostGet();
        if (this.pending.length) {
          await this.push(host, ids);
          return;
        }
        // A first run with this feature, or a mirror lost: seed it, never overwrite one.
        if (favoritesOf(host, this.known) === null && ids.length) {
          await this.ports.hostSet({ ...(host ?? {}), v: STATE_VERSION, favorites: ids });
        }
      });
      return { ids, restored: false };
    }
    const host = await this.ports.hostGet();
    const ids = favoritesOf(host, this.known) ?? [];
    this.ports.writeLocal(ids);
    return { ids, restored: ids.length > 0 };
  }

  /**
   * Adds or removes one id: locally at once, then on the mirror read fresh,
   * together with any change still pending. Resolves with the list both now
   * agree on; rejects when the host did not take it (the change stays pending).
   */
  set(id: string, on: boolean, current: readonly string[]): Promise<string[]> {
    const op = { id, on };
    const local = applyOp(current, op);
    this.ports.writeLocal(local);
    // Only the last change of an id counts: the list never grows past the gallery,
    // even outside the OS where nothing is ever sent.
    this.pending = [...this.pending.filter((p) => p.id !== id), op];
    this.ports.writePending(this.pending);
    return this.enqueue(async () => this.push(await this.ports.hostGet(), local));
  }

  /** Sends what is pending (Retry). Resolves with the list both now agree on. */
  flush(current: readonly string[]): Promise<string[]> {
    return this.enqueue(async () => this.push(await this.ports.hostGet(), [...current]));
  }

  /** Every pending change applied to the mirror (or to `fallback` when it has none), then written. */
  private async push(host: Record<string, unknown> | null, fallback: string[]): Promise<string[]> {
    const ops = this.pending.slice();
    let all = allIdsOf(host) ?? fallback;
    for (const op of ops) all = applyOp(all, op);
    await this.ports.hostSet({ ...(host ?? {}), v: STATE_VERSION, favorites: all });
    // Only what was sent leaves the queue: a change made meanwhile goes next.
    this.pending = this.pending.filter((op) => !ops.includes(op));
    this.ports.writePending(this.pending);
    const merged = all.filter((x) => this.known.has(x));
    this.ports.writeLocal(merged);
    return merged;
  }

  private enqueue<T>(job: () => Promise<T>): Promise<T> {
    const run = this.queue.then(job, job);
    // The queue goes on after a failure; the caller still gets the rejection through `run`.
    this.queue = run.catch(() => undefined);
    return run;
  }
}

/** The localStorage half of the ports. Every access is guarded: storage can be refused. */
export function localPorts(storage: Pick<Storage, 'getItem' | 'setItem'> | null): Pick<FavoritesPorts, 'readLocal' | 'writeLocal' | 'readPending' | 'writePending'> {
  const read = (key: string): unknown => {
    try {
      const raw = storage?.getItem(key);
      return raw == null ? null : JSON.parse(raw);
    } catch (err) {
      console.warn('[pixel-fx] favourites not read from this frame', err);
      return null;
    }
  };
  const write = (key: string, value: unknown) => {
    try {
      storage?.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.warn('[pixel-fx] favourites not written in this frame', err);
    }
  };
  return {
    readLocal() {
      const v = read(LOCAL_KEY);
      return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : null;
    },
    writeLocal: (ids) => write(LOCAL_KEY, ids),
    readPending() {
      const v = read(PENDING_KEY);
      return Array.isArray(v)
        ? v.filter((x): x is FavoriteOp => !!x && typeof x === 'object' && typeof (x as FavoriteOp).id === 'string' && typeof (x as FavoriteOp).on === 'boolean')
        : [];
    },
    writePending: (ops) => write(PENDING_KEY, ops),
  };
}
