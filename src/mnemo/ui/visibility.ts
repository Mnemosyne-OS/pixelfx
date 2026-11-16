/**
 * visibility.ts — one IntersectionObserver for every tile of the gallery.
 *
 * A tile plays while it is on screen (with a margin, so it is already moving
 * when it scrolls in) and stops when it leaves: 244 effects never run at once.
 */

export type VisibilityCallback = (visible: boolean) => void;

/** Tells each tile when it scrolls into view and out of it, through one shared observer. */
export class VisibilityHub {
  private readonly callbacks = new Map<Element, VisibilityCallback>();
  private readonly observer: IntersectionObserver | null;

  constructor(rootMargin = '200px') {
    this.observer = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver((entries) => {
          for (const e of entries) this.callbacks.get(e.target)?.(e.isIntersecting);
        }, { rootMargin })
      : null;
  }

  /** Calls `cb` each time `el` enters or leaves the view. Returns the unsubscribe. */
  observe(el: Element, cb: VisibilityCallback): () => void {
    this.callbacks.set(el, cb);
    if (this.observer) this.observer.observe(el);
    // Without the observer (an old engine, a test DOM) everything counts as seen.
    else cb(true);
    return () => {
      this.callbacks.delete(el);
      this.observer?.unobserve(el);
    };
  }

  dispose(): void {
    this.observer?.disconnect();
    this.callbacks.clear();
  }
}
