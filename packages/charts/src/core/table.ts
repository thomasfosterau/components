import {
  seriesChartExtension,
  type Channel,
  type ChartSpec,
  type Datum,
  type Encoding,
  type SeriesChartExtension,
  type UnsupportedMarkSpec,
} from '../spec/index.ts';
import { makeAccessor, type FieldValue } from './accessor.ts';
import { stackOf } from './stack.ts';
import type { DataRows } from './types.ts';

/** One column of a {@link DataTable}. */
export interface DataTableColumn {
  /** The encoding channels the column shows: one, or a range's start and end (`x` and `x2`). */
  readonly channels: ReadonlyArray<keyof Encoding>;
  /** The header: the channel's field, or a range's two fields joined by the range separator. */
  readonly header: string;
  /**
   * Present on a column the table computes rather than reads (spec 1.2,
   * whose `channels` is empty): `total`, a stacked bar's stack total, or
   * `percent`, a sector's share of the whole.
   */
  readonly derived?: 'total' | 'percent';
}

/**
 * A chart's data as a table: the text alternative every interpreter renders
 * beside its drawing (visually hidden), and in place of a mark it does not
 * know (visible). Every cell is text, formatted from its channel's declared
 * type, never by sniffing the value.
 */
export interface DataTable {
  /** The spec's `config.title`, for the table's caption. */
  readonly caption: string | undefined;
  readonly columns: ReadonlyArray<DataTableColumn>;
  /** One entry per data row, in data order, each with one cell per column. */
  readonly rows: ReadonlyArray<ReadonlyArray<string>>;
  /** Present on a layer's table (spec 1.2): its place among the document's layers, from 0. */
  readonly layer?: { readonly index: number; readonly count: number };
  readonly rowHeader?: boolean;
}

/** Options for {@link buildDataTable}. */
export interface DataTableOptions {
  /**
   * Joins a range's start and end, in its header and its cells.
   * @defaultValue ' to '
   */
  readonly rangeSeparator?: string | undefined;
  /**
   * The header of a stacked bar's total column (spec 1.2).
   * @defaultValue 'Total'
   */
  readonly totalHeader?: string | undefined;
  /**
   * The header of a sector's percentage column (spec 1.2).
   * @defaultValue 'Percent'
   */
  readonly percentHeader?: string | undefined;
  readonly formatValue?: ((value: number) => string) | undefined;
}

/** The default {@link DataTableOptions.rangeSeparator}. */
export const DEFAULT_RANGE_SEPARATOR = ' to ';

/** A column before its cells are read: its channels, each with its spec channel. */
type ColumnSource = ReadonlyArray<readonly [keyof Encoding, Channel]>;

/**
 * The column order for every mark but `tree`: each position with its range
 * end, then the `tree` channels (an unknown mark may use them), then colour,
 * size and opacity.
 */
const CHANNEL_GROUPS: ReadonlyArray<ReadonlyArray<keyof Encoding>> = [
  ['x', 'x2'],
  ['y', 'y2'],
  ['theta'],
  ['id'],
  ['label'],
  ['parent'],
  ['color'],
  ['size'],
  ['opacity'],
];

/** A `tree`'s columns: a node's name (its label, else its id), then its parent, then the rest. */
function treeGroups(encoding: Encoding): ReadonlyArray<ReadonlyArray<keyof Encoding>> {
  return [
    [encoding.label === undefined ? 'id' : 'label'],
    ['parent'],
    ['color'],
    ['size'],
    ['opacity'],
  ];
}

/** A `sector`'s columns: each slice's category, then its value, then the rest. */
const SECTOR_GROUPS: ReadonlyArray<ReadonlyArray<keyof Encoding>> = [
  ['color'],
  ['theta'],
  ['label'],
  ['size'],
  ['opacity'],
];

/** A computed column: its header, kind and one cell per row. */
interface DerivedColumn {
  readonly column: DataTableColumn;
  readonly cells: ReadonlyArray<string>;
}

/** A number as table text, without floating-point noise (`0.1 + 0.2` reads `0.3`). */
function formatNumber(value: number, options?: DataTableOptions): string {
  const rounded = Number(value.toPrecision(12));
  return options?.formatValue?.(rounded) ?? String(rounded);
}

/** A stacked bar's total column: each row's stack total, the sum of its position's measures; none when no stack has two rows. */
function totalColumn(
  spec: ChartSpec | UnsupportedMarkSpec,
  rows: DataRows,
  header: string,
  options?: DataTableOptions,
): DerivedColumn | undefined {
  const stack = spec.mark === 'bar' ? stackOf(spec) : undefined;
  const { x, y } = spec.encoding;
  if (stack === undefined || x === undefined || y === undefined) return undefined;
  const measureOf = makeAccessor(stack.axis === 'y' ? y : x);
  const positionOf = makeAccessor(stack.axis === 'y' ? x : y);
  const keys = rows.map((datum) => formatCell(positionOf(datum)));
  const totals = new Map<string, number>();
  const counts = new Map<string, number>();
  rows.forEach((datum, index) => {
    const value = measureOf(datum);
    const key = keys[index] ?? '';
    if (typeof value !== 'number') return;
    totals.set(key, (totals.get(key) ?? 0) + value);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });
  // A stack of one row is its own total: the column would repeat the measure.
  if (![...counts.values()].some((count) => count > 1)) return undefined;
  return {
    column: { channels: [], header, derived: 'total' },
    cells: keys.map((key) => {
      const total = totals.get(key);
      return total === undefined ? '' : formatNumber(total, options);
    }),
  };
}

/** A sector's percentage column: each slice's share of the positive total, to one decimal place. */
function percentColumn(
  spec: ChartSpec | UnsupportedMarkSpec,
  rows: DataRows,
  header: string,
): DerivedColumn | undefined {
  const { theta } = spec.encoding;
  if (spec.mark !== 'sector' || theta === undefined) return undefined;
  const valueOf = makeAccessor(theta);
  const values = rows.map((datum) => {
    const value = valueOf(datum);
    return typeof value === 'number' && value >= 0 ? value : undefined;
  });
  const total = values.reduce<number>((sum, value) => sum + (value ?? 0), 0);
  return {
    column: { channels: [], header, derived: 'percent' },
    cells: values.map((value) =>
      value === undefined || total === 0 ? '' : `${Number(((value / total) * 100).toFixed(1))}%`,
    ),
  };
}

/** A cell's text: dates as ISO 8601 (the date alone at UTC midnight), everything else as written. */
function formatCell(value: FieldValue): string {
  if (value === null) return '';
  if (!(value instanceof Date)) return String(value);
  const iso = value.toISOString();
  return iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : iso;
}

function formatDatum(
  value: FieldValue,
  channel: Channel,
  options: DataTableOptions | undefined,
): string {
  return typeof value === 'number' && channel.type === 'quantitative' && options?.formatValue
    ? options.formatValue(value)
    : formatCell(value);
}

/** The encoded channels of each group, dropping a group whose fields an earlier column already shows. */
function columnSources(
  encoding: Encoding,
  groups: ReadonlyArray<ReadonlyArray<keyof Encoding>>,
): ColumnSource[] {
  const shown = new Set<string>();
  return groups.flatMap((group) => {
    const source = group.flatMap((name) => {
      const channel = encoding[name];
      return channel === undefined ? [] : [[name, channel] as const];
    });
    const fields = source.map(([, channel]) => channel.field);
    if (source.length === 0 || fields.every((field) => shown.has(field))) return [];
    fields.forEach((field) => shown.add(field));
    return [source];
  });
}

/** A `tree`'s labels by id, so its parent column names each parent as its own row does; empty without a `label` channel. */
function parentLabels(
  spec: ChartSpec | UnsupportedMarkSpec,
  rows: DataRows,
): ReadonlyMap<string, string> {
  const { id, label } = spec.encoding;
  if (spec.mark !== 'tree' || id === undefined || label === undefined) return new Map();
  const idOf = makeAccessor(id);
  const labelOf = makeAccessor(label);
  return new Map(rows.map((datum) => [formatCell(idOf(datum)), formatCell(labelOf(datum))]));
}

function buildSeriesTable(
  spec: ChartSpec | UnsupportedMarkSpec,
  rows: DataRows,
  options: DataTableOptions | undefined,
  extension: SeriesChartExtension,
): DataTable | undefined {
  const { x, y, color } = spec.encoding;
  if (
    x === undefined ||
    y === undefined ||
    color === undefined ||
    (spec.mark !== 'line' && spec.mark !== 'area' && spec.mark !== 'bar')
  )
    return undefined;
  const categoryOf = makeAccessor(x);
  const valueOf = makeAccessor(y);
  const seriesOf = makeAccessor(color);
  const detected = [
    ...new Set(
      rows
        .map((row) => categoryOf(row))
        .filter((value) => value !== null)
        .map(String),
    ),
  ];
  const categories = spec.scales?.x?.domain?.map(String) ?? detected;
  const points = new Map<string, Array<{ readonly index: number; readonly value: number }>>();
  rows.forEach((row, rowIndex) => {
    const key = seriesOf(row);
    const value = valueOf(row);
    if (key === null || typeof value !== 'number') return;
    const index = typeof row['index'] === 'number' ? row['index'] : rowIndex;
    const entries = points.get(String(key)) ?? [];
    entries.push({ index, value });
    points.set(String(key), entries);
  });
  const values = extension.series.map(({ key }) =>
    categories.map((_, categoryIndex) => {
      const point = points.get(key)?.find((entry) => entry.index === categoryIndex);
      return point?.value ?? 0;
    }),
  );
  const formatted = (value: number): string =>
    options?.formatValue === undefined ? formatCell(value) : options.formatValue(value);
  const total = spec.mark === 'bar' && stackOf(spec) !== undefined && extension.series.length > 1;
  return {
    caption: spec.config?.title,
    columns: [
      { channels: ['x'], header: extension.categoryLabel ?? x.field },
      ...extension.series.map(({ label }) => ({
        channels: ['y'] as const,
        header: label,
      })),
      ...(total
        ? [
            {
              channels: [] as const,
              header: options?.totalHeader ?? 'Total',
              derived: 'total' as const,
            },
          ]
        : []),
    ],
    rows: categories.map((category, categoryIndex) => {
      const row = values.map((series) => series[categoryIndex] ?? 0);
      const cells = [category].concat(row.map(formatted));
      if (total) {
        cells.push(
          formatNumber(
            row.reduce((sum, value) => sum + value, 0),
            options,
          ),
        );
      }
      return cells;
    }),
    rowHeader: true,
  };
}

function migratedTable(
  spec: ChartSpec | UnsupportedMarkSpec,
  rows: DataRows,
  options: DataTableOptions | undefined,
): DataTable | undefined {
  const extension = seriesChartExtension(spec);
  return extension === undefined ? undefined : buildSeriesTable(spec, rows, options, extension);
}

/**
 * Builds a chart's data table from its spec and resolved rows: one column
 * per encoded channel (a range's `x` / `x2` or `y` / `y2` as one column,
 * "start to end"; a channel repeating an earlier column's field is left
 * out), one row per datum. A `tree` lists each node with its parent, by
 * label where the spec has a `label` channel. Each header is its channel's
 * field, each cell is formatted by the declared type (numbers as written,
 * dates as ISO 8601 or the date alone at UTC midnight, missing values empty),
 * and the caption is `config.title`. A stacked bar (spec 1.2's explicit
 * `stack`, or a `color` channel) adds a total column, each row's stack
 * total; a `sector` lists each slice's category and value, then a
 * percentage column, its share of the whole. Pure and DOM-free; it takes an
 * `UnsupportedMarkSpec` too, which is what the fallback renders.
 *
 * @throws {TypeError} when a datum value contradicts its channel's declared type.
 */
export function buildDataTable(
  spec: ChartSpec | UnsupportedMarkSpec,
  rows: DataRows,
  options?: DataTableOptions,
): DataTable {
  const migrated = migratedTable(spec, rows, options);
  if (migrated !== undefined) return migrated;
  const separator = options?.rangeSeparator ?? DEFAULT_RANGE_SEPARATOR;
  const sources = columnSources(
    spec.encoding,
    spec.mark === 'tree'
      ? treeGroups(spec.encoding)
      : spec.mark === 'sector'
        ? SECTOR_GROUPS
        : CHANNEL_GROUPS,
  );
  const derived = [
    totalColumn(spec, rows, options?.totalHeader ?? 'Total', options),
    percentColumn(spec, rows, options?.percentHeader ?? 'Percent'),
  ].filter((column): column is DerivedColumn => column !== undefined);
  const labels = parentLabels(spec, rows);
  const readers = sources.map((source) =>
    source.map(([name, channel]) => {
      const read = makeAccessor(channel);
      if (name !== 'parent' || labels.size === 0)
        return (datum: Datum) => formatDatum(read(datum), channel, options);
      return (datum: Datum) => {
        const parent = formatDatum(read(datum), channel, options);
        return labels.get(parent) ?? parent;
      };
    }),
  );
  return {
    caption: spec.config?.title,
    columns: [
      ...sources.map((source) => ({
        channels: source.map(([name]) => name),
        header: source.map(([, channel]) => channel.field).join(separator),
      })),
      ...derived.map(({ column }) => column),
    ],
    rows: rows.map((datum, index) => [
      ...readers.map((cell) =>
        cell
          .map((read) => read(datum))
          .filter((text) => text.length > 0)
          .join(separator),
      ),
      ...derived.map(({ cells }) => cells[index] ?? ''),
    ]),
  };
}

/** The default word naming a layer in {@link tableCaption}. */
export const DEFAULT_LAYER_LABEL = 'Layer';

/**
 * A table's caption text: its `caption`, and for a layer's table (spec 1.2)
 * which layer it is (`Sales: Layer 2 of 3`), so the tables of a layered
 * chart are told apart. Undefined for a single table without a caption.
 */
export function tableCaption(
  table: DataTable,
  layerLabel: string = DEFAULT_LAYER_LABEL,
): string | undefined {
  if (table.layer === undefined || table.layer.count < 2) return table.caption;
  const which = `${layerLabel} ${table.layer.index + 1} of ${table.layer.count}`;
  return table.caption === undefined ? which : `${table.caption}: ${which}`;
}
