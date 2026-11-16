/**
 * useThemeLuts — the theme's five ramps, kept in step with the theme.
 *
 * Read once at mount and again each time the host restyles <html> (another
 * theme, another accent): the effects on screen take the new colours on
 * their next frame, without restarting.
 */
import { useEffect, useState } from 'react';
import { toHex } from '../engine/color';
import { readThemeColors, watchTheme } from '../engine/themeColors';
import { lutsFor, rampAnchors, rampSteps, THEME_ROLES, type ThemeColors, type ThemeRole } from '../engine/themeRamp';

export interface ThemeLuts {
  luts: Record<ThemeRole, Uint8Array>;
  /** Eight rungs per ramp, for the palette buttons. */
  swatches: Record<ThemeRole, string[]>;
}

/** The five lookup tables and their swatches for one set of theme colours. */
export function computeThemeLuts(colors: ThemeColors): ThemeLuts {
  const swatches = {} as Record<ThemeRole, string[]>;
  for (const role of THEME_ROLES) swatches[role] = rampSteps(rampAnchors(colors.roles[role], colors.ink, colors.ground)).map(toHex);
  return { luts: lutsFor(colors), swatches };
}

/** The theme's ramps, read at mount, again at subscription, and at every host update. */
export function useThemeLuts(): ThemeLuts {
  const [state, setState] = useState<ThemeLuts>(() => computeThemeLuts(readThemeColors()));
  useEffect(() => {
    const refresh = () => setState(computeThemeLuts(readThemeColors()));
    const stop = watchTheme(refresh);
    // The host's first config can land between the first render and this
    // subscription (measured: the ramps then kept the fallback colours under
    // all five themes). Read once more now that nothing can be missed.
    refresh();
    return stop;
  }, []);
  return state;
}
