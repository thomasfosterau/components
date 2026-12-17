import * as Schema from 'effect/Schema';

// The `typeof X.Type` aliases below deliberately share their names with the
// public mirror types in `../types.ts`: `tests/spec/type-parity.test.ts`
// asserts each pair equal. Neither barrel re-exports this module.
// fallow-ignore-file duplicate-export

/**
 * The mark set: the intersection of the native charting vocabularies
 * (Swift Charts BarMark/LineMark/PointMark/AreaMark and Compose
 * equivalents), plus `tree` (spec 1.1), the first mark outside it: laid
 * out by the core, with a normative degradation in every interpreter.
 */
export const Mark = Schema.Literals([
  'bar',
  'line',
  'point',
  'area',
  'tree',
  'rule',
  'rect',
  'sector',
]).annotate({
  identifier: 'Mark',
  description:
    'The mark (geometric primitive) used to render the chart. The native-charting intersection, ' +
    'plus "tree" (spec 1.1): a hierarchy laid out by the interpreter, and "rule", "rect" and ' +
    '"sector" (spec 1.2).',
});

/**
 * The marks a layer may use (spec 1.2): the ones drawn on shared x and y
 * scales. `tree` and `sector` lay out their own space, so they stand alone.
 */
export const LayerMark = Schema.Literals(['bar', 'line', 'point', 'area', 'rule', 'rect']).annotate(
  {
    identifier: 'LayerMark',
    description:
      'Spec 1.2: the marks a layer may use, those drawn on shared x and y scales ("tree" and "sector" stand alone).',
  },
);

/** Options of the `sector` mark (spec 1.2). */
export const SectorOptions = Schema.Struct({
  innerRadius: Schema.optionalKey(
    Schema.Finite.check(
      Schema.isBetween({ minimum: 0, maximum: 1, exclusiveMaximum: true }),
    ).annotate({
      description:
        'The hole in the middle, as a fraction of the radius: 0 (the default) is a pie, above 0 a donut.',
    }),
  ),
}).annotate({
  identifier: 'SectorOptions',
  description: 'Spec 1.2: options of the "sector" mark. Only valid with mark "sector".',
});

/** The decoded type of {@link LayerMark}; the public mirror is `LayerMark` in `../types.ts`. */
export type LayerMark = typeof LayerMark.Type;

/** The decoded type of {@link SectorOptions}; the public mirror is `SectorOptions` in `../types.ts`. */
export type SectorOptions = typeof SectorOptions.Type;

/** Layout options of the `tree` mark (spec 1.1). Grammar-level only: no pixels. */
export const TreeOptions = Schema.Struct({
  orientation: Schema.optionalKey(
    Schema.Literals(['vertical', 'horizontal']).annotate({
      description: 'Vertical: roots at the top. Horizontal: roots at the start edge.',
    }),
  ),
  linkStyle: Schema.optionalKey(
    Schema.Literals(['orthogonal', 'curved']).annotate({
      description: 'How a parent joins its children.',
    }),
  ),
}).annotate({
  identifier: 'TreeOptions',
  description: 'Spec 1.1: layout options of the "tree" mark. Only valid with mark "tree".',
});

/** The decoded type of {@link TreeOptions}; the public mirror is `TreeOptions` in `../types.ts`. */
export type TreeOptions = typeof TreeOptions.Type;

/** The decoded type of {@link Mark}; the public mirror is `Mark` in `../types.ts`. */
export type Mark = typeof Mark.Type;
