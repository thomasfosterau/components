import type { Attachment } from 'svelte/attachments';
import type { DrawerSide } from './sizes.ts';

/** How far, in px, a finger moves before the gesture is decided as a swipe or not. */
const SLOP = 8;
/** Release speed, in px/ms toward the edge, that dismisses whatever the distance. */
export const FLICK = 0.5;
/** Window, in ms, of recent positions the release speed is measured over. */
export const WINDOW = 100;
/** Touches starting here never swipe: they edit, select or opt out. */
const IGNORE =
  'input, textarea, select, [contenteditable=""], [contenteditable="true"], [data-swipe-ignore]';

/** The axis a drawer leaves along, and which way along it (1: toward +x / +y). */
export interface SwipeDirection {
  readonly axis: 'x' | 'y';
  readonly sign: 1 | -1;
}

/** The way a drawer at `side` is swiped away: toward its own edge. */
export function swipeDirection(side: DrawerSide, rtl: boolean): SwipeDirection {
  if (side === 'top') return { axis: 'y', sign: -1 };
  if (side === 'bottom') return { axis: 'y', sign: 1 };
  const towardRight = (side === 'end') !== rtl;
  return { axis: 'x', sign: towardRight ? 1 : -1 };
}

/** Movement `(dx, dy)` measured toward the edge: positive dismisses, negative pulls back in. */
export function alongSwipe(direction: SwipeDirection, dx: number, dy: number): number {
  return direction.sign * (direction.axis === 'x' ? dx : dy);
}

/** A release `offset` px toward the edge at `velocity` px/ms dismisses a panel `size` px deep. */
export function swipeDismisses(offset: number, size: number, velocity: number): boolean {
  return offset > size / 2 || (offset > SLOP && velocity > FLICK);
}

interface Sample {
  readonly t: number;
  readonly along: number;
}

/** Speed toward the edge over the last `WINDOW` ms of `samples`, ending at `last`. */
const releaseVelocity = (samples: readonly Sample[], last: Sample): number => {
  const first = samples.find((sample) => last.t - sample.t <= WINDOW) ?? last;
  const elapsed = last.t - first.t;
  return elapsed <= 0 ? 0 : (last.along - first.along) / elapsed;
};

/** Whether a touch at `target` can start a swipe on `panel`. */
const canStart = (target: EventTarget | null, panel: HTMLElement, vertical: boolean): boolean => {
  if (!(target instanceof Element) || target.closest(IGNORE) !== null) return false;
  // The body scrolls vertically itself, so a top or bottom drawer swipes only from outside it.
  return !(vertical && target.closest('[data-dialog-body]') !== null && panel.contains(target));
};

export interface DrawerSwipeOptions {
  /** The drawer's edge, read when a touch begins. */
  readonly side: () => DrawerSide;
  /** Whether swiping is on, read when a touch begins. */
  readonly enabled: () => boolean;
  /** Called when a swipe is released past the threshold. */
  readonly onSwipe: () => void;
}

/**
 * Swipe-to-dismiss for a drawer panel, by touch only: the panel follows a
 * finger toward its edge (`translate`) and, released past half its depth or
 * flicked, calls `onSwipe`; otherwise it springs back. A touch that first
 * moves another way is left to scroll.
 */
export function drawerSwipe(options: DrawerSwipeOptions): Attachment<HTMLElement> {
  return (panel) => {
    let gesture:
      | {
          readonly id: number;
          readonly x: number;
          readonly y: number;
          readonly direction: SwipeDirection;
          swiping: boolean;
          samples: Sample[];
        }
      | undefined;

    const reset = (): void => {
      gesture = undefined;
      panel.style.translate = '';
      panel.removeAttribute('data-swiping');
    };

    const onDown = (event: PointerEvent): void => {
      if (event.pointerType !== 'touch' || !event.isPrimary || !options.enabled()) return;
      const side = options.side();
      if (!canStart(event.target, panel, side === 'top' || side === 'bottom')) return;
      const rtl = getComputedStyle(panel).direction === 'rtl';
      gesture = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        direction: swipeDirection(side, rtl),
        swiping: false,
        samples: [],
      };
    };

    const onMove = (event: PointerEvent): void => {
      if (gesture?.id !== event.pointerId) return;
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      const along = alongSwipe(gesture.direction, dx, dy);
      if (!gesture.swiping) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < SLOP) return;
        const across = gesture.direction.axis === 'x' ? dy : dx;
        if (along <= Math.abs(across)) {
          gesture = undefined;
          return;
        }
        gesture.swiping = true;
        panel.setAttribute('data-swiping', '');
        panel.setPointerCapture(event.pointerId);
      }
      const offset = Math.max(0, along);
      const shift = `${gesture.direction.sign * offset}px`;
      panel.style.translate = gesture.direction.axis === 'x' ? `${shift} 0` : `0 ${shift}`;
      gesture.samples = [
        ...gesture.samples.filter((sample) => event.timeStamp - sample.t <= WINDOW),
        { t: event.timeStamp, along },
      ];
    };

    const onUp = (event: PointerEvent): void => {
      if (gesture?.id !== event.pointerId) return;
      const { x, y, direction, swiping, samples } = gesture;
      reset();
      if (!swiping) return;
      const along = alongSwipe(direction, event.clientX - x, event.clientY - y);
      const velocity = releaseVelocity(samples, { t: event.timeStamp, along });
      const size = direction.axis === 'x' ? panel.offsetWidth : panel.offsetHeight;
      if (swipeDismisses(Math.max(0, along), size, velocity)) options.onSwipe();
    };

    const onCancel = (event: PointerEvent): void => {
      if (gesture?.id === event.pointerId) reset();
    };

    panel.addEventListener('pointerdown', onDown);
    panel.addEventListener('pointermove', onMove);
    panel.addEventListener('pointerup', onUp);
    panel.addEventListener('pointercancel', onCancel);
    return () => {
      panel.removeEventListener('pointerdown', onDown);
      panel.removeEventListener('pointermove', onMove);
      panel.removeEventListener('pointerup', onUp);
      panel.removeEventListener('pointercancel', onCancel);
    };
  };
}
