/**
 * controls.tsx — the settings shared by the gallery bar and the full view:
 * colours, speed, mirror. One look, one behaviour, in both places.
 */
import type { Translate } from '../i18n/strings';
import { PALETTE_KEYS, type PaletteKey, type ThemeRole } from '../engine/themeRamp';
import { SPEEDS } from '../state/prefs';
import { Mirror, PaletteIcon } from './icons';

const SPEED_LABEL: Record<number, string> = { 0.25: '¼×', 0.5: '½×', 1: '1×', 2: '2×' };

/** The six colour choices, each button showing its ramp (the effect's own colours: an icon). */
export function PaletteControl({ value, onChange, swatches, t }: {
  value: PaletteKey;
  onChange: (k: PaletteKey) => void;
  swatches: Record<ThemeRole, string[]>;
  t: Translate;
}) {
  return (
    <div className="segmented palettes" role="group" aria-label={t('palette.label')}>
      {PALETTE_KEYS.map((k) => (
        <button
          key={k}
          type="button"
          className={value === k ? 'chosen' : undefined}
          aria-pressed={value === k}
          title={t(`palette.${k}`)}
          aria-label={t(`palette.${k}`)}
          onClick={() => onChange(k)}
        >
          {k === 'original'
            ? <PaletteIcon />
            : <span className="swatch" aria-hidden="true">{swatches[k].map((c, i) => <i key={i} style={{ background: c }} />)}</span>}
        </button>
      ))}
    </div>
  );
}

/** ¼×, ½×, 1×, 2×: numbers, no words to translate. */
export function SpeedControl({ value, onChange, t }: { value: number; onChange: (s: number) => void; t: Translate }) {
  return (
    <div className="segmented speed" role="group" aria-label={t('speed.label')} title={t('speed.label')}>
      {SPEEDS.map((s) => (
        <button key={s} type="button" className={value === s ? 'chosen' : undefined} aria-pressed={value === s} onClick={() => onChange(s)}>
          {SPEED_LABEL[s] ?? `${s}×`}
        </button>
      ))}
    </div>
  );
}

/** The mirror, as an icon that takes the accent when on. */
export function MirrorToggle({ on, onToggle, t }: { on: boolean; onToggle: () => void; t: Translate }) {
  return (
    <button type="button" className={`icon-btn${on ? ' chosen' : ''}`} aria-pressed={on} title={t('tool.flip')} aria-label={t('tool.flip')} onClick={onToggle}>
      <Mirror />
    </button>
  );
}
