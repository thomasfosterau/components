import type { Channel, Mark, ScaleHint } from '../spec/index.ts';
import * as Match from 'effect/Match';
import * as Option from 'effect/Option';
import {
  scaleBand,
  scaleLinear,
  scaleOrdinal,
  scalePoint,
  scaleSqrt,
  scaleUtc,
  type ScaleBand,
  type ScaleLinear,
  type ScalePoint,
  type ScaleTime,
} from 'd3-scale';
import { makeAccessor, type FieldValue } from './accessor.ts';
import { parseDate } from './parse-date.ts';
import type { DataRows, DomainValue, ResolvedScale } from './types.ts';

/**
 * Default categorical palette (Tableau 10). Interpreters may override; the
 * core resolves concrete colours so geometry is directly drawable. Colours
 * repeat past ten categories, and the bundled interpreters draw uncoloured
 * marks in the first entry.
 */
export const CATEGORICAL_PALETTE: ReadonlyArray<string> = [
  '#4e79a7',
  '#f28e2c',
  '#e15759',
  '#76b7b4',
  '#59a14f',
  '#edc949',
  '#af7aa1',
  '#ff9da7',
  '#9c755f',
  '#bab0ab',
];

/** Default radius range (pixels) for the size channel on point marks. */
export const DEFAULT_RADIUS_RANGE: readonly [number, number] = [3, 12];

/** Default point radius when no size encoding is present. */
export const DEFAULT_POINT_RADIUS = 4;

/**
 * A positional scale bundle: the serialisable ResolvedScale plus the
 * underlying d3 scale, which tick computation and the geometry builders read.
 */
export type PositionalScale =
  | {
      readonly kind: 'linear';
      readonly resolved: ResolvedScale;
      readonly d3: ScaleLinear<number, number>;
    }
  | {
      readonly kind: 'utc';
      readonly resolved: ResolvedScale;
      readonly d3: ScaleTime<number, number>;
    }
  | { readonly kind: 'band'; readonly resolved: ResolvedScale; readonly d3: ScaleBand<string> }
  | { readonly kind: 'point'; readonly resolved: ResolvedScale; readonly d3: ScalePoint<string> };

/**
 * One source of a positional scale's domain: a layer's channel, mark and
 * rows. Every layer of a layered document (spec 1.2) shares its scales.
 */
export interface ScaleSource {
  readonly channel: Channel;
  readonly mark: Mark;
  readonly data: DataRows;
  /** The range end channel (`x2` / `y2`), whose values the domain covers too. */
  readonly rangeEnd?: Channel | undefined;
  /** A stacked mark's cumulative starts and ends, replacing the channel's values. */
  readonly extent?: ReadonlyArray<number> | undefined;
}

/**
 * Resolves a positional (x or y) scale from a channel's declared type.
 *
 * - `quantitative` → linear
 * - `temporal` → UTC time (UTC for cross-platform determinism)
 * - `ordinal`/`nominal` → band for bar and rect marks (they need bandwidth),
 *   point for the others (single positions)
 *
 * Band padding is 0.1 and point padding 0.5. A continuous `hint.domain` with
 * at least two entries supplies its first and last as the domain (otherwise
 * the data extent is used); a categorical one is used whole. `hint.zero`
 * (default `true` on a `bar` mark, else `false`) extends a linear domain to
 * include zero, and `hint.nice` rounds linear and UTC domains. A single-value
 * domain is padded (±1, or ±1 day), except a zero baseline uses [0, 1]. `extent`, when given, replaces a
 * quantitative channel's data values in the domain: a stacked mark's
 * cumulative starts and ends.
 */
export function resolvePositionalScale(
  channel: Channel,
  mark: Mark,
  pixelRange: readonly [number, number],
  data: DataRows,
  hint?: ScaleHint,
  rangeEnd?: Channel,
  extent?: ReadonlyArray<number>,
): PositionalScale {
  return resolveSharedPositionalScale(
    [{ channel, mark, data, rangeEnd, extent }],
    pixelRange,
    hint,
  );
}

export interface ColorScaleOptions {
  readonly domain?: ReadonlyArray<string> | undefined;
  readonly palette?: ReadonlyArray<string> | undefined;
  readonly overflowColor?: string | undefined;
}

/**
 * Resolves one positional scale shared by several layers, as
 * {@link resolvePositionalScale} does for one: the domain covers every
 * source's values, categories in first-seen order across the sources; a
 * categorical scale is a band when any source is a `bar` or `rect`; a linear
 * one includes zero by default when any source is a bar from the baseline.
 * The first source's channel type picks the scale kind (`parseSpec` makes the
 * layers agree).
 */
export function resolveSharedPositionalScale(
  sources: readonly [ScaleSource, ...ScaleSource[]],
  pixelRange: readonly [number, number],
  hint?: ScaleHint,
  defaultZero?: boolean,
): PositionalScale {
  return Match.value(sources[0].channel.type).pipe(
    Match.withReturnType<PositionalScale>(),
    Match.when('quantitative', () => resolveLinear(sources, pixelRange, hint, defaultZero)),
    Match.when('temporal', () => resolveUtc(sources, pixelRange, hint)),
    Match.whenOr('ordinal', 'nominal', () => resolveCategorical(sources, pixelRange, hint)),
    Match.exhaustive,
  );
}

function resolveLinear(
  sources: ReadonlyArray<ScaleSource>,
  pixelRange: readonly [number, number],
  hint?: ScaleHint,
  defaultZero?: boolean,
): PositionalScale {
  let domain: [number, number];

  const hintDomain = numericHintDomain(hint);
  if (hintDomain) {
    domain = hintDomain;
  } else {
    const values = sources.flatMap(
      (source) =>
        source.extent ??
        valuesOf(source.data, source.channel, source.rangeEnd).filter(
          (value): value is number => typeof value === 'number',
        ),
    );
    domain = values.length > 0 ? [Math.min(...values), Math.max(...values)] : [0, 1];
  }

  // Bars are drawn from a zero baseline, so their quantitative axis must
  // include zero; a range bar has its own start, so it does not. Otherwise
  // zero is opt-in via the spec hint.
  const onlyRanges = sources.every((source) => source.rangeEnd !== undefined);
  const includeZero =
    hint?.zero ??
    (onlyRanges
      ? false
      : (defaultZero ??
        sources.some((source) => source.mark === 'bar' && source.rangeEnd === undefined)));
  if (includeZero) {
    domain = [Math.min(domain[0], 0), Math.max(domain[1], 0)];
  }

  // Degenerate domain (single distinct value): pad so the scale is usable.
  if (domain[0] === domain[1]) {
    domain = includeZero && domain[0] === 0 ? [0, 1] : [domain[0] - 1, domain[1] + 1];
  }

  let d3Scale = scaleLinear().domain(domain).range(pixelRange);
  if (hint?.nice) {
    d3Scale = d3Scale.nice();
  }

  const [finalMin = domain[0], finalMax = domain[1]] = d3Scale.domain();
  const finalDomain: [number, number] = [finalMin, finalMax];
  return {
    kind: 'linear',
    d3: d3Scale,
    resolved: {
      kind: 'linear',
      domain: finalDomain,
      range: [...pixelRange],
      apply: (value) => (typeof value === 'number' ? d3Scale(value) : undefined),
      bandwidth: 0,
    },
  };
}

function resolveUtc(
  sources: ReadonlyArray<ScaleSource>,
  pixelRange: readonly [number, number],
  hint?: ScaleHint,
): PositionalScale {
  let domain: [Date, Date];

  const hintDomain = temporalHintDomain(hint);
  if (hintDomain) {
    domain = hintDomain;
  } else {
    const times = sources
      .flatMap((source) => valuesOf(source.data, source.channel, source.rangeEnd))
      .filter((value): value is Date => value instanceof Date)
      .map((value) => value.getTime());
    domain =
      times.length > 0
        ? [new Date(Math.min(...times)), new Date(Math.max(...times))]
        : [new Date(Date.UTC(2000, 0, 1)), new Date(Date.UTC(2000, 0, 2))];
  }

  // Degenerate domain: pad by one day either side.
  if (domain[0].getTime() === domain[1].getTime()) {
    const dayMs = 24 * 60 * 60 * 1000;
    domain = [new Date(domain[0].getTime() - dayMs), new Date(domain[1].getTime() + dayMs)];
  }

  let d3Scale = scaleUtc().domain(domain).range(pixelRange);
  if (hint?.nice) {
    d3Scale = d3Scale.nice();
  }

  const [finalStart = domain[0], finalEnd = domain[1]] = d3Scale.domain();
  const finalDomain: [Date, Date] = [finalStart, finalEnd];
  return {
    kind: 'utc',
    d3: d3Scale,
    resolved: {
      kind: 'utc',
      domain: finalDomain,
      range: [...pixelRange],
      apply: (value) => (value instanceof Date ? d3Scale(value) : undefined),
      bandwidth: 0,
    },
  };
}

/** Every value of `channel` and, for a range, of its end channel `rangeEnd`. */
function valuesOf(data: DataRows, channel: Channel, rangeEnd?: Channel): FieldValue[] {
  const accessors =
    rangeEnd === undefined
      ? [makeAccessor(channel)]
      : [makeAccessor(channel), makeAccessor(rangeEnd)];
  return data.flatMap((datum) => accessors.map((accessor) => accessor(datum)));
}

/** The marks that fill a categorical band rather than sit at a point. */
const BAND_MARKS: ReadonlySet<Mark> = new Set(['bar', 'rect']);

function resolveCategorical(
  sources: ReadonlyArray<ScaleSource>,
  pixelRange: readonly [number, number],
  hint?: ScaleHint,
): PositionalScale {
  const domain = sharedCategoricalDomain(sources, hint);

  if (sources.some((source) => BAND_MARKS.has(source.mark))) {
    const d3Scale = scaleBand<string>().domain(domain).range(pixelRange).padding(0.1);
    return {
      kind: 'band',
      d3: d3Scale,
      resolved: {
        kind: 'band',
        domain,
        range: [...pixelRange],
        apply: (value) => d3Scale(asCategory(value)),
        bandwidth: d3Scale.bandwidth(),
      },
    };
  }

  const d3Scale = scalePoint<string>().domain(domain).range(pixelRange).padding(0.5);
  return {
    kind: 'point',
    d3: d3Scale,
    resolved: {
      kind: 'point',
      domain,
      range: [...pixelRange],
      apply: (value) => d3Scale(asCategory(value)),
      bandwidth: 0,
    },
  };
}

/** The categories of every source, in first-seen order, or the hint's whole domain. */
function sharedCategoricalDomain(
  sources: ReadonlyArray<{ readonly channel: Channel; readonly data: DataRows }>,
  hint?: ScaleHint,
): string[] {
  if (hint?.domain && hint.domain.length > 0) {
    return hint.domain.map((value) => String(value));
  }
  return [...new Set(sources.flatMap((source) => categoricalDomain(source.channel, source.data)))];
}

/**
 * The default sequential ramp for a quantitative or temporal colour channel,
 * from low to high (a light to a dark blue). Interpreters may override.
 */
export const SEQUENTIAL_RAMP: readonly [string, string] = ['#c6dbef', '#08519c'];

const sequential = scaleLinear<string>()
  .domain([0, 1])
  .range([...SEQUENTIAL_RAMP])
  .clamp(true);

/** A normalised [0, 1] colour value as a colour on {@link SEQUENTIAL_RAMP}. */
export function sequentialColor(value: number): string {
  return sequential(value);
}

/**
 * Resolves the colour scale for a colour channel.
 *
 * - `ordinal`/`nominal` → categorical palette
 * - `quantitative`/`temporal` → normalised [0, 1] linear scale; the geometry
 *   builders colour marks along {@link SEQUENTIAL_RAMP}, and interpreters
 *   may map the normalised value onto their own gradient
 *
 * Categories take palette colours in first-seen order.
 */
export function resolveColorScale(
  channel: Channel,
  data: DataRows,
  options?: ColorScaleOptions,
): ResolvedScale {
  return resolveSharedColorScale([{ channel, data }], options);
}

/**
 * Resolves one colour scale shared by several layers (spec 1.2): the domain
 * covers every source's values, categories in first-seen order across the
 * sources. The first source's channel type picks the scale kind.
 */
export function resolveSharedColorScale(
  sources: readonly [
    { readonly channel: Channel; readonly data: DataRows },
    ...Array<{ readonly channel: Channel; readonly data: DataRows }>,
  ],
  options?: ColorScaleOptions,
): ResolvedScale {
  const { type } = sources[0].channel;
  if (type === 'ordinal' || type === 'nominal') {
    const detected = sharedCategoricalDomain(sources);
    const domain = options?.domain ? [...new Set([...options.domain, ...detected])] : detected;
    const palette =
      options?.palette !== undefined && options.palette.length > 0
        ? options.palette
        : CATEGORICAL_PALETTE;
    const range = domain.map((_, index) => {
      const color = palette[index];
      if (color !== undefined) return color;
      return options?.overflowColor ?? palette[index % palette.length]!;
    });
    const d3Scale = scaleOrdinal<string, string>().domain(domain).range(range);
    return {
      kind: 'ordinal',
      domain,
      range: domain.map((category) => d3Scale(category)),
      apply: (value) => d3Scale(asCategory(value)),
      bandwidth: 0,
    };
  }

  const values: number[] = [];
  for (const { channel, data } of sources) {
    const accessor = makeAccessor(channel);
    for (const datum of data) {
      const value = accessor(datum);
      if (typeof value === 'number') values.push(value);
      else if (value instanceof Date) values.push(value.getTime());
    }
  }
  const domain: [number, number] =
    values.length > 0 ? [Math.min(...values), Math.max(...values)] : [0, 1];
  const d3Scale = scaleLinear().domain(domain).range([0, 1]);
  return {
    kind: 'linear',
    domain,
    range: [0, 1],
    apply: (value) => {
      if (typeof value === 'number') return d3Scale(value);
      if (value instanceof Date) return d3Scale(value.getTime());
      return undefined;
    },
    bandwidth: 0,
  };
}

/**
 * Resolves the size scale for point marks: quantitative values map onto a
 * radius range with square-root scaling so symbol *area* is proportional to
 * the value. Only numeric (quantitative) values map; its `kind` reads
 * `'linear'`.
 */
export function resolveSizeScale(channel: Channel, data: DataRows): ResolvedScale {
  const accessor = makeAccessor(channel);
  const values: number[] = [];
  for (const datum of data) {
    const value = accessor(datum);
    if (typeof value === 'number') values.push(value);
  }
  const domain: [number, number] =
    values.length > 0 ? [Math.min(...values), Math.max(...values)] : [0, 1];
  const d3Scale = scaleSqrt().domain(domain).range(DEFAULT_RADIUS_RANGE);
  return {
    kind: 'linear',
    domain,
    range: [...DEFAULT_RADIUS_RANGE],
    apply: (value) => (typeof value === 'number' ? d3Scale(value) : undefined),
    bandwidth: 0,
  };
}

function numericHintDomain(hint?: ScaleHint): [number, number] | undefined {
  if (!hint?.domain || hint.domain.length < 2) return undefined;
  const [min, max] = [hint.domain[0], hint.domain[hint.domain.length - 1]];
  if (typeof min === 'number' && typeof max === 'number') return [min, max];
  return undefined;
}

function temporalHintDomain(hint?: ScaleHint): [Date, Date] | undefined {
  if (!hint?.domain || hint.domain.length < 2) return undefined;
  return Option.getOrUndefined(
    Option.all([
      Option.flatMap(Option.fromUndefinedOr(hint.domain.at(0)), parseDate),
      Option.flatMap(Option.fromUndefinedOr(hint.domain.at(-1)), parseDate),
    ]),
  );
}

function categoricalDomain(channel: Channel, data: DataRows, hint?: ScaleHint): string[] {
  if (hint?.domain && hint.domain.length > 0) {
    return hint.domain.map((value) => String(value));
  }
  const accessor = makeAccessor(channel);
  const seen = new Set<string>();
  const domain: string[] = [];
  for (const datum of data) {
    const value = accessor(datum);
    if (typeof value === 'string' && !seen.has(value)) {
      seen.add(value);
      domain.push(value);
    }
  }
  return domain;
}

function asCategory(value: DomainValue): string {
  return typeof value === 'string' ? value : String(value);
}
