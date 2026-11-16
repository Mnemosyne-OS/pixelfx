// @vitest-environment node
/**
 * The upstream pixelfx and its record: every file of src/core and src/fx is
 * listed with who it adapts, read again here from the file's own header, and
 * every file is MIT. After a merge from upstream, a file that starts crediting
 * someone the record does not name fails here, before it ships (UPSTREAM.md,
 * "Updating").
 */
import { describe, expect, it } from 'vitest';
import provenance from './provenance.json';
import licence from '../../LICENSE?raw';
import notice from '../../NOTICE.md?raw';

const sources = {
  ...import.meta.glob('../core/**/*.js', { query: '?raw', import: 'default', eager: true }),
  ...import.meta.glob('../fx/**/*.js', { query: '?raw', import: 'default', eager: true }),
} as Record<string, string>;
const everything = {
  ...import.meta.glob('../core/**/*', { query: '?url', import: 'default', eager: true }),
  ...import.meta.glob('../fx/**/*', { query: '?url', import: 'default', eager: true }),
} as Record<string, string>;
const rel = (p: string) => p.replace('../', '');

const MENTIONS_DUPREZ = /spritefusion\.com|Sprite\s+Fusion|Duprez/;
const SHAPE_ONLY = "Same shape as Sprite Fusion's VFX frames.";
const HOLLOW = /Hollow Crown|hollow-crown/;

describe('the upstream pixelfx the cartridge plays', () => {
  const files = Object.keys(sources).map(rel).sort();
  const record = new Map(provenance.files.map((f) => [f.file, f]));

  it('lists exactly the files of src/core and src/fx', () => {
    expect(files).toHaveLength(281);
    expect(provenance.files.map((f) => f.file).sort()).toEqual(files);
    expect(provenance.counts.files).toBe(281);
  });

  it('credits Hugo Duprez wherever a file says it adapts Sprite Fusion, and Hollow Crown in act.js', () => {
    for (const [path, text] of Object.entries(sources)) {
      const f = record.get(rel(path))!;
      const body = text.replace(SHAPE_ONLY, '');
      expect(f.origin.some((o) => o.startsWith('Hugo Duprez')), f.file).toBe(MENTIONS_DUPREZ.test(body));
      expect(f.origin.some((o) => o.startsWith('rehan-remade')), f.file).toBe(HOLLOW.test(body));
      expect(f.origin[0], f.file).toBe('Patch');
      expect(f.licence, f.file).toBe('MIT');
    }
    expect(provenance.counts).toMatchObject({ duprez: 203, hollowCrown: 1, patchOnly: 77 });
  });

  it('reads the upstream MIT notice and its third-party notes as they are', () => {
    expect(licence).toMatch(/^MIT License/);
    expect(licence).toContain('Copyright (c) 2026 Patch');
    expect(licence).toContain('Copyright (c) 2026 Hugo Duprez');
    expect(licence).toContain('The above copyright notice and this permission notice shall be included');
    expect(notice).toContain('Hollow Crown');
    expect(provenance.commit).toBe('5294518ce7c72e48b6100a744596e0acf57f2826');
  });

  it('plays nothing from a font file: the Patch Pixel typeface lives in gallery/, which the cartridge never imports', () => {
    const paths = Object.keys(everything).map(rel);
    expect(paths.filter((p) => /\.(woff2?|ttf|otf)$/i.test(p))).toEqual([]);
  });
});
