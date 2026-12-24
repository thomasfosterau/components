/**
 * What a `PanelWorkspace` lends the `FloatingPanel`s inside it, and the
 * geometry of its Tile and Cascade arrangements.
 *
 * @module
 */

import { typedContext } from '../typed-context.ts';
import type { PanelRect, PanelSize, PanelStage } from './floating-panel.ts';

/** A panel as its workspace sees it. */
export interface WorkspacePanel {
  readonly title: () => string;
  readonly open: () => boolean;
  readonly stage: () => PanelStage;
  readonly z: () => number;
  readonly setRect: (rect: PanelRect) => void;
  readonly setStage: (stage: PanelStage) => void;
  /** Bring the panel to the front without moving focus. */
  readonly raise: () => void;
  /** Bring the panel to the front and move focus into it. */
  readonly activate: () => void;
  readonly close: () => void;
}

interface PanelWorkspaceContext {
  /** The area panels stay inside. */
  readonly boundary: () => HTMLElement | undefined;
  /** Called once a panel has gone to the tray, to move focus there. */
  readonly minimized: (panel: WorkspacePanel) => void;
  /** Join the workspace; the returned function leaves it. */
  readonly register: (panel: WorkspacePanel) => () => void;
}

const [getWorkspace, setWorkspace] = typedContext<PanelWorkspaceContext>();

/** Lend `workspace` to the panels below. */
export function setPanelWorkspace(workspace: PanelWorkspaceContext): void {
  setWorkspace(workspace);
}

/** The enclosing `PanelWorkspace`, if any. Call during component init. */
export const getPanelWorkspace = (): PanelWorkspaceContext | undefined => getWorkspace();

/** The gap, in pixels, between tiled panels and around them. */
/** An element's inner size, or nothing before it is mounted. */
export const innerSize = (element: HTMLElement | undefined): PanelSize => ({
  width: element?.clientWidth ?? 0,
  height: element?.clientHeight ?? 0,
});

export const TILE_GAP = 8;

/** The step, in pixels, between cascaded panels. */
export const CASCADE_STEP = 28;

/**
 * Lay `count` panels out in a grid filling the boundary, in reading order:
 * as many columns as rows, or one more, with no two panels overlapping.
 */
export function tileRects(count: number, bounds: PanelSize, gap = TILE_GAP): readonly PanelRect[] {
  if (count <= 0) {
    return [];
  }
  const columns = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / columns);
  const width = (bounds.width - gap * (columns + 1)) / columns;
  const height = (bounds.height - gap * (rows + 1)) / rows;
  return Array.from({ length: count }, (_, index) => ({
    x: gap + (index % columns) * (width + gap),
    y: gap + Math.floor(index / columns) * (height + gap),
    width,
    height,
  }));
}

/**
 * Stack `count` panels from the top-left corner, each one step down and
 * across from the last, sized so that the last still fits.
 */
export function cascadeRects(
  count: number,
  bounds: PanelSize,
  step = CASCADE_STEP,
): readonly PanelRect[] {
  if (count <= 0) {
    return [];
  }
  const offset = step * (count - 1);
  const width = Math.min(bounds.width, Math.max(bounds.width * 0.5, bounds.width - offset));
  const height = Math.min(bounds.height, Math.max(bounds.height * 0.5, bounds.height - offset));
  return Array.from({ length: count }, (_, index) => ({
    x: Math.min(step * index, bounds.width - width),
    y: Math.min(step * index, bounds.height - height),
    width,
    height,
  }));
}
