// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { categories } from 'pixelfx/fx';
import { exportRefusal, translate, WRITTEN, type Key } from './strings';

describe('strings', () => {
  const keys = Object.keys(WRITTEN.en) as Key[];

  it('writes every key in fr and es', () => {
    for (const lang of ['fr', 'es'] as const) {
      expect(keys.filter((k) => !(k in WRITTEN[lang])), lang).toEqual([]);
    }
  });

  it('keeps every placeholder in every written language', () => {
    const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',');
    for (const k of keys) {
      const en = vars(WRITTEN.en[k]);
      for (const lang of ['fr', 'es'] as const) expect(vars((WRITTEN[lang] as Record<string, string>)[k]!), `${lang} ${k}`).toBe(en);
    }
  });

  it('names each of the 21 categories', () => {
    for (const c of categories) expect(keys, c.id).toContain(`cat.${c.id}`);
  });

  it('speaks to nobody in French: neither tu nor vous (settings tone)', () => {
    const second = /\b(tu|toi|ton|ta|tes|vous|votre|vos)\b/i;
    for (const k of keys) expect((WRITTEN.fr as Record<string, string>)[k], k).not.toMatch(second);
  });

  it('falls back to English and leaves an unknown placeholder visible', () => {
    expect(translate('de', 'view.close')).toBe('Close');
    expect(translate('fr', 'app.count', {})).toContain('{n}');
  });

  it('turns the host\'s refusals into words, and keeps an unknown code visible after them', () => {
    const t = (key: Key, vars?: Record<string, string | number>) => translate('fr', key, vars);
    expect(exportRefusal(t, 'NO_VAULT_ROOT')).toMatch(/dossier d'app/);
    expect(exportRefusal(t, 'Unauthorized: This cartridge does not have the "dialog:open" permission.')).toMatch(/autorisation/);
    expect(exportRefusal(t, 'Host did not reply to "dialog.writeAppBytes" within 30s')).toMatch(/Pas de réponse/);
    expect(exportRefusal(t, 'TOO_LARGE')).toMatch(/50 Mo/);
    expect(exportRefusal(t, 'EXISTS')).toMatch(/20 planches/);
    expect(exportRefusal(t, 'PATH_OUTSIDE_HOME')).toMatch(/dossier personnel \(PATH_OUTSIDE_HOME\)/);
    expect(exportRefusal(t, 'BAD_BASE64')).toBe('Pas enregistrée : BAD_BASE64');
  });
});
