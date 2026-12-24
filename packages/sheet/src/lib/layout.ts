/** `[0, w0, w0 + w1, …]`: where each column starts, and the total width last. */
export function offsetsOf(sizes: readonly number[]): number[] {
  const offsets = [0];
  for (const size of sizes) {
    offsets.push((offsets.at(-1) ?? 0) + size);
  }
  return offsets;
}

/** The first index whose span ends after `position`. */
function indexAt(offsets: readonly number[], position: number): number {
  let low = 0;
  let high = offsets.length - 2;
  while (low < high) {
    const middle = (low + high) >> 1;
    if ((offsets[middle + 1] ?? 0) <= position) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return Math.max(0, low);
}

export interface Span {
  /** The first scrolling index drawn. */
  readonly first: number;
  /** The index after the last one drawn. */
  readonly end: number;
}

/**
 * Which of the scrolling rows or columns (those after the `frozen` ones) a
 * view of `size` pixels scrolled to `scroll` shows, with `overscan` either side.
 */
export function visibleSpan(
  offsets: readonly number[],
  frozen: number,
  scroll: number,
  size: number,
  overscan = 2,
): Span {
  const count = offsets.length - 1;
  if (frozen >= count) {
    return { first: count, end: count };
  }
  const pinned = offsets[frozen] ?? 0;
  const start = pinned + scroll;
  const first = Math.max(frozen, indexAt(offsets, start) - overscan);
  const end = Math.min(count, indexAt(offsets, start + Math.max(0, size - pinned)) + 1 + overscan);
  return { first, end: Math.max(first, end) };
}

/** The scroll position that brings `index` fully into a view of `size` pixels, past the frozen ones; `scroll` if it is already in view or frozen. */
export function reveal(
  offsets: readonly number[],
  frozen: number,
  index: number,
  scroll: number,
  size: number,
): number {
  if (index < frozen) {
    return scroll;
  }
  const pinned = offsets[frozen] ?? 0;
  const start = (offsets[index] ?? 0) - pinned;
  const end = (offsets[index + 1] ?? 0) - pinned;
  const room = Math.max(0, size - pinned);
  if (start < scroll) {
    return start;
  }
  return end > scroll + room ? end - room : scroll;
}
