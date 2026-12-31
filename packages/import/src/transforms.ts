/**
 * The registry of an app's own transforms, which a spec's `custom` mappings
 * name. A value the app makes and passes in, never module state.
 *
 * @module
 */

import * as Effect from 'effect/Effect';
import * as Option from 'effect/Option';
import * as Predicate from 'effect/Predicate';
import * as Record from 'effect/Record';
import * as Schema from 'effect/Schema';
import type { CustomMapping } from './spec.ts';
import type { SourceCell } from './table.ts';

/** One transform of an app's own: several cells and some arguments in, the field's value out. */
export interface Transform<Args> {
  /** Decodes the mapping's `args`; `Schema.Undefined` for a transform that takes none. */
  readonly args: Schema.Decoder<Args>;
  /**
   * The field's value on one row, from the mapping's columns in their order.
   * `null` is no value; a rejection is an issue with the row, with the
   * error's message. `signal` aborts when the import is cancelled.
   */
  readonly run: (
    values: ReadonlyArray<SourceCell>,
    args: Args,
    signal: AbortSignal,
  ) => Promise<Schema.Json>;
}

/** A transform with its arguments decoded: ready to run on each row. */
export type PreparedTransform = (
  values: ReadonlyArray<SourceCell>,
) => Effect.Effect<Schema.Json, string>;

/** An app's transforms by name, from {@link makeTransforms}. */
export interface Transforms {
  /** Decodes a mapping's `args` for the transform it names; none when there is no such transform. */
  readonly prepare: (
    mapping: CustomMapping,
  ) => Option.Option<Effect.Effect<PreparedTransform, Schema.SchemaError>>;
}

const messageOf = (cause: unknown): string =>
  Predicate.isError(cause) ? cause.message : String(cause);

const prepareWith =
  <Args>(transform: Transform<Args>) =>
  ({ args }: CustomMapping): Effect.Effect<PreparedTransform, Schema.SchemaError> =>
    Effect.map(
      Schema.decodeEffect(transform.args)(args),
      (decoded): PreparedTransform =>
        (values) =>
          Effect.tryPromise({
            try: (signal) => transform.run(values, decoded, signal),
            catch: messageOf,
          }),
    );

/**
 * Registers an app's own transforms, by the name a `custom` mapping gives.
 *
 * ```ts
 * const transforms = makeTransforms({
 *   country: {
 *     args: Schema.Struct({ fallback: Schema.String }),
 *     run: async ([code], { fallback }, signal) => (await lookup(code, signal)) ?? fallback,
 *   },
 * });
 * applyMapping(target, spec, table, { transforms });
 * ```
 */
export const makeTransforms = <Args extends Readonly<Record<string, unknown>>>(transforms: {
  readonly [Name in keyof Args]: Transform<Args[Name]>;
}): Transforms => {
  const prepared = Record.map(transforms, prepareWith);
  return {
    prepare: (mapping) =>
      Record.get(prepared, mapping.name).pipe(Option.map((prepare) => prepare(mapping))),
  };
};
