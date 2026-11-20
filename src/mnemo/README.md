# Pixel FX

244 pixel art effects and animations, played live in the colours of your theme.

> The name is provisional: no trademark search has been done.

Pixel FX is a cartridge for [Mnemosyne OS](https://github.com/Mnemosyne-OS).
It plays the effects of [pixelfx](https://github.com/patch-gg/pixelfx) by
Patch: fire, explosions, magic, weather, interface, pickups, critters, and
attacks acted out by a character, each one a small piece of code.

- **In your theme's colours.** Every effect is recoloured from the theme you
  picked in Settings › Appearance (its accent, or its information, success,
  warning or alert colour), and follows when you change theme. Or keep the
  effect's own palette.
- **Mirror, speed, pause, search, categories, favourites.** Favourites are kept
  by Mnemosyne OS, so they survive an update of the cartridge.
- **PNG sprite sheets.** Open an effect and save every frame of one play on a
  transparent PNG, in the colours and the mirror on screen. The file goes to
  the folder Mnemosyne OS gives the app, and its name says how to slice it:
  `fire-torch_72x120_60f_10x6_30fps_accent.png` is 60 frames of 72 × 120 px,
  10 across and 6 down, at 30 frames per second.

## Where it lives

This folder is the cartridge, on the `mnemosyne-os` branch of a fork of
pixelfx. It plays upstream's `src/core` and `src/fx` as they are, so an update
of pixelfx is a merge from upstream (`UPSTREAM.md`).

```
npm install
npm run dev:cartridge     # dev server on port 5256
npm run test:cartridge
npm run build:cartridge   # dist/, committed on this branch
```

`mnemo-plugin.json` points at `index.html`, which Mnemosyne OS reads from the
committed `dist/`: an install from MnemoHub downloads this branch and builds
nothing. Run `npm run build:cartridge` before a push that changes the app.

## Credits

The effects and their engine are pixelfx by Patch, MIT License, with parts
adapted from Sprite Fusion's pixel art VFX (Hugo Duprez, MIT) and Hollow Crown
(rehan-remade, MIT). See `THIRD_PARTY_NOTICES.md`; the credits screen of the
cartridge shows the same, with the licence in full.

## License

MIT for this cartridge's own code (`LICENSE`).
