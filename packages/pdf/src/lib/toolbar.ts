import type { PdfZoom } from './document.ts';
import type { PdfLabels } from './labels.ts';

export interface ZoomChoice {
  readonly value: string;
  readonly label: string;
  readonly zoom: PdfZoom;
}

const PERCENTS = [50, 75, 100, 125, 150, 200, 300, 400] as const;

/** The zoom select's options: the fits, then fixed percentages. */
export const zoomChoices = (labels: PdfLabels): readonly ZoomChoice[] => [
  { value: 'auto', label: labels.autoZoomLabel, zoom: 'auto' },
  { value: 'page-width', label: labels.pageWidthLabel, zoom: 'page-width' },
  { value: 'page-fit', label: labels.pageFitLabel, zoom: 'page-fit' },
  ...PERCENTS.map((percent) => ({
    value: String(percent / 100),
    label: `${percent}%`,
    zoom: percent / 100,
  })),
];

/** The select value for `zoom`. */
export const zoomChoice = (zoom: PdfZoom, scale: number): string =>
  typeof zoom === 'number' ? String(Math.round(scale * 100) / 100) : zoom;

const FOCUSABLE = 'button:not([disabled]), select';

/** Left and Right (and Home and End) move focus between a toolbar's buttons and selects. */
export function moveFocus(event: KeyboardEvent & { currentTarget: HTMLElement }): void {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) {
    return;
  }
  const controls = [...event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)];
  const at = controls.indexOf(target);
  const next = {
    ArrowRight: controls[(at + 1) % controls.length],
    ArrowLeft: controls[(at - 1 + controls.length) % controls.length],
    Home: controls[0],
    End: controls.at(-1),
  }[event.key];
  if (next) {
    event.preventDefault();
    next.focus();
  }
}
