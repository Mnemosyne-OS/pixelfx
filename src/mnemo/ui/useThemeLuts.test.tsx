/**
 * The ramps follow the theme: read again the moment the hook subscribes (the
 * host's first config can land between the first render and then), and at
 * every later change. The page's colours are faked: a test DOM resolves no
 * CSS variable.
 */
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ThemeColors } from '../engine/themeRamp';

vi.mock('../engine/themeColors', () => ({
  readThemeColors: vi.fn(),
  watchTheme: vi.fn(() => () => undefined),
}));

import { readThemeColors, watchTheme } from '../engine/themeColors';
import { computeThemeLuts, useThemeLuts } from './useThemeLuts';

const theme = (ground: number[], ink: number[], accent: number[]): ThemeColors => ({
  ground: ground as [number, number, number],
  ink: ink as [number, number, number],
  roles: {
    accent: accent as [number, number, number],
    info: [140, 190, 255],
    success: [120, 210, 150],
    warning: [255, 180, 80],
    danger: [255, 120, 120],
  },
});
const FALLBACK = theme([20, 20, 22], [245, 240, 232], [124, 77, 255]);
const LIGHT = theme([235, 235, 240], [28, 28, 30], [91, 52, 201]);
const HUD = theme([3, 6, 12], [230, 244, 251], [63, 214, 138]);

afterEach(() => vi.clearAllMocks());

describe('useThemeLuts', () => {
  it('reads the theme again once subscribed: a config that landed before is not missed', () => {
    vi.mocked(readThemeColors).mockReturnValueOnce(FALLBACK).mockReturnValue(LIGHT);
    const { result } = renderHook(() => useThemeLuts());
    expect(result.current.swatches).toEqual(computeThemeLuts(LIGHT).swatches);
  });

  it('takes the new colours at every host update', () => {
    vi.mocked(readThemeColors).mockReturnValue(LIGHT);
    const { result } = renderHook(() => useThemeLuts());
    const onChange = vi.mocked(watchTheme).mock.calls[0]![0];
    vi.mocked(readThemeColors).mockReturnValue(HUD);
    act(() => onChange());
    expect(result.current.swatches.accent).toEqual(computeThemeLuts(HUD).swatches.accent);
    expect(result.current.luts.accent).toEqual(computeThemeLuts(HUD).luts.accent);
  });
});
