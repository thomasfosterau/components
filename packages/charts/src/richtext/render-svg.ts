import * as Match from 'effect/Match';
import {
  CATEGORICAL_PALETTE,
  outlineText,
  tableCaption,
  VISUALLY_HIDDEN_STYLE,
  type ChartContext,
  type DataTable,
  type Geometry,
  type SectorGeometry,
  type Tick,
  type TreeGeometry,
  type TreeOutlineNode,
} from '../core/index.ts';

/** Options for {@link renderContextToSvg}. */
export interface RenderSvgOptions {
  /** Chart title rendered above the plot, and the SVG's accessible name. */
  readonly title?: string | undefined;
  /**
   * The SVG's accessible name when there is no `title`, as the Svelte
   * interpreter's `tableLabel` is.
   * @defaultValue 'Chart data'
   */
  readonly label?: string | undefined;
  /** Class attribute for the root <svg> element. */
  readonly className?: string | undefined;
}

const AXIS_COLOR = '#9ca3af';
const LABEL_COLOR = '#4b5563';
const TITLE_COLOR = '#111827';
const FONT = 'font-family="system-ui, sans-serif"';
const DEFAULT_COLOR = CATEGORICAL_PALETTE[0]!;
const DEFAULT_LABEL = 'Chart data';

/**
 * Renders a computed ChartContext to an SVG string.
 *
 * Pure string building — no DOM required — so it works in the rich-text
 * NodeView (via innerHTML), in server-side rendering, and in headless tests.
 * The SVG uses a viewBox so it scales to its container via CSS. The root is
 * `<svg role="img" aria-label="…" viewBox="…">`, named by `title` (also drawn
 * as `<text>`, which `role="img"` hides), else by `label`, as the Svelte
 * interpreter names it; the name, title, class and tick labels are XML-escaped.
 */
export function renderContextToSvg(context: ChartContext, options?: RenderSvgOptions): string {
  const { outer, margins } = context.dimensions;
  const parts: string[] = [];

  const classAttr = options?.className ? ` class="${escapeXml(options.className)}"` : '';
  const name = options?.title || (options?.label ?? DEFAULT_LABEL);
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${outer.width} ${outer.height}"${classAttr} ` +
      `role="img" aria-label="${escapeXml(name)}">`,
  );

  if (options?.title) {
    parts.push(
      `<text x="${outer.width / 2}" y="${margins.top / 2}" text-anchor="middle" dominant-baseline="middle" ` +
        `${FONT} font-size="14" font-weight="600" fill="${TITLE_COLOR}">${escapeXml(options.title)}</text>`,
    );
  }

  // Plot group: geometry and axes are in plot coordinates.
  parts.push(`<g transform="translate(${margins.left},${margins.top})">`);
  if (hasAxes(context)) parts.push(renderAxes(context));
  // Colour is data, so forced colours (Windows High Contrast) must not repaint the marks.
  parts.push(
    '<g style="forced-color-adjust:none">',
    ...context.layers.map((geometry) => renderGeometry(geometry)),
    '</g>',
  );
  parts.push('</g>');

  parts.push('</svg>');
  return parts.filter((part) => part.length > 0).join('');
}

/** Whether a chart draws axes: any layer on the x / y scales (`tree` and `sector` lay themselves out). */
function hasAxes(context: ChartContext): boolean {
  return context.layers.some((geometry) => geometry.mark !== 'tree' && geometry.mark !== 'sector');
}

function renderAxes(context: ChartContext): string {
  const { plot } = context.dimensions;
  const parts: string[] = [];

  // Axis lines.
  parts.push(
    `<line x1="0" y1="${plot.height}" x2="${plot.width}" y2="${plot.height}" stroke="${AXIS_COLOR}"/>`,
  );
  parts.push(`<line x1="0" y1="0" x2="0" y2="${plot.height}" stroke="${AXIS_COLOR}"/>`);

  // X ticks: below the plot.
  for (const tick of context.ticks.x ?? []) {
    parts.push(renderXTick(tick, plot.height));
  }
  // Y ticks: left of the plot.
  for (const tick of context.ticks.y ?? []) {
    parts.push(renderYTick(tick));
  }

  return parts.join('');
}

function renderXTick(tick: Tick, plotHeight: number): string {
  return (
    `<g transform="translate(${tick.position},${plotHeight})">` +
    `<line y2="6" stroke="${AXIS_COLOR}"/>` +
    `<text y="18" text-anchor="middle" ${FONT} font-size="11" fill="${LABEL_COLOR}">${escapeXml(tick.label)}</text>` +
    '</g>'
  );
}

function renderYTick(tick: Tick): string {
  return (
    `<g transform="translate(0,${tick.position})">` +
    `<line x2="-6" stroke="${AXIS_COLOR}"/>` +
    `<text x="-10" text-anchor="end" dominant-baseline="middle" ${FONT} font-size="11" fill="${LABEL_COLOR}">${escapeXml(tick.label)}</text>` +
    '</g>'
  );
}

function renderGeometry(geometry: Geometry): string {
  return Match.value(geometry).pipe(
    Match.withReturnType<string>(),
    Match.discriminatorsExhaustive('mark')({
      line: (drawn) =>
        drawn.series
          .filter((series) => series.path.length > 0)
          .map(
            (series) =>
              `<path d="${series.path}" fill="none" stroke="${series.color ?? DEFAULT_COLOR}" stroke-width="2"/>`,
          )
          .join(''),
      area: (drawn) =>
        drawn.series
          .filter((series) => series.path.length > 0)
          .map(
            (series) =>
              `<path d="${series.path}" fill="${series.color ?? DEFAULT_COLOR}" fill-opacity="0.7" stroke="none"/>`,
          )
          .join(''),
      bar: (drawn) =>
        drawn.bars
          .map(
            (bar) =>
              `<rect x="${bar.x}" y="${bar.y}" width="${bar.width}" height="${bar.height}" fill="${bar.color ?? DEFAULT_COLOR}"/>`,
          )
          .join(''),
      rect: (drawn) =>
        drawn.rects
          .map(
            (rect) =>
              `<rect x="${rect.x}" y="${rect.y}" width="${rect.width}" height="${rect.height}" fill="${rect.color ?? DEFAULT_COLOR}"/>`,
          )
          .join(''),
      rule: (drawn) =>
        drawn.rules
          .map(
            (rule) =>
              `<line x1="${rule.x1}" y1="${rule.y1}" x2="${rule.x2}" y2="${rule.y2}" stroke="${rule.color ?? RULE_COLOR}" stroke-width="1.5"/>`,
          )
          .join(''),
      sector: renderSectors,
      tree: renderTree,
      point: (drawn) =>
        drawn.points
          .map(
            (point) =>
              `<circle cx="${point.cx}" cy="${point.cy}" r="${point.r}" fill="${point.color ?? DEFAULT_COLOR}"/>`,
          )
          .join(''),
    }),
  );
}

const LINK_COLOR = '#9ca3af';
const RULE_COLOR = '#374151';

/** A `sector` mark (spec 1.2): its slices around the pie's centre, each edged in white. */
function renderSectors(geometry: SectorGeometry): string {
  const slices = geometry.sectors.map(
    (slice, index) =>
      `<path d="${slice.path}" fill="${slice.color ?? CATEGORICAL_PALETTE[index % CATEGORICAL_PALETTE.length]}" stroke="#ffffff"/>`,
  );
  return `<g transform="translate(${geometry.center.x},${geometry.center.y})">${slices.join('')}</g>`;
}

/** A `tree` mark (spec 1.1): links under the node boxes, each box labelled. */
function renderTree(geometry: TreeGeometry): string {
  const links = geometry.links.map(
    (link) => `<path d="${link.path}" fill="none" stroke="${LINK_COLOR}"/>`,
  );
  const nodes = geometry.nodes.map(
    (node) =>
      `<g><rect x="${node.x}" y="${node.y}" width="${node.width}" height="${node.height}" rx="4" fill="#ffffff" ` +
      `stroke="${node.color ?? DEFAULT_COLOR}" stroke-width="1.5"/>` +
      `<text x="${node.x + node.width / 2}" y="${node.y + node.height / 2}" text-anchor="middle" dominant-baseline="middle" ` +
      `${FONT} font-size="11" fill="${TITLE_COLOR}">${escapeXml(node.label)}</text></g>`,
  );
  return [...links, ...nodes].join('');
}

function outlineList(nodes: ReadonlyArray<TreeOutlineNode>): string {
  const items = nodes.map(
    (node) =>
      `<li>${escapeXml(outlineText(node))}${node.children.length > 0 ? outlineList(node.children) : ''}</li>`,
  );
  return `<ul>${items.join('')}</ul>`;
}

/**
 * A tree's text alternative as an HTML string: the hierarchy as a nested
 * list in depth-first order, visually hidden. Place it after the SVG from
 * {@link renderContextToSvg}: the SVG is `role="img"`, whose children are
 * presentational. Empty for every other mark.
 */
export function renderTreeOutline(context: ChartContext): string {
  if (context.geometry.mark !== 'tree') return '';
  return `<div style="${VISUALLY_HIDDEN_STYLE}" data-chart-outline="">${outlineList(context.geometry.outline)}</div>`;
}

/** Options for {@link renderDataTable}. */
export interface RenderDataTableOptions {
  /**
   * Visually hide the table (the text alternative beside a drawing) rather
   * than show it (the fallback for a mark this interpreter does not know).
   * @defaultValue false
   */
  readonly hidden?: boolean | undefined;
  /**
   * The word naming a layer in a layered chart's table captions (spec 1.2).
   * @defaultValue 'Layer'
   */
  readonly layerLabel?: string | undefined;
}

/**
 * A chart's data table (from `buildDataTable`, or `resolveChart`'s `table`)
 * as an HTML string: a `<table data-chart-table>` with the caption, a
 * header row of `<th scope="col">` and one row per datum, every text
 * escaped. Place the hidden form after the SVG from
 * {@link renderContextToSvg}, whose `role="img"` hides its children.
 */
export function renderDataTable(table: DataTable, options?: RenderDataTableOptions): string {
  const style = options?.hidden ? ` style="${VISUALLY_HIDDEN_STYLE}"` : '';
  const captionText = tableCaption(table, options?.layerLabel);
  const caption = captionText === undefined ? '' : `<caption>${escapeXml(captionText)}</caption>`;
  const head = table.columns.map((column) => `<th scope="col">${escapeXml(column.header)}</th>`);
  const body = table.rows.map(
    (row) =>
      `<tr>${row
        .map((cell, index) =>
          table.rowHeader === true && index === 0
            ? `<th scope="row">${escapeXml(cell)}</th>`
            : `<td>${escapeXml(cell)}</td>`,
        )
        .join('')}</tr>`,
  );
  return (
    `<table${style} data-chart-table="">${caption}` +
    `<thead><tr>${head.join('')}</tr></thead><tbody>${body.join('')}</tbody></table>`
  );
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}
