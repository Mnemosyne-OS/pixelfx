# pixelfx, upstream

This repository is a fork of [pixelfx](https://github.com/patch-gg/pixelfx) by
Patch. Its `main` branch is upstream's, untouched. The branch `mnemosyne-os`
adds the Pixel FX cartridge for Mnemosyne OS in `src/mnemo/` and a few files at
the root (`mnemo-plugin.json`, `index.html`, `icon.svg`, `vite.mnemo.config.ts`,
the two `tsconfig` files, scripts and dev dependencies in `package.json`).

The cartridge plays upstream's engine (`src/core`) and 244 effects (`src/fx`)
as they are: `vite.mnemo.config.ts` aliases `pixelfx/core` and `pixelfx/fx` to
them, and nothing in `src/core`, `src/fx`, `LICENSE` or `NOTICE.md` is edited
on this branch. Last merged upstream commit:
`5294518ce7c72e48b6100a744596e0acf57f2826` (committed 2026-11-12).

## Licence

MIT, code and effects: see `LICENSE` at the root (Copyright (c) 2026 Patch,
Copyright (c) 2026 Hugo Duprez) and `NOTICE.md`, both upstream's own.

`src/mnemo/provenance.json` lists every file of `src/core` and `src/fx` with
who it adapts, read from the file's own header by
`src/mnemo/scripts/provenance.mjs`, and `src/mnemo/provenance.test.ts` checks
the record against the files:

| Origin | Files |
|---|---|
| Patch | 77 |
| Patch, adapting Sprite Fusion's open-source pixel art VFX (Hugo Duprez, MIT) | 203 |
| Patch, adapting Hollow Crown (rehan-remade, MIT) | 1 (`core/act.js`) |

How each upstream licence was checked, on 2026-11-14:

- pixelfx: the GitHub API reports `MIT` for `patch-gg/pixelfx`; `LICENSE` names
  Patch and Hugo Duprez.
- Sprite Fusion's effects: the page https://www.spritefusion.com/pixel-art-vfx
  says they are "open source under the MIT license". The page links no code
  repository; the upstream `LICENSE` carries Hugo Duprez's copyright line.
- Hollow Crown: the GitHub API reports `MIT` for `rehan-remade/hollow-crown`.

## Not in the cartridge

These upstream paths stay in the repository but the cartridge never imports
them, so they never reach its build:

| Upstream path | Why |
|---|---|
| `gallery/fonts/PatchPixel-Regular.woff2` | Patch's own typeface: "All rights reserved", not covered by the MIT license. |
| `gallery/` | The upstream web gallery. The cartridge draws its own screen in the app's theme. |
| `tools/` | Node command-line tools. Their GIF and MP4 previews call a system `ffmpeg`. |
| `skills/`, `docs/`, `.claude-plugin/` | The Claude Code skill, its docs and the README pictures. |

`core/font.js` is not the Patch Pixel typeface: it is two small bitmap fonts
(3×5 and 5×7) written as code, under the MIT license like the rest of `core/`.

## Updating

1. `git fetch upstream && git merge upstream/main` on `mnemosyne-os`
   (a conflict can only be in `package.json`, `package-lock.json` or
   `.gitignore`: keep both sides, then `npm install`).
2. `node src/mnemo/scripts/provenance.mjs <commit> <commit date YYYY-MM-DD>`,
   and put the new commit in `src/mnemo/provenance.test.ts`.
3. Read the diff of `provenance.json`: a file that starts crediting someone new
   needs that person's licence checked before it ships.
4. `npm run test:cartridge`: the catalogue test counts the effects and
   categories, so a new effect upstream shows up there too.
