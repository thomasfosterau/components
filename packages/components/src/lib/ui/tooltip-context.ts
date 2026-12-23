import { typedContext } from '../typed-context.ts';

/** The delays a set of tooltips shares, and whether one of them has just shown. */
export interface TooltipGroup {
  /** Milliseconds of hover before the next one opens; `own` is that tooltip's own delay. */
  readonly openDelay: (own: number | undefined) => number;
  readonly opened: () => void;
  readonly closed: () => void;
}

/** A group whose tooltips open at once for `skipDelay` ms after one of them closed. */
export function createTooltipGroup(openDelay: () => number, skipDelay: () => number): TooltipGroup {
  let showing = 0;
  let closedAt = Number.NEGATIVE_INFINITY;
  return {
    openDelay: (own) =>
      showing > 0 || performance.now() - closedAt < skipDelay() ? 0 : (own ?? openDelay()),
    opened: () => {
      showing += 1;
    },
    closed: () => {
      showing -= 1;
      closedAt = performance.now();
    },
  };
}

/** The `TooltipProvider` above, if there is one, and how it announces itself. */
export const [getTooltipGroup, setTooltipGroup] = typedContext<TooltipGroup>();
