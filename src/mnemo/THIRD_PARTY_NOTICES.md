# Third-party notices

Pixel FX's own code (this folder, `src/mnemo/`) is under the MIT License in
`src/mnemo/LICENSE`. It plays effects it did not write. Those come with their
own MIT notice, kept at the root of this repository and shown on the
cartridge's credits screen.

## pixelfx, by Patch

`src/core/` (the engine) and `src/fx/` (the 244 effects) are
https://github.com/patch-gg/pixelfx itself: this repository is its fork, and
the cartridge plays those files as they are, last merged at commit
`5294518ce7c72e48b6100a744596e0acf57f2826`. MIT License, Copyright (c) 2026
Patch, Copyright (c) 2026 Hugo Duprez: the full text is `LICENSE` at the root,
with upstream's `NOTICE.md` beside it.

Parts of it adapt two other MIT projects, as their files say at the top:

- Sprite Fusion's pixel art VFX, by Hugo Duprez
  (https://www.spritefusion.com/pixel-art-vfx): 203 files.
- Hollow Crown, by rehan-remade (https://github.com/rehan-remade/hollow-crown):
  `core/act.js`.

`src/mnemo/provenance.json` lists every file of `src/core` and `src/fx` with
who it adapts.

`src/mnemo/engine/player.ts` and `src/mnemo/engine/sheet.ts` adapt, in
TypeScript, the player and the sprite sheet of pixelfx's gallery
(`gallery/app.js`, same MIT notice).

Left out of the cartridge: the Patch Pixel typeface (`gallery/fonts`), which is
Patch's own and not covered by the MIT License. It stays in the repository, as
upstream ships it, and the cartridge never imports it.
