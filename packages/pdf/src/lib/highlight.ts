import type { Match } from './document.ts';

/**
 * Marks this page's `matches` in its text layer: each hit becomes a `<mark>`
 * inside its span, and `current` also gets `data-current`. Spans marked
 * before are restored first. Returns the current hit's `<mark>`, if it is on
 * this page.
 */
export function markMatches(
  spans: readonly HTMLElement[],
  items: readonly string[],
  matches: readonly Match[],
  current: Match | undefined,
): HTMLElement | undefined {
  for (const span of spans) {
    if (span.querySelector('mark')) {
      span.textContent = items[spans.indexOf(span)] ?? span.textContent;
    }
  }
  let found: HTMLElement | undefined;
  const byItem = Map.groupBy(matches, (match) => match.item);
  for (const [item, hits] of byItem) {
    const span = spans[item];
    const text = items[item];
    if (!span || text === undefined) {
      continue;
    }
    const parts: (string | HTMLElement)[] = [];
    let at = 0;
    for (const hit of hits) {
      parts.push(text.slice(at, hit.start));
      const mark = document.createElement('mark');
      mark.textContent = text.slice(hit.start, hit.start + hit.length);
      if (hit === current) {
        mark.dataset['current'] = '';
        found = mark;
      }
      parts.push(mark);
      at = hit.start + hit.length;
    }
    parts.push(text.slice(at));
    span.replaceChildren(...parts);
  }
  return found;
}
