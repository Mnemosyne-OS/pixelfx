/**
 * FullView — one effect, full screen (style-cartouche §5).
 *
 * The control bar sits at the top, centred; the ✕ in the top right corner; a
 * click anywhere else closes, the effect included. Only the controls keep
 * their click. While it is open, only this effect moves (the clock's solo).
 * Paused, or under reduced motion, it opens on a still frame and plays when
 * the person presses Play (§7: nothing moves that was not asked to).
 *
 * Export: every frame of one play on a transparent PNG, in the colours and
 * the mirror on screen, saved in the folder the OS gives the app
 * (`dialog.writeAppBytes`, never over an existing file). Outside the OS, a
 * browser download.
 */
import { useEffect, useRef, useState } from 'react';
import type { FxEntry } from '../engine/catalogue';
import type { Clock } from '../engine/clock';
import { Player } from '../engine/player';
import { canvasToBase64Png, renderSheet, sheetFileName, type SheetLayout } from '../engine/sheet';
import type { PaletteKey, ThemeRole } from '../engine/themeRamp';
import { inHost, savePngInAppFolder, showInFolder } from '../host';
import { exportRefusal, type Key, type Translate } from '../i18n/strings';
import { STILL_AT } from './constants';
import { MirrorToggle, PaletteControl, SpeedControl } from './controls';
import { keep, useEscape } from './dismiss';
import { Close, Download, Pause, Person, Play, Restart, Star } from './icons';

type ExportState =
  | { kind: 'idle' }
  | { kind: 'busy' }
  | { kind: 'saved'; layout: SheetLayout; path: string; openError?: string }
  | { kind: 'downloaded'; layout: SheetLayout }
  | { kind: 'failed'; message: string };

export interface FullViewProps {
  entry: FxEntry;
  clock: Clock;
  lut: Uint8Array | null;
  palette: PaletteKey;
  swatches: Record<ThemeRole, string[]>;
  flip: boolean;
  speed: number;
  paused: boolean;
  reduced: boolean;
  favorite: boolean;
  favReady: boolean;
  categoryName: string;
  seconds: (s: number) => string;
  onToggleFavorite: (id: string, on: boolean) => void;
  onPalette: (k: PaletteKey) => void;
  onSpeed: (s: number) => void;
  onFlip: () => void;
  onPaused: (paused: boolean) => void;
  onClose: () => void;
  t: Translate;
}

/** One effect, full screen: its controls, its facts and the PNG sheet export. */
export function FullView(props: FullViewProps) {
  const { entry, clock, lut, palette, swatches, flip, speed, paused, reduced, favorite, favReady, categoryName, seconds, onClose, t } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const playerRef = useRef<Player | null>(null);
  const [actor, setActor] = useState(true);
  // Under reduced motion the view waits for Play, once.
  const [still, setStill] = useState(reduced);
  const [exp, setExp] = useState<ExportState>({ kind: 'idle' });
  const [startError, setStartError] = useState<string | null>(null);
  const resting = paused || still;
  const restingRef = useRef(resting);
  restingRef.current = resting;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    let p: Player;
    try {
      p = new Player(canvas, entry, entry.screen ? 16 / 9 : 16 / 10, entry.screen ? 1 : 1.6, { flip, speed, lut, playing: !restingRef.current });
    } catch (err) {
      console.error(`[pixel-fx] ${entry.id} could not start in the full view`, err);
      setStartError(String(err instanceof Error ? err.message : err));
      return undefined;
    }
    // At rest it shows a frame with something in it: the first one is empty for some effects.
    if (restingRef.current) p.seek(entry.meta.duration * STILL_AT);
    else p.render();
    playerRef.current = p;
    clock.setSolo(p);
    closeRef.current?.focus();
    return () => {
      clock.setSolo(null);
      playerRef.current = null;
    };
    // Made once per effect on purpose: the settings it starts with are then
    // followed by the effects below, without starting the effect again.
  }, [entry, clock]);

  useEffect(() => {
    if (playerRef.current) playerRef.current.playing = !resting;
  }, [resting]);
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
    const p = playerRef.current;
    if (!p) return;
    p.setActor(actor);
    p.redraw();
  }, [actor]);

  // A new look or a new mirror is a new sheet: the old message would be wrong.
  useEffect(() => setExp({ kind: 'idle' }), [lut, flip, entry]);

  useEscape(onClose);

  const play = () => {
    setStill(false);
    if (paused) props.onPaused(false);
  };
  const togglePlay = () => (resting ? play() : props.onPaused(true));

  /** From the start, playing: the button says "play again". */
  const restart = () => {
    const p = playerRef.current;
    if (!p) return;
    play();
    p.restart();
    p.redraw();
  };

  const exportSheet = async () => {
    setExp({ kind: 'busy' });
    try {
      const { canvas, layout } = renderSheet(entry, { flip, lut });
      if (!inHost()) {
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = sheetFileName(entry, layout, palette, flip).split('/').pop() ?? 'sheet.png';
        a.click();
        setExp({ kind: 'downloaded', layout });
        return;
      }
      const base64 = await canvasToBase64Png(canvas);
      const out = await savePngInAppFolder(base64, (copy) => sheetFileName(entry, layout, palette, flip, copy));
      if (out.kind === 'saved') setExp({ kind: 'saved', layout, path: out.path });
      else setExp({ kind: 'failed', message: exportRefusal(t, out.code) });
    } catch (err) {
      console.error(`[pixel-fx] ${entry.id} sheet not exported`, err);
      setExp({ kind: 'failed', message: t('export.failed', { error: err instanceof Error ? err.message : String(err) }) });
    }
  };

  const reveal = async (path: string) => {
    try {
      await showInFolder(path);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[pixel-fx] sheet not shown in its folder', err);
      setExp((s) => (s.kind === 'saved' ? { ...s, openError: message } : s));
    }
  };

  const m = entry.meta;
  const facts = t('view.facts', { seconds: seconds(m.duration), frames: entry.frames, fps: m.fps, w: m.size[0], h: m.size[1] });

  return (
    <div className="pfx-full" role="dialog" aria-modal="true" aria-label={m.name} onClick={onClose}>
      <div className="full-bar" onClick={keep}>
        <button type="button" className="icon-btn" title={t(resting ? 'view.play' : 'view.pause')} aria-label={t(resting ? 'view.play' : 'view.pause')} onClick={togglePlay}>
          {resting ? <Play /> : <Pause />}
        </button>
        <button type="button" className="icon-btn" title={t('view.restart')} aria-label={t('view.restart')} onClick={restart}>
          <Restart />
        </button>
        <MirrorToggle on={flip} onToggle={props.onFlip} t={t} />
        {entry.hasActor && (
          <button type="button" className={`icon-btn${actor ? ' chosen' : ''}`} aria-pressed={actor} title={t('view.actor')} aria-label={t('view.actor')} onClick={() => setActor((a) => !a)}>
            <Person />
          </button>
        )}
        <SpeedControl value={speed} onChange={props.onSpeed} t={t} />
        <PaletteControl value={palette} onChange={props.onPalette} swatches={swatches} t={t} />
        <button
          type="button"
          className={`icon-btn fav${favorite ? ' on' : ''}`}
          aria-pressed={favorite}
          disabled={!favReady}
          title={t(favorite ? 'fav.remove' : 'fav.add')}
          aria-label={t(favorite ? 'fav.remove' : 'fav.add')}
          onClick={() => props.onToggleFavorite(entry.id, !favorite)}
        >
          <Star filled={favorite} />
        </button>
        <button type="button" className="primary" title={t('export.title')} disabled={exp.kind === 'busy'} onClick={() => void exportSheet()}>
          <Download />
          {exp.kind === 'busy' ? t('export.busy') : t('export.button')}
        </button>
      </div>

      <button ref={closeRef} type="button" className="icon-btn full-close" title={t('view.close')} aria-label={t('view.close')} onClick={onClose}>
        <Close />
      </button>

      <div className="full-stage">
        <canvas ref={canvasRef} />
      </div>

      <div className="full-info">
        <h2 lang="en">{m.name}</h2>
        <p className="lab">
          {[categoryName, t((m.loop ? 'view.loop' : 'view.once') as Key), ...(entry.acted ? [t('view.acted')] : []), facts].join(' · ')}
        </p>
        <p className="desc" lang="en">{m.desc}</p>
        {startError && <p className="status"><span className="fail">{startError}</span></p>}
        <ExportStatus state={exp} onReveal={reveal} t={t} />
      </div>
    </div>
  );
}

function ExportStatus({ state, onReveal, t }: { state: ExportState; onReveal: (path: string) => void; t: Translate }) {
  if (state.kind === 'idle' || state.kind === 'busy') return null;
  if (state.kind === 'failed') {
    return <p className="status" role="alert"><span className="fail">{state.message}</span></p>;
  }
  const { layout } = state;
  const vars = { cols: layout.cols, rows: layout.rows, n: layout.n };
  if (state.kind === 'downloaded') return <p className="status" role="status"><span className="ok">{t('export.downloaded', vars)}</span></p>;
  return (
    <div className="status" role="status" onClick={keep}>
      <span className="ok">{t('export.done', vars)}</span>
      <button type="button" onClick={() => onReveal(state.path)}>{t('export.reveal')}</button>
      <span className="path">{state.path}</span>
      {state.openError && <span className="fail">{t('export.openFailed', { error: state.openError })}</span>}
    </div>
  );
}
