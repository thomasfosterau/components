/**
 * Matching typed text against option labels the way a reader expects:
 * case and accents don't count ("ecole" finds "École"), and case folds by
 * the locale's rules (Turkish dotted and dotless i).
 *
 * @module
 */

/** Decides whether an option's text matches the typed query. */
export type TextFilter = (text: string, query: string) => boolean;

/** A named matcher: the query anywhere in the text, or at the start of one of its words. */
export type TextFilterMode = 'contains' | 'wordStart';

type Locales = string | readonly string[] | undefined;

/** Lower-case by the locale and strip combining marks, so case and accents don't count. */
export function foldText(text: string, locale?: Locales): string {
  return text
    .normalize('NFD')
    .replaceAll(/\p{M}/gu, '')
    .toLocaleLowerCase(lowerCaseLocales(locale));
}

/**
 * The locale as `toLocaleLowerCase` takes it. A string passes through: V8
 * case-folds a one-element array on a path about 70 times slower than the
 * same locale as a string, with the same result.
 */
const lowerCaseLocales = (locale: Locales): string | string[] | undefined =>
  locale === undefined || typeof locale === 'string' ? locale : [...locale];

const WORD_START = /(?<![\p{L}\p{N}])[\p{L}\p{N}]/gu;

/** Indexes where a word begins: a letter or digit with none before it. */
function wordStarts(text: string): number[] {
  return [...text.matchAll(WORD_START)].map((match) => match.index);
}

/**
 * A {@link TextFilter} for a mode, folding both sides with {@link foldText}. An empty query matches everything.
 *
 * The filter remembers the last query and every label it has folded, so a
 * keystroke over n options folds the query once and only labels it hasn't
 * seen. Build a new one when the mode or locale changes.
 */
export function createTextFilter(mode: TextFilterMode = 'contains', locale?: Locales): TextFilter {
  const folded = new Map<string, { readonly text: string; readonly starts: readonly number[] }>();
  const fold = (text: string) => {
    let entry = folded.get(text);
    if (entry === undefined) {
      const haystack = foldText(text, locale);
      entry = { text: haystack, starts: mode === 'wordStart' ? wordStarts(haystack) : [] };
      folded.set(text, entry);
    }
    return entry;
  };
  let lastQuery: string | undefined;
  let needle = '';
  return (text, query) => {
    if (query !== lastQuery) {
      lastQuery = query;
      needle = foldText(query.trim(), locale);
    }
    if (needle === '') return true;
    const haystack = fold(text);
    if (mode === 'contains') return haystack.text.includes(needle);
    return haystack.starts.some((index) => haystack.text.startsWith(needle, index));
  };
}
