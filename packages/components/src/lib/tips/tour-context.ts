/**
 * What a `Tour` hands the `TourAnchor`s inside it: which step is showing,
 * the step's copy and position, and the moves.
 *
 * Internal: not re-exported from the `tips` entry.
 *
 * @module
 */

import { getContext, setContext } from 'svelte';
import type { TipStack } from './tip-stack.ts';
import type { TipPlacement } from './types.ts';

/** One stop on a tour, shown beside the `TourAnchor` with the same `id`. */
export interface TourStep {
  /** Matches a `TourAnchor`'s `step`. */
  readonly id: string;
  /** The step's heading; names its dialog. */
  readonly title: string;
  /** Body text under the title. */
  readonly message?: string | undefined;
  /** Which side of the anchor the step sits on. Defaults to `'bottom'`. */
  readonly placement?: TipPlacement | undefined;
}

/** The strings a step shows, all props of `Tour`. */
export interface TourLabels {
  readonly next: string;
  readonly back: string;
  readonly done: string;
  readonly skip: string;
  readonly position: (step: number, total: number) => string;
}

/** The live tour, as a `TourAnchor` reads it. */
export interface TourContext {
  /** The tour's id, for the tip stack. */
  readonly id: string;
  readonly stack: TipStack;
  readonly labels: TourLabels;
  /** The step showing now, or `undefined` while the tour is not running. */
  current: () => TourStep | undefined;
  /** 1-based position of the current step among the mounted ones, and their count. */
  position: () => { readonly index: number; readonly total: number };
  /** Register a mounted anchor; returns its unregister. */
  mount: (step: string) => () => void;
  next: () => void;
  back: () => void;
  skip: () => void;
}

const TOUR_KEY = Symbol('@thomasfosterau/components:tour');

export function setTourContext(context: TourContext): void {
  setContext(TOUR_KEY, context);
}

export function getTourContext(): TourContext {
  const context = getContext<TourContext | undefined>(TOUR_KEY);
  if (context === undefined) throw new Error('A TourAnchor must be inside a Tour.');
  return context;
}
