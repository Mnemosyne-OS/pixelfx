// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { CATALOGUE } from './catalogue';
import { countByFilter, filterEffects, fold } from './search';
import { translate } from '../i18n/strings';

const fr = (id: string) => translate('fr', `cat.${id}` as Parameters<typeof translate>[1]);
const base = { filter: 'all', query: '', favorites: new Set<string>(), categoryName: fr };

describe('filterEffects', () => {
  it('folds accents and case', () => {
    expect(fold('Électricité MÉTÉO')).toBe('electricite meteo');
  });

  it('shows everything with no filter and no query', () => {
    expect(filterEffects(CATALOGUE, base)).toHaveLength(244);
  });

  it('keeps one category', () => {
    const fire = filterEffects(CATALOGUE, { ...base, filter: 'fire' });
    expect(fire).toHaveLength(12);
    expect(fire.every((e) => e.cat === 'fire')).toBe(true);
  });

  it('finds the category by its name in the person\'s language', () => {
    // « feu » is the French name of the fire category: every fire effect answers it.
    const ids = filterEffects(CATALOGUE, { ...base, query: 'Feu' }).map((e) => e.id);
    for (const e of CATALOGUE.filter((x) => x.cat === 'fire')) expect(ids).toContain(e.id);
    // « météo » with or without its accents.
    expect(filterEffects(CATALOGUE, { ...base, query: 'meteo' }).filter((e) => e.cat === 'weather')).toHaveLength(12);
  });

  it('wants every word, in any order', () => {
    const both = filterEffects(CATALOGUE, { ...base, query: 'nova frost' }).map((e) => e.id);
    expect(both).toContain('ice/frost-nova');
    expect(filterEffects(CATALOGUE, { ...base, query: 'frost zzzz' })).toHaveLength(0);
  });

  it('shows only the favourites under the favourites tile', () => {
    const favorites = new Set(['fire/torch', 'ui/confetti']);
    expect(filterEffects(CATALOGUE, { ...base, filter: 'favorites', favorites }).map((e) => e.id)).toEqual(['fire/torch', 'ui/confetti']);
  });

  it('counts each tile\'s whole shelf', () => {
    const counts = countByFilter(CATALOGUE, new Set(['fire/torch']));
    expect(counts.all).toBe(244);
    expect(counts.favorites).toBe(1);
    expect(counts.moves).toBe(12);
    expect(Object.keys(counts)).toHaveLength(2 + 21);
  });
});
