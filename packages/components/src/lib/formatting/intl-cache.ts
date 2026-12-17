/**
 * Shared `Intl` formatters, one per locale and options. Building a formatter
 * costs tens of microseconds and formatting with one about one, so a list of
 * a hundred dates builds one formatter, not a hundred. Formatters are
 * immutable and hold no request data, so sharing them across components (and
 * requests) is safe.
 *
 * @module
 */

type Locales = Intl.LocalesArgument | readonly (string | Intl.Locale)[];

/** Past this many entries a cache starts over, so arbitrary options can't grow it without bound. */
const LIMIT = 200;

/** `Intl.Locale` serialises to `{}`, so locales are keyed by their tags. */
const keyOf = (locales: Locales, options: object | undefined): string =>
  JSON.stringify([
    locales === undefined
      ? null
      : typeof locales === 'object' && Symbol.iterator in locales
        ? Array.from(locales, String)
        : String(locales),
    options ?? null,
  ]);

/** A mutable copy of `locales`, for the `Intl` constructors' parameter type. */
const tags = (locales: Locales): Intl.LocalesArgument =>
  typeof locales === 'object' && Symbol.iterator in locales ? [...locales] : locales;

function cached<F, O extends object>(
  make: (locales: Intl.LocalesArgument, options: O | undefined) => F,
): (locales?: Locales, options?: O) => F {
  const cache = new Map<string, F>();
  return (locales, options) => {
    const key = keyOf(locales, options);
    const hit = cache.get(key);
    if (hit !== undefined) return hit;
    const made = make(tags(locales), options);
    if (cache.size >= LIMIT) cache.clear();
    cache.set(key, made);
    return made;
  };
}

/** A shared `Intl.NumberFormat`. */
export const numberFormat = cached(
  (locales, options: Intl.NumberFormatOptions | undefined) =>
    new Intl.NumberFormat(locales, options),
);

/** A shared `Intl.DateTimeFormat`. */
export const dateTimeFormat = cached(
  (locales, options: Intl.DateTimeFormatOptions | undefined) =>
    new Intl.DateTimeFormat(locales, options),
);

/** A shared `Intl.RelativeTimeFormat`. */
export const relativeTimeFormat = cached(
  (locales, options: Intl.RelativeTimeFormatOptions | undefined) =>
    new Intl.RelativeTimeFormat(locales, options),
);

/** A shared `Intl.ListFormat`. */
export const listFormat = cached(
  (locales, options: Intl.ListFormatOptions | undefined) => new Intl.ListFormat(locales, options),
);

/** A shared `Intl.PluralRules`. */
export const pluralRules = cached(
  (locales, options: Intl.PluralRulesOptions | undefined) => new Intl.PluralRules(locales, options),
);
