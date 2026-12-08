/**
 * App — the gallery: 244 effects playing live in the theme's colours.
 *
 * The bar: search, colours, speed, mirror, pause, tile size, export of every
 * effect shown (for the other apps), credits. Under
 * it the category tiles with their counts ("All" and "Favourites" first),
 * then the grid. A tile opens its effect full screen, where it is exported.
 * Favourites live in the cartridge's durable state (doc 73), the rest of the
 * settings in localStorage (a comfort).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CATALOGUE, CATEGORIES } from './engine/catalogue';
import { Clock } from './engine/clock';
import { countByFilter, filterEffects } from './engine/search';
import type { PaletteKey } from './engine/themeRamp';
import { hostStatePorts, inHost } from './host';
import { useI18n } from './i18n/useI18n';
import type { Key } from './i18n/strings';
import { FavoritesStore, localPorts } from './state/favorites';
import { loadPrefs, safeStorage, savePrefs, type Prefs, type TileSize } from './state/prefs';
import { BulkExport } from './ui/BulkExport';
import { Credits } from './ui/Credits';
import { MirrorToggle, PaletteControl, SpeedControl } from './ui/controls';
import { FullView } from './ui/FullView';
import { FxTile } from './ui/FxTile';
import { Close, GridLarge, GridMedium, GridSmall, Info, Pause, Play, Search } from './ui/icons';
import { useThemeLuts } from './ui/useThemeLuts';
import { VisibilityHub } from './ui/visibility';

const KNOWN_IDS: ReadonlySet<string> = new Set(CATALOGUE.map((e) => e.id));
const SIZE_ICONS: Record<TileSize, () => JSX.Element> = { s: GridSmall, m: GridMedium, l: GridLarge };

type FavStatus = { kind: 'loading' } | { kind: 'ready' } | { kind: 'localOnly'; error: string };

/** The person's "reduce motion" setting, followed live. */
function useReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(() => typeof matchMedia === 'function' && matchMedia(query).matches);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return undefined;
    const mq = matchMedia(query);
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

/** The whole cartridge: bar, filters, gallery, full view and credits. */
export default function App() {
  const { t, lang } = useI18n();
  const storage = useMemo(() => safeStorage(), []);
  const [prefs, setPrefs] = useState<Prefs>(() => loadPrefs(storage));
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [credits, setCredits] = useState(false);
  const [bulkStatus, setBulkStatus] = useState<HTMLDivElement | null>(null);
  // The local copy is the primary and synchronous: shown at once, before the
  // host answers (measured before: "No favourite yet" while it was waited for).
  const [favorites, setFavorites] = useState<string[]>(() => localPorts(storage).readLocal()?.filter((id) => KNOWN_IDS.has(id)) ?? []);
  const [favStatus, setFavStatus] = useState<FavStatus>({ kind: 'loading' });
  const [restored, setRestored] = useState(false);
  const reduced = useReducedMotion();
  const { luts, swatches } = useThemeLuts();

  const clockRef = useRef<Clock | null>(null);
  clockRef.current ??= new Clock();
  const clock = clockRef.current;
  const hubRef = useRef<VisibilityHub | null>(null);
  hubRef.current ??= new VisibilityHub();
  const hub = hubRef.current;
  useEffect(() => () => {
    clock.dispose();
    hub.dispose();
  }, [clock, hub]);

  const store = useMemo(() => new FavoritesStore({ ...localPorts(storage), ...hostStatePorts }, KNOWN_IDS), [storage]);

  // ── favourites: loading, ready, or kept here only ──────────────────────
  const loadFavorites = useCallback(() => {
    setFavStatus({ kind: 'loading' });
    let gone = false;
    store.load().then(
      ({ ids, restored: back }) => {
        if (gone) return;
        setFavorites(ids);
        setRestored(back);
        setFavStatus({ kind: 'ready' });
      },
      (err: unknown) => {
        if (gone) return;
        // Outside the OS there is no mirror to read: the local copy is the whole story.
        setFavorites(localPorts(storage).readLocal()?.filter((id) => KNOWN_IDS.has(id)) ?? []);
        if (inHost()) {
          console.error('[pixel-fx] favourites mirror not read', err);
          setFavStatus({ kind: 'localOnly', error: err instanceof Error ? err.message : String(err) });
        } else {
          console.warn('[pixel-fx] no host: favourites kept in this browser only', err);
          setFavStatus({ kind: 'ready' });
        }
      },
    );
    return () => {
      gone = true;
    };
  }, [store, storage]);
  useEffect(() => loadFavorites(), [loadFavorites]);

  const favSet = useMemo(() => new Set(favorites), [favorites]);
  // Read through a ref so the callback keeps one identity: the 244 memoised
  // tiles then re-render only when their own star changes.
  const favoritesRef = useRef(favorites);
  favoritesRef.current = favorites;
  /** The mirror took everything (the warning goes), or it did not (the warning stays, with why). */
  const synced = useCallback((merged: string[]) => {
    setFavorites(merged);
    if (!store.unsynced) setFavStatus((s) => (s.kind === 'localOnly' ? { kind: 'ready' } : s));
  }, [store]);
  const notSynced = useCallback((err: unknown) => {
    if (!inHost()) {
      console.warn('[pixel-fx] no host: favourites kept in this browser only', err);
      return;
    }
    console.error('[pixel-fx] favourite not mirrored', err);
    setFavStatus({ kind: 'localOnly', error: err instanceof Error ? err.message : String(err) });
  }, []);
  const toggleFavorite = useCallback((id: string, on: boolean) => {
    setFavorites((cur) => (on ? [...new Set([...cur, id])] : cur.filter((x) => x !== id)));
    store.set(id, on, favoritesRef.current).then(synced, notSynced);
  }, [store, synced, notSynced]);
  /** Retry: send what is pending; when nothing is, read the mirror again. */
  const retryFavorites = useCallback(() => {
    if (store.unsynced) store.flush(favoritesRef.current).then(synced, notSynced);
    else loadFavorites();
  }, [store, synced, notSynced, loadFavorites]);

  // ── settings ───────────────────────────────────────────────────────────
  const update = useCallback((patch: Partial<Prefs>) => setPrefs((p) => ({ ...p, ...patch })), []);
  useEffect(() => savePrefs(storage, prefs), [storage, prefs]);
  // The credits cover the gallery: nothing under them moves.
  useEffect(() => clock.setPaused(prefs.paused || credits), [clock, prefs.paused, credits]);

  const lut = prefs.palette === 'original' ? null : luts[prefs.palette];
  const categoryName = useCallback((id: string) => {
    const key = `cat.${id}` as Key;
    const name = t(key);
    return name === key ? id : name;
  }, [t]);

  const filter = prefs.filter === 'all' || prefs.filter === 'favorites' || CATEGORIES.some((c) => c.id === prefs.filter) ? prefs.filter : 'all';
  const shown = useMemo(
    () => filterEffects(CATALOGUE, { filter, query, favorites: favSet, categoryName }),
    [filter, query, favSet, categoryName],
  );
  const counts = useMemo(() => countByFilter(CATALOGUE, favSet), [favSet]);

  const number = useMemo(() => new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }), [lang]);
  const seconds = useCallback((s: number) => number.format(s), [number]);
  const durationOf = useCallback((loop: boolean, s: number) => (loop ? t('tile.loop') : t('tile.seconds', { s: seconds(s) })), [t, seconds]);

  const open = useCallback((id: string) => setOpenId(id), []);
  const closeView = useCallback(() => setOpenId(null), []);
  const closeCredits = useCallback(() => setCredits(false), []);
  const opened = openId ? CATALOGUE.find((e) => e.id === openId) ?? null : null;
  const favReady = favStatus.kind !== 'loading';

  const filterTile = (id: string, label: string, n: number | string) => (
    <button
      key={id}
      type="button"
      className={`chip-tile${filter === id ? ' chosen' : ''}`}
      aria-pressed={filter === id}
      onClick={() => update({ filter: id })}
    >
      {label}
      <span className="n">{n}</span>
    </button>
  );

  return (
    <div className={`pfx-root palette-${prefs.palette}${opened || credits ? ' has-view' : ''}`}>
      <header className="pfx-bar">
        <div className="pfx-title">
          <h1>{t('app.title')}</h1>
          <span className="lab">{t('app.count', { n: shown.length })}</span>
        </div>
        <label className="pfx-search">
          <Search />
          <input
            type="search"
            value={query}
            placeholder={t('search.placeholder')}
            aria-label={t('search.placeholder')}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button type="button" className="icon-btn" title={t('search.clear')} aria-label={t('search.clear')} onClick={() => setQuery('')}>
              <Close />
            </button>
          )}
        </label>
        <div className="pfx-tools">
          <PaletteControl value={prefs.palette} onChange={(palette: PaletteKey) => update({ palette })} swatches={swatches} t={t} />
          <SpeedControl value={prefs.speed} onChange={(speed) => update({ speed })} t={t} />
          <MirrorToggle on={prefs.flip} onToggle={() => update({ flip: !prefs.flip })} t={t} />
          <button
            type="button"
            className="icon-btn"
            title={t(prefs.paused ? 'tool.playAll' : 'tool.pauseAll')}
            aria-label={t(prefs.paused ? 'tool.playAll' : 'tool.pauseAll')}
            onClick={() => update({ paused: !prefs.paused })}
          >
            {prefs.paused ? <Play /> : <Pause />}
          </button>
          <div className="segmented" role="group" aria-label={t('size.label')}>
            {(['s', 'm', 'l'] as const).map((s) => {
              const Icon = SIZE_ICONS[s];
              return (
                <button key={s} type="button" className={`icon-btn${prefs.size === s ? ' chosen' : ''}`} aria-pressed={prefs.size === s} title={t(`size.${s}`)} aria-label={t(`size.${s}`)} onClick={() => update({ size: s })}>
                  <Icon />
                </button>
              );
            })}
          </div>
          <BulkExport entries={shown} lut={lut} palette={prefs.palette} flip={prefs.flip} statusHost={bulkStatus} t={t} />
          <button type="button" className="icon-btn" title={t('tool.credits')} aria-label={t('tool.credits')} onClick={() => setCredits(true)}>
            <Info />
          </button>
        </div>
      </header>
      <div ref={setBulkStatus} className="pfx-bulk-status" />

      <nav className="pfx-filters" aria-label={t('filter.label')}>
        {filterTile('all', t('filter.all'), counts.all ?? 0)}
        {filterTile('favorites', t('filter.favorites'), counts.favorites ?? 0)}
        {CATEGORIES.map((c) => filterTile(c.id, categoryName(c.id), counts[c.id] ?? 0))}
      </nav>

      {restored && (
        <p className="pfx-notice ok" role="status">
          {t('fav.restored')}
          <button type="button" onClick={() => setRestored(false)}>{t('fav.dismiss')}</button>
        </p>
      )}
      {favStatus.kind === 'localOnly' && (
        <p className="pfx-notice warn" role="alert">
          {t('fav.localOnly', { error: favStatus.error })}
          <button type="button" onClick={retryFavorites}>{t('error.retry')}</button>
        </p>
      )}

      {shown.length ? (
        <div className="grid-wrap">
        <ul className={`fx-grid size-${prefs.size}`}>
          {shown.map((e) => (
            <FxTile
              key={e.id}
              entry={e}
              size={prefs.size}
              clock={clock}
              hub={hub}
              lut={lut}
              flip={prefs.flip}
              speed={prefs.speed}
              paused={prefs.paused}
              reduced={reduced}
              favorite={favSet.has(e.id)}
              favReady={favReady}
              onToggleFavorite={toggleFavorite}
              onOpen={open}
              durationLabel={durationOf(e.meta.loop, e.meta.duration)}
              t={t}
            />
          ))}
        </ul>
        </div>
      ) : (
        <div className="empty">
          <p>{filter === 'favorites' && !query ? t(favReady ? 'empty.favorites' : 'fav.loading') : t('empty.title')}</p>
          <button type="button" onClick={() => { setQuery(''); update({ filter: 'all' }); }}>{t('empty.reset')}</button>
        </div>
      )}

      {opened && (
        <FullView
          entry={opened}
          clock={clock}
          lut={lut}
          palette={prefs.palette}
          swatches={swatches}
          flip={prefs.flip}
          speed={prefs.speed}
          paused={prefs.paused}
          reduced={reduced}
          favorite={favSet.has(opened.id)}
          favReady={favReady}
          categoryName={categoryName(opened.cat)}
          seconds={seconds}
          onToggleFavorite={toggleFavorite}
          onPalette={(palette) => update({ palette })}
          onSpeed={(speed) => update({ speed })}
          onFlip={() => update({ flip: !prefs.flip })}
          onPaused={(paused) => update({ paused })}
          onClose={closeView}
          t={t}
        />
      )}
      {credits && <Credits onClose={closeCredits} t={t} lang={lang} />}
    </div>
  );
}
