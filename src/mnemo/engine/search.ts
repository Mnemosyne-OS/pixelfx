/**
 * search.ts — which tiles show for a filter and a typed query.
 *
 * The effects' names, descriptions and tags are upstream's, in English: they
 * are the library's own words and stay so. The query also matches the
 * category's name in the person's language, so « feu » finds the fire.
 */
import type { FxEntry } from './catalogue';

/** Lower case, accents dropped: « Électricité » and « electricite » meet. */
export function fold(s: string): string {
  return s.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase();
}

export interface SearchInput {
  /** 'all', 'favorites' or a category id. */
  filter: string;
  query: string;
  favorites: ReadonlySet<string>;
  /** A category id → its name in the person's language. */
  categoryName: (id: string) => string;
}

/** The text a query is looked for in. */
export function haystack(e: FxEntry, categoryName: (id: string) => string): string {
  return fold([e.id, e.meta.name, e.meta.desc, ...e.meta.tags, categoryName(e.cat)].join(' '));
}

/** Every word of the query must be found (in any order). */
export function matches(e: FxEntry, words: string[], categoryName: (id: string) => string): boolean {
  if (!words.length) return true;
  const text = haystack(e, categoryName);
  return words.every((w) => text.includes(w));
}

export function filterEffects(list: readonly FxEntry[], input: SearchInput): FxEntry[] {
  const words = fold(input.query).split(/\s+/).filter(Boolean);
  return list.filter((e) => {
    if (input.filter === 'favorites') {
      if (!input.favorites.has(e.id)) return false;
    } else if (input.filter !== 'all' && e.cat !== input.filter) return false;
    return matches(e, words, input.categoryName);
  });
}

/** How many effects each filter tile would show (the query left out, as the tiles count their whole shelf). */
export function countByFilter(list: readonly FxEntry[], favorites: ReadonlySet<string>): Record<string, number> {
  const out: Record<string, number> = { all: list.length, favorites: 0 };
  for (const e of list) {
    out[e.cat] = (out[e.cat] ?? 0) + 1;
    if (favorites.has(e.id)) out.favorites = (out.favorites ?? 0) + 1;
  }
  return out;
}
