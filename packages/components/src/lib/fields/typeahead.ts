/**
 * The typeahead every hand-rolled list shares (`Listbox`, `Cascader`'s
 * columns, `TreeView`, `WheelPicker`): printable keys typed within half a
 * second build one query, matched against the start of each enabled label.
 *
 * @module
 */

/** How long a pause ends a query, in milliseconds. */
export const TYPEAHEAD_MS = 500;

const segmenter = new Intl.Segmenter();

/** A string's user-perceived characters, so an emoji or an accented letter counts as one. */
const graphemes = (text: string): string[] =>
  Array.from(segmenter.segment(text), ({ segment }) => segment);

/**
 * Whether a key event types a character: one printable character, outside
 * IME composition, without Alt, Ctrl or Meta (which make it a shortcut).
 */
export const isPrintable = (
  event: Pick<KeyboardEvent, 'key' | 'altKey' | 'ctrlKey' | 'metaKey' | 'isComposing'>,
): boolean =>
  !event.isComposing &&
  !event.altKey &&
  !event.ctrlKey &&
  !event.metaKey &&
  graphemes(event.key).length === 1;

/**
 * The entry a query moves to from `from`, or `undefined` when none matches.
 *
 * One letter, or one letter repeated ("rrr"), cycles through the enabled
 * labels starting with that letter, after the current one, as the APG
 * recommends; unless a label starts with the repeated letters themselves
 * ("Aaron" for "aa"), which then matches as typed. Any other query may keep
 * the current entry ("m" moved to Malus, "ma" stays).
 */
export const typeaheadMatch = (
  query: string,
  labels: readonly string[],
  enabled: (index: number) => boolean,
  from: number,
): number | undefined => {
  const lowered = query.toLocaleLowerCase();
  const characters = graphemes(lowered);
  const first = characters[0];
  const count = labels.length;
  if (first === undefined || count === 0) return undefined;
  const find = (needle: string, offset: number): number | undefined => {
    for (let step = 0; step < count; step += 1) {
      const index = (((Math.max(from, 0) + offset + step) % count) + count) % count;
      if (enabled(index) && labels[index]?.toLocaleLowerCase().startsWith(needle) === true)
        return index;
    }
    return undefined;
  };
  if (!characters.every((character) => character === first)) return find(lowered, 0);
  return (characters.length > 1 ? find(lowered, 0) : undefined) ?? find(first, 1);
};

/** One list's typeahead: call it with each printable key; it returns the index to move to. */
export interface Typeahead {
  (
    key: string,
    labels: readonly string[],
    enabled: (index: number) => boolean,
    from: number,
  ): number | undefined;
  /**
   * Whether a query is under way. While it is, Space types a space (for
   * labels such as "New York") rather than selecting or activating.
   */
  readonly typing: () => boolean;
}

/**
 * A typeahead with its own query buffer. A key that matches nothing clears
 * the query, so the next key starts afresh; a space is the exception, kept
 * so a multi-word label can still match once its next word is typed. A
 * space never starts a query.
 */
export const createTypeahead = (now: () => number = Date.now): Typeahead => {
  let typed = '';
  let typedAt = Number.NEGATIVE_INFINITY;
  const live = (time: number): boolean => typed !== '' && time - typedAt <= TYPEAHEAD_MS;
  const typeahead = (
    key: string,
    labels: readonly string[],
    enabled: (index: number) => boolean,
    from: number,
  ): number | undefined => {
    const time = now();
    const query = live(time) ? typed + key : key;
    if (query.trim() === '') return undefined;
    typedAt = time;
    const index = typeaheadMatch(query, labels, enabled, from);
    typed = index !== undefined || key === ' ' ? query : '';
    return index;
  };
  return Object.assign(typeahead, { typing: () => live(now()) });
};
