import * as Array from 'effect/Array';
import * as Option from 'effect/Option';
import * as Predicate from 'effect/Predicate';
import * as Record from 'effect/Record';
import * as Result from 'effect/Result';
import * as Schema from 'effect/Schema';
import { LayerMark as LayerMarkSchema, Mark as MarkSchema } from './internal/mark.ts';
import {
  ChartSpec as ChartSpecSchema,
  LayerSpec as LayerSpecSchema,
  UnsupportedMarkSpec as UnsupportedMarkSpecSchema,
} from './internal/spec.ts';
import type { SpecDegradation, UnsupportedMark, ValidationResult } from './result.ts';
import {
  SPEC_VERSION,
  type Channel,
  type ChartDocument,
  type ChartSpec,
  type Encoding,
  type LayerSpec,
} from './types.ts';

/**
 * The Effect isolation boundary.
 *
 * Effect v4 Schema is a beta surface; it is used only inside this package.
 * Consumers get plain functions, plain types, and plain errors — nothing
 * Effect-flavoured crosses the package boundary.
 */

/**
 * Strict parse options, matching the emitted JSON Schema
 * (`additionalProperties: false`): unknown keys are rejected, and all
 * errors are collected so validation messages are complete.
 */
const parseOptions = { onExcessProperty: 'error', errors: 'all' } as const;

const decodeChartSpec = Schema.decodeUnknownResult(ChartSpecSchema, parseOptions);
const decodeLayerSpec = Schema.decodeUnknownResult(LayerSpecSchema, parseOptions);
const encodeChartSpec = Schema.encodeUnknownResult(ChartSpecSchema, parseOptions);
const encodeLayerSpec = Schema.encodeUnknownResult(LayerSpecSchema, parseOptions);

/**
 * Degrading parse options, for a newer `1.N` document only: unknown keys
 * are stripped (and reported as `ignored`) instead of rejected. The JSON
 * Schema stays strict; only the parsers degrade.
 */
const degradeOptions = { onExcessProperty: 'ignore', errors: 'all' } as const;

const decodeDegraded = Schema.decodeUnknownResult(ChartSpecSchema, degradeOptions);
const decodeDegradedLayers = Schema.decodeUnknownResult(LayerSpecSchema, degradeOptions);
const decodeUnsupported = Schema.decodeUnknownResult(UnsupportedMarkSpecSchema, degradeOptions);
const isKnownMark = Schema.is(MarkSchema);
const isKnownLayerMark = Schema.is(LayerMarkSchema);

/** The newest minor of major version 1 this interpreter knows (`SPEC_VERSION`, `'1.2'`). */
const NEWEST_KNOWN_MINOR = 2;

/** A `1.N` version string: no leading zeros, no suffix. */
const MINOR_VERSION = /^1\.(0|[1-9]\d*)$/;

/** Whether `version` is a `1.N` newer than every version this interpreter knows. */
function isNewerMinor(version: string): boolean {
  const match = MINOR_VERSION.exec(version);
  return match !== null && Number(match[1]) > NEWEST_KNOWN_MINOR;
}

/** The minor of a known spec version: `'1'` is 0. */
function minorOf(version: ChartSpec['specVersion']): number {
  return version === '1' ? 0 : Number(version.slice(2));
}

/** An error when `spec` declares a version before `minor`, which `what` needs. */
function needsMinor(
  spec: ChartSpec,
  minor: number,
  at: string,
  what: string,
): Option.Option<string> {
  return minorOf(spec.specVersion) < minor
    ? Option.some(`${at}: ${what} needs specVersion "1.${minor}"`)
    : Option.none();
}

/** A range channel and the start channel it pairs with. */
const RANGE_PAIRS = [
  ['x2', 'x'],
  ['y2', 'y'],
] as const;

/** The marks that take a range channel: `bar` from spec 1.1, `rule` and `rect` from 1.2. */
const isRangeMark = (mark: string): boolean => mark === 'bar' || mark === 'rule' || mark === 'rect';

/** The errors of one range channel, `end`, against its start channel. */
function rangePairErrors(
  spec: ChartSpec,
  end: 'x2' | 'y2',
  start: 'x' | 'y',
): ReadonlyArray<string> {
  const channel = spec.encoding[end];
  if (channel === undefined) return [];
  const startChannel = spec.encoding[start];
  const at = `["encoding"]["${end}"]`;
  return Array.getSomes([
    spec.specVersion === '1'
      ? Option.some(`${at}: range channels need specVersion "1.1"`)
      : Option.none(),
    isRangeMark(spec.mark)
      ? Option.none()
      : Option.some(`${at}: range channels are only valid with marks "bar", "rule" and "rect"`),
    startChannel === undefined
      ? Option.some(`${at}: needs "${start}" as the start of the range`)
      : startChannel.type === channel.type
        ? Option.none()
        : Option.some(`${at}: type must match "${start}" (${startChannel.type})`),
    isContinuous(channel) ? Option.none() : Option.some(`${at}: must be quantitative or temporal`),
  ]);
}

/** Whether a channel is continuous (`quantitative` or `temporal`). */
function isContinuous(channel: Channel): boolean {
  return channel.type === 'quantitative' || channel.type === 'temporal';
}

/**
 * The range channels' rules, which the schema cannot express (and the JSON
 * Schema therefore does not carry): a range channel (`x2` / `y2`) needs
 * spec version `'1.1'`, a `bar`, `rule` or `rect` mark, and its start
 * channel with the same `quantitative` or `temporal` type.
 */
function rangeErrors(spec: ChartSpec): ReadonlyArray<string> {
  return Array.flatMap(RANGE_PAIRS, ([end, start]) => rangePairErrors(spec, end, start));
}

/** The channels only the `tree` mark takes, and the positional ones it does not. */
const TREE_CHANNELS = ['id', 'parent', 'label'] as const;
const POSITIONAL_CHANNELS = ['x', 'y', 'x2', 'y2'] as const;

/** The names in `names` that `spec` encodes. */
function present(
  spec: ChartSpec,
  names: ReadonlyArray<keyof Encoding>,
): ReadonlyArray<keyof Encoding> {
  return Array.filter(names, (name) => spec.encoding[name] !== undefined);
}

/**
 * The `tree` mark's rules (spec 1.1): it needs `'1.1'` and `id` + `parent`,
 * takes no positional channel (position is laid out, not encoded), and its
 * channels and `tree` options are invalid on any other mark. The row-level
 * rules (unique ids, known parents, no cycles) need the rows, so the core
 * checks them when it lays the tree out.
 */
function treeErrors(spec: ChartSpec): ReadonlyArray<string> {
  if (spec.mark !== 'tree') {
    return Array.appendAll(
      Array.map(
        present(spec, TREE_CHANNELS),
        (name) => `["encoding"]["${name}"]: only valid with mark "tree"`,
      ),
      spec.tree === undefined ? [] : ['["tree"]: only valid with mark "tree"'],
    );
  }
  return Array.getSomes([
    spec.specVersion === '1'
      ? Option.some('["mark"]: "tree" needs specVersion "1.1"')
      : Option.none(),
    spec.encoding.id === undefined
      ? Option.some('["encoding"]["id"]: mark "tree" needs an id channel')
      : Option.none(),
    spec.encoding.parent === undefined
      ? Option.some('["encoding"]["parent"]: mark "tree" needs a parent channel')
      : Option.none(),
    ...Array.map(present(spec, POSITIONAL_CHANNELS), (name) =>
      Option.some(`["encoding"]["${name}"]: mark "tree" lays out position; it takes no "${name}"`),
    ),
  ]);
}

/**
 * The `sector` mark's rules (spec 1.2): it needs a quantitative `theta`
 * and takes no positional channel; `theta` and the `sector` options are
 * invalid on any other mark.
 */
function sectorErrors(spec: ChartSpec): ReadonlyArray<string> {
  if (spec.mark !== 'sector') {
    return Array.getSomes([
      spec.encoding.theta === undefined
        ? Option.none()
        : Option.some('["encoding"]["theta"]: only valid with mark "sector"'),
      spec.sector === undefined
        ? Option.none()
        : Option.some('["sector"]: only valid with mark "sector"'),
    ]);
  }
  const theta = spec.encoding.theta;
  return Array.getSomes([
    theta === undefined
      ? Option.some('["encoding"]["theta"]: mark "sector" needs a theta channel')
      : theta.type === 'quantitative'
        ? Option.none()
        : Option.some('["encoding"]["theta"]: must be quantitative'),
    ...Array.map(present(spec, POSITIONAL_CHANNELS), (name) =>
      Option.some(
        `["encoding"]["${name}"]: mark "sector" lays out position; it takes no "${name}"`,
      ),
    ),
  ]);
}

/**
 * The `rule` mark's shapes (spec 1.2): `x` alone (a line across the whole
 * plot height), `y` alone (across its width), or a segment: `x` to `x2` at
 * `y`, or `y` to `y2` at `x`.
 */
function ruleErrors(spec: ChartSpec): ReadonlyArray<string> {
  if (spec.mark !== 'rule') return [];
  const { x: firstChannel, y: secondChannel, x2, y2 } = spec.encoding;
  const given = [firstChannel, secondChannel, x2, y2]
    .map((channel) => channel !== undefined)
    .join();
  const valid = [
    'true,false,false,false',
    'false,true,false,false',
    'true,true,true,false',
    'true,true,false,true',
  ];
  return valid.includes(given)
    ? []
    : ['["encoding"]: mark "rule" needs x alone, y alone, x with x2 and y, or y with y2 and x'];
}

/**
 * The `rect` mark's rules (spec 1.2): it needs `x` and `y`; a continuous
 * axis spans its range channel (`x` to `x2`), a categorical one fills its
 * band (a heatmap cell).
 */
function rectErrors(spec: ChartSpec): ReadonlyArray<string> {
  if (spec.mark !== 'rect') return [];
  return Array.flatMap(RANGE_PAIRS, ([end, start]) => {
    const channel = spec.encoding[start];
    if (channel === undefined) return [`["encoding"]["${start}"]: mark "rect" needs "${start}"`];
    return isContinuous(channel) && spec.encoding[end] === undefined
      ? [`["encoding"]["${end}"]: mark "rect" needs "${end}" with a ${channel.type} "${start}"`]
      : [];
  });
}

/** Where `stack` may go: the axis a `bar` or `area` stacks its measure on, as the core does. */
function stackableAxis(spec: ChartSpec): Option.Option<'x' | 'y'> {
  const { x: firstChannel, y: secondChannel, x2, y2 } = spec.encoding;
  if (
    firstChannel === undefined ||
    secondChannel === undefined ||
    x2 !== undefined ||
    y2 !== undefined
  )
    return Option.none();
  if (spec.mark === 'area')
    return secondChannel.type === 'quantitative' ? Option.some('y') : Option.none();
  if (spec.mark !== 'bar') return Option.none();
  if (secondChannel.type === 'quantitative' && firstChannel.type !== 'quantitative')
    return Option.some('y');
  if (firstChannel.type === 'quantitative' && secondChannel.type !== 'quantitative')
    return Option.some('x');
  return Option.none();
}

/** `stack` (spec 1.2) is valid only on the quantitative measure of a `bar` or `area`. */
function stackErrors(spec: ChartSpec): ReadonlyArray<string> {
  const axis = stackableAxis(spec);
  return Array.flatMap(CHANNELS, (name) =>
    spec.encoding[name]?.stack === undefined || Option.contains(axis, name)
      ? []
      : [
          `["encoding"]["${name}"]["stack"]: only valid on the quantitative measure (x or y) of a "bar" or "area"`,
        ],
  );
}

/** The spec 1.2 features a spec of an earlier version may not use. */
function versionErrors(spec: ChartSpec): ReadonlyArray<string> {
  return Array.getSomes([
    spec.mark === 'rule' || spec.mark === 'rect' || spec.mark === 'sector'
      ? needsMinor(spec, 2, '["mark"]', `"${spec.mark}"`)
      : Option.none(),
    spec.sector === undefined ? Option.none() : needsMinor(spec, 2, '["sector"]', 'it'),
    spec.encoding.theta === undefined
      ? Option.none()
      : needsMinor(spec, 2, '["encoding"]["theta"]', 'it'),
    ...Array.map(CHANNELS, (name) =>
      spec.encoding[name]?.stack === undefined
        ? Option.none()
        : needsMinor(spec, 2, `["encoding"]["${name}"]["stack"]`, 'it'),
    ),
  ]);
}

/** Every channel name, for rules that look at each channel. */
const CHANNELS: ReadonlyArray<keyof Encoding> = [
  'x',
  'y',
  'x2',
  'y2',
  'id',
  'parent',
  'label',
  'theta',
  'color',
  'size',
  'opacity',
];

/** The cross-field errors of a decoded single-mark spec. */
function crossFieldErrors(value: ChartSpec): ReadonlyArray<string> {
  return [
    ...versionErrors(value),
    ...rangeErrors(value),
    ...treeErrors(value),
    ...sectorErrors(value),
    ...ruleErrors(value),
    ...rectErrors(value),
    ...stackErrors(value),
  ];
}

/** Layer `index` of `doc` as a single-mark spec, its data its own or the document's (else none). */
export function layerAsSpec(doc: LayerSpec, index: number): ChartSpec {
  const layer = doc.layer[index] ?? doc.layer[0];
  const { layer: _layers, data, ...shared } = doc;
  return {
    ...shared,
    mark: layer.mark,
    encoding: layer.encoding,
    data: layer.data ?? data ?? { values: [] },
  };
}

/** The channels every layer must give the same declared type, since their scales are shared. */
const SHARED_CHANNELS = ['x', 'y', 'color'] as const;

/**
 * A layered document's rules: each layer obeys the single-mark rules
 * (reported under `["layer"][i]`) and has data, its own or the document's;
 * and every layer's `x`, `y` and `color` has the first such channel's type,
 * since the layers share those scales.
 */
function layerErrors(doc: LayerSpec): ReadonlyArray<string> {
  const perLayer = doc.layer.flatMap((layer, index) => {
    const at = `["layer"][${index}]`;
    return [
      ...crossFieldErrors(layerAsSpec(doc, index)).map((error) => `${at}${error}`),
      ...(layer.data === undefined && doc.data === undefined
        ? [`${at}["data"]: a layer needs data, its own or the document's`]
        : []),
    ];
  });
  const shared = SHARED_CHANNELS.flatMap((name) => {
    const first = doc.layer.find((layer) => layer.encoding[name] !== undefined)?.encoding[name];
    return doc.layer.flatMap((layer, index) => {
      const channel = layer.encoding[name];
      return first === undefined || channel === undefined || channel.type === first.type
        ? []
        : [
            `["layer"][${index}]["encoding"]["${name}"]: type must match the other layers' "${name}" (${first.type}), since they share its scale`,
          ];
    });
  });
  return [...perLayer, ...shared];
}

/** A failed result from a decode error. */
function failure(error: { readonly message: string }): ValidationResult {
  return { ok: false, errors: [error.message] };
}

/** The result of a decoded document and its cross-field errors. */
function checked(
  value: ChartDocument,
  errors: ReadonlyArray<string>,
  degradation?: SpecDegradation,
): ValidationResult {
  return Array.match(errors, {
    onEmpty: (): ValidationResult =>
      degradation === undefined ? { ok: true, value } : { ok: true, value, degradation },
    onNonEmpty: (all): ValidationResult => ({ ok: false, errors: all }),
  });
}

/** Whether a JSON value is a layered document: an object with a `layer` key. */
function isLayerInput(input: unknown): boolean {
  return Predicate.isObject(input) && !globalThis.Array.isArray(input) && 'layer' in input;
}

/**
 * The paths of the keys of `input` that `output` dropped, in the error
 * messages' `["a"]["b"]` form. Arrays are not walked: the only objects in
 * them are data rows (records, which keep every key) and layers, which
 * {@link decodeNewerLayers} walks itself.
 */
function droppedPaths(input: unknown, output: unknown, at: string): ReadonlyArray<string> {
  if (!Predicate.isObject(input) || !Predicate.isObject(output) || globalThis.Array.isArray(input))
    return [];
  return Array.flatMap(Record.keys(input), (key) => {
    const path = `${at}["${key}"]`;
    return key in output ? droppedPaths(input[key], output[key], path) : [path];
  });
}

/** The value at `key` of a JSON object, or `undefined` for anything else. */
function fieldOf(input: unknown, key: string): unknown {
  return Predicate.isObject(input) && !globalThis.Array.isArray(input) ? input[key] : undefined;
}

/** The declared `specVersion` when it is a `1.N` newer than every version this interpreter knows. */
function newerMinorOf(input: unknown): Option.Option<string> {
  const version = fieldOf(input, 'specVersion');
  return Predicate.isString(version) && isNewerMinor(version)
    ? Option.some(version)
    : Option.none();
}

/** The failed result for an unknown mark: the spec's known fields, for the data-table fallback. */
function unsupportedMark(
  candidate: unknown,
  mark: string,
  declaredVersion: string,
  ignoredBefore: ReadonlyArray<string>,
): ValidationResult {
  return Result.match(decodeUnsupported(candidate), {
    onSuccess: (spec): ValidationResult => ({
      ok: false,
      errors: [
        `["mark"]: "${mark}" is not a mark this interpreter knows (the spec declares specVersion "${declaredVersion}")`,
      ],
      unsupported: {
        spec,
        degradation: {
          declaredVersion,
          ignored: [...ignoredBefore, ...droppedPaths(candidate, spec, '')],
        },
      },
    }),
    onFailure: failure,
  });
}

/**
 * Parses a newer `1.N` single-mark document as the newest version this
 * interpreter knows: unknown keys are stripped and reported, the version
 * is normalised to `SPEC_VERSION`, and an unknown mark becomes a failed
 * result carrying the `unsupported` spec, for the data-table fallback.
 */
function decodeNewerMinor(input: unknown, declaredVersion: string): ValidationResult {
  const candidate = Predicate.isObject(input) ? { ...input, specVersion: SPEC_VERSION } : input;
  const mark = fieldOf(input, 'mark');
  if (Predicate.isString(mark) && !isKnownMark(mark)) {
    return unsupportedMark(candidate, mark, declaredVersion, []);
  }
  return Result.match(decodeDegraded(candidate), {
    onSuccess: (value) =>
      checked(value, crossFieldErrors(value), {
        declaredVersion,
        ignored: droppedPaths(candidate, value, ''),
      }),
    onFailure: failure,
  });
}

/**
 * Parses a newer `1.N` layered document: layers whose mark this
 * interpreter does not know are dropped (each listed as `["layer"][i]` in
 * `degradation.ignored`), and the rest read as {@link decodeNewerMinor}
 * reads a single mark. When no layer's mark is known, the first layer is
 * the `unsupported` spec, so its data shows as a table.
 */
function decodeNewerLayers(input: unknown, declaredVersion: string): ValidationResult {
  const record = Predicate.isObject(input) ? input : {};
  const layers = fieldOf(input, 'layer');
  if (!globalThis.Array.isArray(layers)) return decodeNewerMinor(input, declaredVersion);
  const indexed = layers.map((layer: unknown, index) => ({ layer, index }));
  const known = indexed.filter(({ layer }) => {
    const mark = fieldOf(layer, 'mark');
    return !Predicate.isString(mark) || isKnownLayerMark(mark);
  });
  const droppedLayers = indexed
    .filter((entry) => !known.includes(entry))
    .map(({ index }) => `["layer"][${index}]`);
  const { layer: _layers, ...rest } = record;
  if (Array.isReadonlyArrayEmpty(known)) {
    const first: unknown = layers[0];
    const mark = fieldOf(first, 'mark');
    const firstFields = Predicate.isObject(first) ? first : {};
    const candidate = {
      ...Record.filter(rest, (_, key) => isSharedKey(key)),
      ...firstFields,
      specVersion: SPEC_VERSION,
    };
    return unsupportedMark(candidate, String(mark), declaredVersion, droppedLayers.slice(1));
  }
  const candidate = { ...rest, specVersion: SPEC_VERSION, layer: known.map(({ layer }) => layer) };
  return Result.match(decodeDegradedLayers(candidate), {
    onSuccess: (value) =>
      checked(value, layerErrors(value), {
        declaredVersion,
        ignored: [
          ...droppedPaths({ ...rest, specVersion: SPEC_VERSION }, value, ''),
          ...droppedLayers,
          ...known.flatMap(({ layer, index }, position) =>
            droppedPaths(layer, value.layer[position], `["layer"][${index}]`),
          ),
        ],
      }),
    onFailure: failure,
  });
}

/** The document keys a layered one shares with each of its layers. */
const isSharedKey = (key: string): boolean =>
  key === 'scales' || key === 'config' || key === 'extensions' || key === 'data';

/** The strict parse of a known-version document (and the rejection of anything else). */
function decodeStrict(input: unknown): ValidationResult {
  if (isLayerInput(input)) {
    return Result.match(decodeLayerSpec(input), {
      onSuccess: (value) => checked(value, layerErrors(value)),
      onFailure: failure,
    });
  }
  return Result.match(decodeChartSpec(input), {
    onSuccess: (value) => checked(value, crossFieldErrors(value)),
    onFailure: failure,
  });
}

function decode(input: unknown): ValidationResult {
  return Option.match(newerMinorOf(input), {
    onNone: () => decodeStrict(input),
    onSome: (version) =>
      isLayerInput(input) ? decodeNewerLayers(input, version) : decodeNewerMinor(input, version),
  });
}

/** Whether a chart document is layered (spec 1.2). */
export function isLayerSpec(doc: ChartDocument): doc is LayerSpec {
  return 'layer' in doc;
}

export type { SpecDegradation, UnsupportedMark, ValidationResult } from './result.ts';

/** Thrown when a value is not a valid portable chart spec. */
export class SpecValidationError extends Error {
  override readonly name: string = 'SpecValidationError';

  constructor(message: string) {
    super(message);
  }
}

/**
 * Thrown by {@link parseSpec} for a newer `1.N` document whose mark this
 * interpreter does not know. It is a {@link SpecValidationError}, so a
 * caller that only catches that one keeps working; `unsupported` carries
 * the spec for the data-table fallback.
 */
export class UnsupportedMarkError extends SpecValidationError {
  override readonly name: string = 'UnsupportedMarkError';
  /** The document's known fields and what the degrading parse dropped. */
  readonly unsupported: UnsupportedMark;

  constructor(message: string, unsupported: UnsupportedMark) {
    super(message);
    this.unsupported = unsupported;
  }
}

/**
 * Parses an unknown JSON value into a {@link ChartDocument}: a single-mark
 * {@link ChartSpec}, or a layered one (`isLayerSpec`). A newer `1.N`
 * document is read as the newest version this interpreter knows, its
 * unknown keys ignored; use {@link validateSpec} to learn which.
 *
 * @throws {UnsupportedMarkError} when the value is a newer `1.N` document whose mark is unknown.
 * @throws {SpecValidationError} when the value is not a valid spec.
 */
export function parseSpec(input: unknown): ChartDocument {
  const result = decode(input);
  if (result.ok) return result.value;
  const message = result.errors.join('\n');
  throw result.unsupported === undefined
    ? new SpecValidationError(message)
    : new UnsupportedMarkError(message, result.unsupported);
}

/**
 * Validates an unknown JSON value against the portable chart spec,
 * returning a result instead of throwing. `'1'`, `'1.1'` and `'1.2'`
 * documents are read strictly; a newer `1.N` one degrades (see {@link ValidationResult}).
 * On failure `errors` currently holds one string describing every problem
 * found, each with its path.
 */
export function validateSpec(input: unknown): ValidationResult {
  return decode(input);
}

/**
 * Encodes a {@link ChartDocument} back to a plain JSON-safe value, suitable
 * for persisting (e.g. into rich-text node attrs).
 *
 * @throws {SpecValidationError} when `spec` does not satisfy the schema.
 */
export function encodeSpec(spec: ChartDocument): unknown {
  const encoded: Result.Result<unknown, Schema.SchemaError> = isLayerSpec(spec)
    ? encodeLayerSpec(spec)
    : encodeChartSpec(spec);
  return Result.getOrThrowWith(encoded, (error) => new SpecValidationError(error.message));
}
