#!/usr/bin/env node
/**
 * provenance.mjs — writes src/mnemo/provenance.json from the headers of the
 * upstream files themselves (src/core and src/fx).
 *
 * Every file of the upstream `src/core` and `src/fx` is MIT under the upstream
 * LICENSE (copyright Patch and Hugo Duprez). What differs is WHO each file
 * adapts, and the file says so in a comment: Sprite Fusion's open-source VFX
 * (Hugo Duprez) or Hollow Crown (rehan-remade). This script reads that comment
 * so the record cannot drift from the code; provenance.test.ts re-checks it.
 *
 * Run it again after each merge from upstream:
 *   node src/mnemo/scripts/provenance.mjs <upstream commit sha> <commit date YYYY-MM-DD>
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, '..', '..');
const target = join(here, '..', 'provenance.json');
const commit = process.argv[2];
const commitDate = process.argv[3];
if (!commit || !/^[0-9a-f]{7,40}$/.test(commit) || !/^\d{4}-\d{2}-\d{2}$/.test(commitDate ?? '')) {
  console.error('usage: node src/mnemo/scripts/provenance.mjs <upstream commit sha> <commit date YYYY-MM-DD>');
  process.exit(1);
}

/** Every .js file under dir, relative to src/, with forward slashes. */
function listJs(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...listJs(p));
    else if (name.endsWith('.js')) out.push(relative(src, p).replace(/\\/g, '/'));
  }
  return out.sort();
}

// Any mention of Sprite Fusion or Duprez credits him: the comments word it a
// dozen ways ("adapted from", "after", "techniques from", a phrase broken over
// two lines), and crediting a file he did not touch costs nothing while
// missing one he did breaks the licence. The one mention that is not an
// adaptation is core/fx.js saying its frames have Sprite Fusion's shape.
export const MENTIONS_DUPREZ = /spritefusion\.com|Sprite\s+Fusion|Duprez/;
export const SHAPE_ONLY = "Same shape as Sprite Fusion's VFX frames.";
export const ADAPTS_HOLLOW_CROWN = /Hollow Crown|hollow-crown/;

const files = [...listJs(join(src, 'core')), ...listJs(join(src, 'fx'))].sort().map((file) => {
  const text = readFileSync(join(src, file), 'utf8').replace(SHAPE_ONLY, '');
  const origin = ['Patch'];
  if (MENTIONS_DUPREZ.test(text)) origin.push('Hugo Duprez (Sprite Fusion pixel art VFX)');
  if (ADAPTS_HOLLOW_CROWN.test(text)) origin.push('rehan-remade (Hollow Crown)');
  return { file, origin, licence: 'MIT' };
});

const record = {
  upstream: 'https://github.com/patch-gg/pixelfx',
  commit,
  commitDate,
  licence: 'MIT (LICENSE at the repository root: Copyright (c) 2026 Patch, Copyright (c) 2026 Hugo Duprez)',
  // Upstream paths the cartridge never imports, so they never reach its build.
  excluded: [
    { path: 'gallery/fonts/PatchPixel-Regular.woff2', why: 'Patch\'s own typeface, "All rights reserved", not covered by the MIT license (gallery/fonts/NOTICE.md).' },
    { path: 'gallery/', why: 'The upstream web gallery: the cartridge draws its own screen in the app\'s theme.' },
    { path: 'tools/', why: 'Node command-line tools (render, sheets, check); the GIF and MP4 previews call a system ffmpeg.' },
    { path: 'skills/, docs/, .claude-plugin/', why: 'The Claude Code skill, its docs and the README pictures: not needed to play the effects.' },
  ],
  counts: {
    files: files.length,
    duprez: files.filter((f) => f.origin.length > 1 && f.origin.some((o) => o.startsWith('Hugo Duprez'))).length,
    hollowCrown: files.filter((f) => f.origin.some((o) => o.startsWith('rehan-remade'))).length,
    patchOnly: files.filter((f) => f.origin.length === 1).length,
  },
  files,
};

writeFileSync(target, JSON.stringify(record, null, 2) + '\n');
console.log(JSON.stringify(record.counts));
