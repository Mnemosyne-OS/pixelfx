/**
 * BulkExport — the bar's button that saves every effect shown as PNG sheets
 * in the app's folder, where other apps of Mnemosyne OS find them
 * (MascotStudio's montage). In the colours and the mirror on screen; the
 * filter and the search decide which effects. A line under the bar counts
 * them as they go, with a stop button; at the end it says what was saved,
 * what was already there, and shows the folder.
 *
 * Only inside the OS: a plain browser tab has no app folder.
 */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { exportAll, type BulkProgress, type BulkResult } from '../engine/bulkExport';
import type { FxEntry } from '../engine/catalogue';
import { canvasToBase64Png, renderSheet, sheetFileName } from '../engine/sheet';
import type { PaletteKey } from '../engine/themeRamp';
import { appFolder, inHost, showInFolder, writePngOnce } from '../host';
import { exportRefusal, type Translate } from '../i18n/strings';
import { Close, DownloadAll, Folder } from './icons';

type State =
  | { kind: 'idle' }
  | { kind: 'running'; progress: BulkProgress }
  | { kind: 'done'; result: BulkResult; folder: string | null; openError?: string }
  | { kind: 'refused'; message: string };

export interface BulkExportProps {
  entries: readonly FxEntry[];
  lut: Uint8Array | null;
  palette: PaletteKey;
  flip: boolean;
  /** Where the progress line goes: under the bar, outside the tools. */
  statusHost: HTMLElement | null;
  t: Translate;
}

export function BulkExport({ entries, lut, palette, flip, statusHost, t }: BulkExportProps) {
  const [state, setState] = useState<State>({ kind: 'idle' });
  const abortRef = useRef<AbortController | null>(null);
  // Leaving the window stops the run between two sheets
  useEffect(() => () => abortRef.current?.abort(), []);

  if (!inHost()) return null;

  const run = async () => {
    if (state.kind === 'running' || entries.length === 0) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setState({ kind: 'running', progress: { done: 0, total: entries.length, saved: 0, kept: 0, skipped: 0 } });
    const at = await appFolder();
    if (at.kind === 'refused') {
      setState({ kind: 'refused', message: exportRefusal(t, at.code) });
      return;
    }
    const result = await exportAll(
      entries,
      {
        render: (entry) => renderSheet(entry, { flip, lut }),
        encode: (canvas) => canvasToBase64Png(canvas),
        write: writePngOnce,
        nameOf: (entry, layout) => sheetFileName(entry, layout, palette, flip),
      },
      (progress) => {
        if (!ctrl.signal.aborted) setState({ kind: 'running', progress });
      },
      ctrl.signal,
    );
    abortRef.current = null;
    if (result.stoppedBy) setState({ kind: 'refused', message: exportRefusal(t, result.stoppedBy) });
    else setState({ kind: 'done', result, folder: `${at.folder.replace(/[\\/]+$/, '')}/sheets` });
  };

  const stop = () => abortRef.current?.abort();

  const reveal = async (folder: string) => {
    try {
      await showInFolder(folder);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[pixel-fx] sheets folder not shown', err);
      setState((s) => (s.kind === 'done' ? { ...s, openError: message } : s));
    }
  };

  const title = t('bulk.title', { n: entries.length });
  return (
    <>
      <button
        type="button"
        className="icon-btn"
        title={title}
        aria-label={title}
        disabled={state.kind === 'running' || entries.length === 0}
        onClick={() => void run()}
      >
        <DownloadAll />
      </button>
      {state.kind !== 'idle' && statusHost && createPortal(
        <p className={`pfx-notice bulk${state.kind === 'refused' ? ' warn' : state.kind === 'done' ? ' ok' : ''}`} role="status">
          {state.kind === 'running' && t('bulk.running', { done: state.progress.done, total: state.progress.total })}
          {state.kind === 'done' &&
            t(state.result.cancelled ? 'bulk.stopped' : 'bulk.done', {
              saved: state.result.saved,
              kept: state.result.kept,
              skipped: state.result.skipped,
            })}
          {state.kind === 'done' && state.openError && ` · ${t('export.openFailed', { error: state.openError })}`}
          {state.kind === 'refused' && state.message}
          {state.kind === 'running' && (
            <button type="button" className="icon-btn" title={t('bulk.stop')} aria-label={t('bulk.stop')} onClick={stop}>
              <Close />
            </button>
          )}
          {state.kind === 'done' && state.folder && (
            <button type="button" className="icon-btn" title={t('export.reveal')} aria-label={t('export.reveal')} onClick={() => void reveal(state.folder!)}>
              <Folder />
            </button>
          )}
          {state.kind !== 'running' && (
            <button type="button" className="icon-btn" title={t('fav.dismiss')} aria-label={t('fav.dismiss')} onClick={() => setState({ kind: 'idle' })}>
              <Close />
            </button>
          )}
        </p>,
        statusHost,
      )}
    </>
  );
}
