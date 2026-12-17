/**
 * Run the caller's handler for an event, then the component's own. A
 * component that sets `on*` after `{...rest}` replaces the caller's handler;
 * wrapping its own in `chain(rest.onx, own)` keeps both.
 */
export const chain =
  <E>(theirs: ((event: E) => unknown) | null | undefined, ours: (event: E) => void) =>
  (event: E): void => {
    theirs?.(event);
    ours(event);
  };
