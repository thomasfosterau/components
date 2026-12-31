import { assert, describe, it } from '@effect/vitest';
import * as DateTime from 'effect/DateTime';
import * as Effect from 'effect/Effect';
import * as Option from 'effect/Option';
import * as Result from 'effect/Result';
import * as Schema from 'effect/Schema';
import * as Stream from 'effect/Stream';
import {
  applyMapping,
  importTarget,
  makeTransforms,
  sourceTableFromGrid,
  type ApplyMappingOptions,
  type FieldMapping,
  type ParseOptions,
  type SourceCell,
  type TargetSchema,
} from '../src/index.ts';
import { specOf } from './fixtures.ts';

const iso = (text: string) => ({ value: DateTime.makeUnsafe(text) });

const first = { index: 0 } as const;

/** Each row's record, or its issues' messages. */
const map = <S extends TargetSchema>(
  schema: S,
  fields: Readonly<Record<string, FieldMapping>>,
  rows: ReadonlyArray<ReadonlyArray<SourceCell>>,
  options?: ApplyMappingOptions,
) =>
  Effect.gen(function* () {
    const target = yield* importTarget(schema);
    const table = sourceTableFromGrid(rows, { skipRows: 0 });
    const mapped = yield* Stream.runCollect(applyMapping(target, specOf(fields), table, options));

    return mapped.map(({ result }) =>
      Result.match(result, {
        onSuccess: (record): S['Type'] | ReadonlyArray<string> => record,
        onFailure: (issues) => issues.map(({ message }) => message),
      }),
    );
  });

/** One column read into one field under `parse`. */
const parsed = <S extends Schema.Struct.Fields[string]>(
  field: S,
  parse: ParseOptions,
  cells: ReadonlyArray<SourceCell>,
) =>
  map(
    Schema.Struct({ value: field }),
    { value: { kind: 'column', column: first, parse } },
    cells.map((cell) => [cell]),
  );

class Nobody extends Schema.TaggedError<Nobody, { readonly brand: unique symbol }>()('Nobody', {
  message: Schema.String,
}) {}

/** A mapping onto the app's own transform `name`, with arguments that are not text. */
const custom = (name: string) =>
  ({ value: { kind: 'custom', name, columns: [first], args: 7 } }) satisfies Readonly<
    Record<string, FieldMapping>
  >;

const Text = Schema.Struct({ value: Schema.optionalKey(Schema.String) });

describe('parse options', () => {
  it.effect('read numbers with their separators, and refuse any other format', () =>
    Effect.gen(function* () {
      const european = { decimalChar: ',', groupChar: '.' };
      assert.deepStrictEqual(
        yield* parsed(Schema.Finite, european, ['1.234,5', '-7', ' 12 ', ',5', 3.5]),
        [{ value: 1234.5 }, { value: -7 }, { value: 12 }, { value: 0.5 }, { value: 3.5 }],
      );
      // Without a group separator, a dot under a decimal comma is a mistake, not 1.234.
      assert.deepStrictEqual(
        yield* parsed(Schema.Finite, { decimalChar: ',' }, ['1.234', '1,5%']),
        [
          ['Expected a number such as "1234,5", got "1.234"'],
          ['Expected a number such as "1234,5", got "1,5%"'],
        ],
      );
    }),
  );

  it.effect('read a percentage exactly, and a plain number as itself', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* parsed(Schema.Finite, { percent: true }, ['12%', '0.7 %', '29%', '3']),
        [{ value: 0.12 }, { value: 0.007 }, { value: 0.29 }, { value: 3 }],
      );
    }),
  );

  it.effect('read true and false in the spellings given', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* parsed(Schema.Boolean, { booleans: ['Yes', 'No'] }, ['yes', 'NO', 'true', true]),
        [
          { value: true },
          { value: false },
          ['Expected "Yes" or "No", got "true"'],
          { value: true },
        ],
      );
      assert.deepStrictEqual(
        yield* parsed(Schema.Boolean, { booleans: ['Y', 'N'], booleansCaseSensitive: true }, [
          'Y',
          'n',
        ]),
        [{ value: true }, ['Expected "Y" or "N", got "n"']],
      );
      assert.deepStrictEqual(yield* parsed(Schema.Boolean, { booleans: false }, ['true']), [
        ['Expected a true or false value, got the text "true"'],
      ]);
    }),
  );

  it.effect('read a date in the first pattern it fits, and refuse one that is not real', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* parsed(
          Schema.DateTimeUtcFromString,
          { datePatterns: ['D/M/YYYY', 'D MMM YY HH:mm', 'MMMM D, YYYY'] },
          ['3/2/2024', '03 Feb 69 14:05', 'february 3, 2024', '30/2/2024', '2024-02-03'],
        ),
        [
          iso('2024-02-03T00:00:00Z'),
          iso('1969-02-03T14:05:00Z'),
          iso('2024-02-03T00:00:00Z'),
          [
            'Expected a date written as "D/M/YYYY" or "D MMM YY HH:mm" or "MMMM D, YYYY", got "30/2/2024"',
          ],
          [
            'Expected a date written as "D/M/YYYY" or "D MMM YY HH:mm" or "MMMM D, YYYY", got "2024-02-03"',
          ],
        ],
      );
    }),
  );
});

describe('column transforms', () => {
  it.effect('a template joins columns, and is empty when they all are', () =>
    Effect.gen(function* () {
      const fields = {
        value: { kind: 'template', template: '{1} {0}', columns: [first, { index: 1 }] },
      } satisfies Readonly<Record<string, FieldMapping>>;
      assert.deepStrictEqual(
        yield* map(Text, fields, [
          ['Lovelace', 'Ada'],
          ['Lin', undefined],
          ['', undefined],
        ]),
        [{ value: 'Ada Lovelace' }, { value: 'Lin' }, {}],
      );
    }),
  );

  it.effect('a split takes one part, trimmed', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* map(Text, { value: { kind: 'split', column: first, separator: ',', index: 1 } }, [
          ['Lovelace, Ada'],
          ['Lin'],
        ]),
        [{ value: 'Ada' }, {}],
      );
    }),
  );

  it.effect('a regex takes one group', () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(
        yield* map(
          Text,
          { value: { kind: 'regex', column: first, pattern: '^(\\w+)-(\\d+)$', group: 2 } },
          [['INV-042'], ['n/a']],
        ),
        [{ value: '042' }, {}],
      );
    }),
  );

  it.effect('a value map looks the value up, and says what an unmapped one does', () =>
    Effect.gen(function* () {
      const Seats = Schema.Struct({ value: Schema.optionalKey(Schema.Int) });
      const rows = [['Small'], ['Huge'], [undefined]];
      const mapping = { kind: 'valueMap', column: first, map: { Small: 5 } } as const;
      assert.deepStrictEqual(yield* map(Seats, { value: mapping }, rows), [
        { value: 5 },
        ['"Huge" is not one of the mapped values'],
        {},
      ]);
      assert.deepStrictEqual(
        yield* map(Seats, { value: { ...mapping, otherwise: 'undefined' } }, rows),
        [{ value: 5 }, {}, {}],
      );
      assert.deepStrictEqual(yield* map(Text, { value: { ...mapping, otherwise: 'keep' } }, rows), [
        { value: '5' },
        { value: 'Huge' },
        {},
      ]);
      // A name every object inherits is not a mapped value.
      assert.deepStrictEqual(yield* map(Text, { value: mapping }, [['constructor']]), [
        ['"constructor" is not one of the mapped values'],
      ]);
    }),
  );

  it.effect('a transform of the app’s own gets the edited cells and its decoded arguments', () =>
    Effect.gen(function* () {
      const transforms = makeTransforms({
        greet: {
          args: Schema.Struct({ greeting: Schema.String }),
          run: ([name], { greeting }) =>
            name === 'nobody'
              ? Promise.reject(new Nobody({ message: 'Nobody to greet' }))
              : Promise.resolve(name === undefined ? null : `${greeting}, ${String(name)}`),
        },
      });
      const fields = {
        value: { kind: 'custom', name: 'greet', columns: [first], args: { greeting: 'Hello' } },
      } satisfies Readonly<Record<string, FieldMapping>>;
      assert.deepStrictEqual(
        yield* map(Text, fields, [['Ada'], ['nobody'], [undefined], ['Lin']], {
          transforms,
          edits: [{ row: 3, column: 0, value: 'Nia' }],
        }),
        [{ value: 'Hello, Ada' }, ['Nobody to greet'], {}, { value: 'Hello, Nia' }],
      );
    }),
  );
});

it.effect('a field that cannot be read is one issue, beside the other fields’ own', () =>
  Effect.gen(function* () {
    const target = yield* importTarget(
      Schema.Struct({ price: Schema.Finite, stock: Schema.Int, name: Schema.String }),
    );
    const table = sourceTableFromGrid([['1.5', 'many', 'Pen']], { skipRows: 0 });
    const fields = {
      price: { kind: 'column', column: first, parse: { decimalChar: ',' } },
      stock: { kind: 'column', column: { index: 1 } },
      name: { kind: 'column', column: { index: 2 } },
    } satisfies Readonly<Record<string, FieldMapping>>;
    const rows = yield* Stream.runCollect(applyMapping(target, specOf(fields), table));
    assert.deepStrictEqual(
      rows.flatMap(({ result }) =>
        Result.match(result, {
          onSuccess: () => [],
          onFailure: (issues) =>
            issues.map(({ field, cell }) => [Option.getOrNull(field), Option.getOrNull(cell)]),
        }),
      ),
      [
        ['price', { row: 0, column: 0 }],
        ['stock', { row: 0, column: 1 }],
      ],
    );
  }),
);

it.effect.each([
  {
    mapping: { kind: 'template', template: '{0} {1}', columns: [first] },
    reason: 'its template has {1} but only 1 columns',
  },
  {
    mapping: { kind: 'split', column: first, separator: '', index: 0 },
    reason: 'its separator is empty',
  },
  {
    mapping: { kind: 'regex', column: first, pattern: '(', group: 0 },
    reason: '"(" is not a regular expression',
  },
  {
    mapping: { kind: 'regex', column: first, pattern: '(a)|(b)', group: 3 },
    reason: 'its pattern has no group 3',
  },
] satisfies ReadonlyArray<{ mapping: FieldMapping; reason: string }>)(
  'fails before any row when $reason',
  ({ mapping, reason }) =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(map(Text, { value: mapping }, [['a']]));
      assert.strictEqual(error._tag, 'InvalidMapping');
      assert.include(error.message, reason);
    }),
);

it.effect('fails before any row on a date pattern without a year', () =>
  Effect.gen(function* () {
    const error = yield* Effect.flip(parsed(Schema.Date, { datePatterns: ['D/M'] }, ['1/2']));
    assert.strictEqual(error._tag, 'InvalidMapping');
    assert.include(error.message, '"D/M"');
  }),
);

it.effect('fails before any row on a transform the app did not register, or bad arguments', () =>
  Effect.gen(function* () {
    const transforms = makeTransforms({
      lookup: { args: Schema.String, run: () => Promise.resolve('x') },
    });
    const unknown = yield* Effect.flip(map(Text, custom('missing'), [['a']], { transforms }));
    assert.strictEqual(unknown._tag, 'UnknownTransform');
    assert.include(unknown.message, '"missing"');
    const badArgs = yield* Effect.flip(map(Text, custom('lookup'), [['a']], { transforms }));
    assert.strictEqual(badArgs._tag, 'InvalidMapping');
  }),
);
