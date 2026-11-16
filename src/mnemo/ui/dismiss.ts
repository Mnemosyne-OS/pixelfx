/**
 * dismiss.ts — how a full view closes (style-cartouche §5): a click anywhere
 * that is not a control, or Escape. Shared by the effect view and the credits.
 */
import { useEffect, type MouseEvent } from 'react';

/** Keeps a click inside a control from reaching the view, which closes on any other click. */
export const keep = (e: MouseEvent): void => e.stopPropagation();

/** Calls `onClose` on Escape while the view is mounted. */
export function useEscape(onClose: () => void): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
}
