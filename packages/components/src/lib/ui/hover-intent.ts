/**
 * Hovering a trigger and the panel it opened as one thing: open after a
 * delay, and stay open while the pointer crosses the gap between them.
 *
 * @module
 */

interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * Whether `point` is on the way from `from` to `box`: inside the shape a
 * string pulled round both would make.
 */
export function onTheWay(point: Point, from: Point, box: DOMRectReadOnly): boolean {
  const dx = point.x - from.x;
  const dy = point.y - from.y;
  // Where the ray from `from` through `point` enters and leaves the box, in
  // multiples of the distance already covered; a pixel of slack each way.
  let enters = 0;
  let leaves = Number.POSITIVE_INFINITY;
  for (const [start, step, low, high] of [
    [from.x, dx, box.left - 1, box.right + 1],
    [from.y, dy, box.top - 1, box.bottom + 1],
  ] as const) {
    if (step === 0) {
      if (start < low || start > high) return dx === 0 && dy === 0;
      continue;
    }
    const a = (low - start) / step;
    const b = (high - start) / step;
    enters = Math.max(enters, Math.min(a, b));
    leaves = Math.min(leaves, Math.max(a, b));
  }
  return enters <= leaves && leaves >= 1;
}

/** How long the pointer may rest in the gap before it counts as gone. */
const GAP_REST_MS = 300;

export interface HoverOptions {
  readonly trigger: () => Element | null | undefined;
  /** Milliseconds of hover before `onOpen`. */
  readonly openDelay: () => number;
  /** Milliseconds away before `onClose`. */
  readonly closeDelay: () => number;
  readonly onOpen: () => void;
  readonly onClose: () => void;
}

export interface HoverIntent {
  /** Open after a delay, as the pointer arriving does. */
  readonly open: () => void;
  /** Close after a delay, as the pointer leaving does. */
  readonly close: () => void;
  /** Forget an open or close that is waiting. */
  readonly cancel: () => void;
  readonly onpointerenter: (event: PointerEvent) => void;
  readonly onpointerleave: (event: PointerEvent) => void;
  /** Attach to the open panel: watches the pointer over it, the trigger and the gap. */
  readonly follow: (panel: HTMLElement) => () => void;
}

export function hoverIntent(options: HoverOptions): HoverIntent {
  let waiting: ReturnType<typeof setTimeout> | undefined;
  let following = false;
  /** Where the pointer came onto the trigger. */
  let arrived: Point | undefined;

  const cancel = (): void => {
    clearTimeout(waiting);
    waiting = undefined;
  };
  const after = (delay: number, run: () => void): void => {
    cancel();
    if (delay <= 0) run();
    else waiting = setTimeout(run, delay);
  };
  const open = (): void => after(options.openDelay(), options.onOpen);
  const close = (): void => after(options.closeDelay(), options.onClose);

  const follow = (panel: HTMLElement): (() => void) => {
    const listening = new AbortController();
    const { signal } = listening;
    let resting: ReturnType<typeof setTimeout> | undefined;
    /** Which of the two the pointer was last over, and where. */
    const hovered = options.trigger();
    let over = hovered?.matches(':hover') === true ? hovered : undefined;
    let from = arrived;
    following = true;

    const left = (): void => {
      clearTimeout(resting);
      over = undefined;
      from = undefined;
      close();
    };

    panel.ownerDocument.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType === 'touch') return;
        const point = { x: event.clientX, y: event.clientY };
        const trigger = options.trigger();
        const path = event.composedPath();
        const now = [trigger, panel].find(
          (element) => element instanceof Element && path.includes(element),
        );
        clearTimeout(resting);
        if (now instanceof Element) {
          cancel();
          over = now;
          from = point;
          return;
        }
        if (over === undefined) return;
        const towards = over === panel ? trigger : panel;
        const crossing =
          from !== undefined &&
          towards instanceof Element &&
          onTheWay(point, from, towards.getBoundingClientRect());
        if (crossing) resting = setTimeout(left, GAP_REST_MS);
        else left();
      },
      { signal, capture: true, passive: true },
    );
    panel.ownerDocument.documentElement.addEventListener(
      'pointerleave',
      () => {
        if (over !== undefined) left();
      },
      { signal },
    );
    return () => {
      following = false;
      listening.abort();
      clearTimeout(resting);
      cancel();
    };
  };

  return {
    open,
    close,
    cancel,
    onpointerenter: (event) => {
      if (event.pointerType === 'touch') return;
      arrived = { x: event.clientX, y: event.clientY };
      open();
    },
    onpointerleave: () => {
      // Once the panel is open, `follow` decides.
      if (!following) cancel();
    },
    follow,
  };
}
