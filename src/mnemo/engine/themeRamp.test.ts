// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { contrast, luma8, over, relLuminance, type Rgb } from './color';
import { rampAnchors, rampAt, rampLut, rampSteps, remapPixels, lutsFor, THEME_ROLES, ROLE_AT } from './themeRamp';

const hex = (h: string): Rgb => {
  const v = parseInt(h.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};

// The five themes as the stand-in host measured them from globals.css on
// 2026-11-14: ground (--bg-void), ink (--text-primary), accent (--accent).
const THEMES: Record<string, { ground: Rgb; ink: Rgb; accent: Rgb }> = {
  dark: { ground: hex('#141416'), ink: hex('#f5f0e8'), accent: hex('#7c4dff') },
  light: { ground: hex('#ebebf0'), ink: hex('#1c1c1e'), accent: hex('#5b34c9') },
  'tokyo-night': { ground: hex('#1a1b26'), ink: hex('#c0caf5'), accent: hex('#7aa2f7') },
  glass: { ground: hex('#0c0e1a'), ink: hex('#f5f0e8'), accent: hex('#0a84ff') },
  hud: { ground: hex('#03060c'), ink: hex('#e6f4fb'), accent: hex('#3fd68a') },
};

describe('the theme ramp', () => {
  for (const [name, th] of Object.entries(THEMES)) {
    describe(name, () => {
      const anchors = rampAnchors(th.accent, th.ink, th.ground);
      const lightGround = relLuminance(th.ground) > relLuminance(th.ink);

      it('climbs from dark to bright without stepping back', () => {
        let prev = -1;
        for (let i = 0; i <= 32; i++) {
          const l = relLuminance(rampAt(anchors, i / 32));
          expect(l, `step ${i}`).toBeGreaterThanOrEqual(prev - 1e-3);
          prev = l;
        }
      });

      it('passes through the theme colour where the effects spend their pixels', () => {
        expect(rampAt(anchors, ROLE_AT)).toEqual(th.accent);
      });

      it('keeps its brightest rung visible on the ground and its darkest one against it', () => {
        const top = rampAt(anchors, 1);
        const bottom = rampAt(anchors, 0);
        if (lightGround) {
          // On a light ground the hot core must not melt into it, the outlines must stand out.
          expect(contrast(top, th.ground)).toBeGreaterThanOrEqual(1.4);
          expect(contrast(bottom, th.ground)).toBeGreaterThanOrEqual(7);
        } else {
          // On a dark ground the hot core is nearly the theme's text.
          expect(contrast(top, th.ground)).toBeGreaterThanOrEqual(9);
          expect(relLuminance(top)).toBeGreaterThan(relLuminance(th.accent));
        }
      });
    });
  }

  // Every colour a person can pick, on every theme's ground: the five theme colours
  // (values of globals.css on 2026-11-14; dark and Glass texts are 85 % over the
  // ground), the six accents of the onboarding (StepWelcome), and accents typed
  // freely in Appearance, the extreme ones included.
  const a85 = (r: number, g: number, b: number, ground: Rgb): Rgb => over([r, g, b, 0.85], ground);
  const ROLES: Record<string, Rgb[]> = {
    dark: [a85(140, 190, 255, THEMES.dark!.ground), a85(120, 210, 150, THEMES.dark!.ground), a85(255, 180, 80, THEMES.dark!.ground), a85(255, 120, 120, THEMES.dark!.ground)],
    light: [hex('#003d99'), hex('#145a24'), hex('#7d3a00'), hex('#8b1212')],
    'tokyo-night': [hex('#7dcfff'), hex('#9ece6a'), hex('#e0af68'), hex('#f7768e')],
    glass: [a85(140, 190, 255, THEMES.glass!.ground), a85(120, 210, 150, THEMES.glass!.ground), a85(255, 180, 80, THEMES.glass!.ground), a85(255, 120, 120, THEMES.glass!.ground)],
    hud: [hex('#5fe3ff'), hex('#3fd68a'), hex('#ffbe5c'), hex('#ff7070')],
  };
  const ONBOARDING = ['#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#f43f5e', '#ec4899'].map(hex);
  const FREE = ['#ffd60a', '#ffffff', '#101840', '#000000', '#808080'].map(hex);

  it('climbs, reads in its middle (3:1) and shows at its top, for every colour on every ground', () => {
    const bad: string[] = [];
    for (const [name, th] of Object.entries(THEMES)) {
      const lightGround = relLuminance(th.ground) > relLuminance(th.ink);
      for (const role of [th.accent, ...ROLES[name]!, ...ONBOARDING, ...FREE]) {
        const anchors = rampAnchors(role, th.ink, th.ground);
        let back = 0, prev = -1;
        for (let i = 0; i <= 32; i++) {
          const l = relLuminance(rampAt(anchors, i / 32));
          if (l < prev - 1e-3) back++;
          prev = l;
        }
        const mid = contrast(rampAt(anchors, ROLE_AT), th.ground);
        const top = contrast(rampAt(anchors, 1), th.ground);
        if (back || mid < 2.95 || top < (lightGround ? 1.55 : 3)) bad.push(`${name} ${role.join(',')} back=${back} mid=${mid.toFixed(2)} top=${top.toFixed(2)}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('keeps a colour that already reads as it is, and only moves one that does not', () => {
    const light = THEMES.light!;
    const amber = hex('#f59e0b');
    expect(rampAt(rampAnchors(light.accent, light.ink, light.ground), ROLE_AT)).toEqual(light.accent);
    const moved = rampAt(rampAnchors(amber, light.ink, light.ground), ROLE_AT);
    expect(moved).not.toEqual(amber);
    expect(contrast(moved, light.ground)).toBeGreaterThanOrEqual(2.95);
    expect(contrast(moved, light.ground)).toBeLessThan(3.3);
  });

  it('reads no theme name: the same colours give the same ramp', () => {
    const a = THEMES.dark!;
    expect(rampSteps(rampAnchors(a.accent, a.ink, a.ground))).toEqual(rampSteps(rampAnchors([...a.accent], [...a.ink], [...a.ground])));
  });

  it('gives each of the five theme colours its own table', () => {
    const th = THEMES.hud!;
    const luts = lutsFor({ ground: th.ground, ink: th.ink, roles: { accent: th.accent, info: hex('#5fe3ff'), success: hex('#3fd68a'), warning: hex('#ffbe5c'), danger: hex('#ff7070') } });
    expect(Object.keys(luts)).toEqual([...THEME_ROLES]);
    expect(luts.warning).not.toEqual(luts.danger);
    for (const role of THEME_ROLES) expect(luts[role]).toHaveLength(256 * 3);
  });
});

describe('remapPixels', () => {
  const th = THEMES.light!;
  const lut = rampLut(rampAnchors(th.accent, th.ink, th.ground));

  it('ends the table on the ramp\'s two ends', () => {
    const a = rampAnchors(th.accent, th.ink, th.ground);
    expect([lut[0], lut[1], lut[2]]).toEqual([...a.lo]);
    expect([lut[765], lut[766], lut[767]]).toEqual([...a.hi]);
  });

  it('recolours every pixel that shows by its brightness, keeps alpha, leaves transparency alone', () => {
    const px = new Uint8ClampedArray([
      255, 120, 40, 255, // an opaque orange
      250, 250, 210, 90, // a translucent glow
      12, 34, 56, 0, // a transparent pixel with leftover colour
      0, 0, 0, 255, // an opaque black outline
    ]);
    const before = px.slice();
    remapPixels(px, lut);
    for (let i = 0; i < 16; i += 4) {
      if (before[i + 3] === 0) {
        expect([...px.subarray(i, i + 4)]).toEqual([...before.subarray(i, i + 4)]);
        continue;
      }
      const k = Math.round(luma8(before[i]!, before[i + 1]!, before[i + 2]!)) * 3;
      expect([...px.subarray(i, i + 3)]).toEqual([lut[k], lut[k + 1], lut[k + 2]]);
      expect(px[i + 3]).toBe(before[i + 3]);
    }
  });

  it('gives two different brightnesses two different colours (no detail merged)', () => {
    const px = new Uint8ClampedArray([255, 120, 40, 255, 255, 220, 120, 255]);
    remapPixels(px, lut);
    expect([...px.subarray(0, 3)]).not.toEqual([...px.subarray(4, 7)]);
  });
});
