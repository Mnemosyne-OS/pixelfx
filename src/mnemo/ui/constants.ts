/**
 * constants.ts — the values the screen's components share. Kept out of the
 * .tsx files: a component file that also exports values breaks Fast Refresh.
 */

/** The still frame shown when nothing plays (reduced motion, pause): far enough in for a one-shot to show something. */
export const STILL_AT = 0.4;

/** A tile's stage, and a wide tile's (two tiles side by side): the CSS aspect-ratio of `.stage`. */
export const TILE_ASPECT = 6 / 5;
export const WIDE_ASPECT = 12 / 5;

/** Where the credits point. */
export const LINKS = {
  pixelfx: 'https://github.com/patch-gg/pixelfx',
  spriteFusion: 'https://www.spritefusion.com/pixel-art-vfx',
  hollowCrown: 'https://github.com/rehan-remade/hollow-crown',
} as const;
