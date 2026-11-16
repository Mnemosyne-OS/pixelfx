/**
 * FxTile — one effect of the gallery, playing while it is on screen.
 *
 * The player is made the first time the tile scrolls into view, joins the
 * shared clock while it stays there, and leaves it when it scrolls out. Under
 * reduced motion the tile shows a still frame and plays only while pointed at.
 * A tile made while everything is paused shows the same still frame: the
 * first frame of 22 effects is empty (measured, verification of 2026-11-14).
 */
import { memo, useCallback, useEffect, useRef } from 'react';
import type { FxEntry } from '../engine/catalogue';
import type { Clock } from '../engine/clock';
import { Player } from '../engine/player';
import type { Translate } from '../i18n/strings';
import type { TileSize } from '../state/prefs';
import { STILL_AT, TILE_ASPECT, WIDE_ASPECT } from './constants';
import { Star } from './icons';
import type { VisibilityHub } from './visibility';

export interface TileProps {
  entry: FxEntry;
  size: TileSize;
  clock: Clock;
  hub: VisibilityHub;
  lut: Uint8Array | null;
  flip: boolean;
  speed: number;
  paused: boolean;
  reduced: boolean;
  favorite: boolean;
  favReady: boolean;
  onToggleFavorite: (id: string, on: boolean) => void;
  onOpen: (id: string) => void;
  durationLabel: string;
  t: Translate;
}

/** One gallery tile: its effect, its name, its length and its star. */
export const FxTile = memo(function FxTile(props: TileProps) {
  const { entry, size, clock, hub, lut, flip, speed, paused, reduced, favorite, favReady, onToggleFavorite, onOpen, durationLabel, t } = props;
  const liRef = useRef<HTMLLIElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playerRef = useRef<Player | null>(null);
  const visibleRef = useRef(false);
  const hoverRef = useRef(false);
  // The settings of the latest render, read when the player is made later.
  const live = useRef({ lut, flip, speed, paused, reduced });
  live.current = { lut, flip, speed, paused, reduced };

  /** On the clock while seen (and, under reduced motion, while pointed at); off it otherwise. */
  const sync = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    if (visibleRef.current && (!live.current.reduced || hoverRef.current)) clock.add(p);
    else clock.remove(p);
  }, [clock]);

  useEffect(() => {
    const el = liRef.current;
    if (!el) return undefined;
    const off = hub.observe(el, (visible) => {
      visibleRef.current = visible;
      if (visible && !playerRef.current && canvasRef.current) {
        try {
          const s = live.current;
          const p = new Player(canvasRef.current, entry, entry.wide ? WIDE_ASPECT : TILE_ASPECT, entry.screen ? 1 : 1.25, { flip: s.flip, speed: s.speed, lut: s.lut });
          if (s.reduced || s.paused) p.seek(entry.meta.duration * STILL_AT);
          else p.render();
          playerRef.current = p;
        } catch (err) {
          console.error(`[pixel-fx] ${entry.id} could not start`, err);
        }
      }
      sync();
    });
    return () => {
      off();
      if (playerRef.current) clock.remove(playerRef.current);
    };
  }, [entry, hub, clock, sync]);

  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    p.setLut(lut);
    p.redraw();
  }, [lut]);

  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    p.setFlip(flip);
    p.redraw();
  }, [flip]);

  useEffect(() => {
    if (playerRef.current) playerRef.current.speed = speed;
  }, [speed]);

  useEffect(() => {
    playerRef.current?.fitRendering();
  }, [size]);

  useEffect(() => {
    sync();
  }, [reduced, sync]);

  const point = (on: boolean) => {
    hoverRef.current = on;
    if (live.current.reduced) sync();
  };

  return (
    <li ref={liRef} className={entry.wide ? 'tile wide' : 'tile'} onPointerEnter={() => point(true)} onPointerLeave={() => point(false)} onFocus={() => point(true)} onBlur={() => point(false)}>
      <button type="button" className="tile-open" aria-label={t('tile.open', { name: entry.meta.name })} onClick={() => onOpen(entry.id)}>
        <span className="stage"><canvas ref={canvasRef} /></span>
      </button>
      <div className="tile-meta">
        <span className="name" lang="en" title={entry.meta.name}>{entry.meta.name}</span>
        <span className="lab">{durationLabel}</span>
        <button
          type="button"
          className={`fav${favorite ? ' on' : ''}`}
          aria-pressed={favorite}
          disabled={!favReady}
          title={favReady ? t(favorite ? 'fav.remove' : 'fav.add') : t('fav.loading')}
          aria-label={t(favorite ? 'fav.remove' : 'fav.add')}
          onClick={() => onToggleFavorite(entry.id, !favorite)}
        >
          <Star filled={favorite} />
        </button>
      </div>
    </li>
  );
});
