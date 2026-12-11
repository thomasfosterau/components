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
    .toLocaleLowerCase(locale === undefined ? undefined : [locale].flat());
}

const WORD_START = /(?<![\p{L}\p{N}])[\p{L}\p{N}]/gu;

/** Indexes where a word begins: a letter or digit with none before it. */
function wordStarts(text: string): number[] {
  return [...text.matchAll(WORD_START)].map((match) => match.index);
}

/** A {@link TextFilter} for a mode, folding both sides with {@link foldText}. An empty query matches everything. */
export function createTextFilter(mode: TextFilterMode = 'contains', locale?: Locales): TextFilter {
  return (text, query) => {
    const needle = foldText(query.trim(), locale);
    if (needle === '') return true;
    const haystack = foldText(text, locale);
    if (mode === 'contains') return haystack.includes(needle);
    return wordStarts(haystack).some((index) => haystack.startsWith(needle, index));
  };
}
