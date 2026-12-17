/**
 * Spec 1.2: the rule, rect and sector marks, the theta channel, explicit
 * stacking, and layered documents, from parse through geometry, the data
 * table and the Vega-Lite emitter.
 */
import { describe, expect, it } from 'vite-plus/test';
import { computeContext, resolveChart } from '../../src/core/index.ts';
import { isLayerSpec, parseSpec, validateSpec } from '../../src/spec/index.ts';
import { emitVegaLite } from '../../src/vega/index.ts';
import { geometryOf } from '../core/geometry-of.ts';
import { errorsOf } from './errors-of.ts';
import { parseChartSpec } from './single.ts';

const box = { width: 400, height: 300 };

const sales = [
  { month: 'Jan', region: 'North', sales: 10 },
  { month: 'Jan', region: 'South', sales: 30 },
  { month: 'Feb', region: 'North', sales: 20 },
  { month: 'Feb', region: 'South', sales: 20 },
];

const stackedBar = (stack?: string) => ({
  specVersion: '1.2',
  mark: 'bar',
  encoding: {
    x: { field: 'month', type: 'nominal' },
    y: {
      field: 'sales',
      type: 'quantitative',
      ...(stack === undefined ? {} : { stack }),
    },
    color: { field: 'region', type: 'nominal' },
  },
  data: { values: sales },
});

const pie = {
  specVersion: '1.2',
  mark: 'sector',
  encoding: {
    theta: { field: 'share', type: 'quantitative' },
    color: { field: 'party', type: 'nominal' },
  },
  data: {
    values: [
      { party: 'A', share: 1 },
      { party: 'B', share: 3 },
      { party: 'C', share: 0 },
    ],
  },
};

const layered = {
  specVersion: '1.2',
  data: {
    values: [
      { day: 1, price: 10 },
      { day: 2, price: 14 },
      { day: 3, price: 12 },
    ],
  },
  layer: [
    {
      mark: 'line',
      encoding: {
        x: { field: 'day', type: 'quantitative' },
        y: { field: 'price', type: 'quantitative' },
      },
    },
    {
      mark: 'rule',
      encoding: { y: { field: 'target', type: 'quantitative' } },
      data: { values: [{ target: 20 }] },
    },
  ],
};

describe('versioning', () => {
  it.each([
    ['rule', { mark: 'rule', encoding: { y: { field: 'v', type: 'quantitative' } } }],
    [
      'sector',
      {
        mark: 'sector',
        encoding: { theta: { field: 'v', type: 'quantitative' } },
      },
    ],
  ])('%s needs specVersion 1.2', (_, fields) => {
    const errors = errorsOf(validateSpec({ specVersion: '1.1', ...fields, data: { values: [] } }));
    expect(errors.join('\n')).toMatch(/1\.2/);
  });

  it('a layered document must declare 1.2', () => {
    expect(validateSpec({ ...layered, specVersion: '1.1' }).ok).toBe(false);
  });
});

describe('rule', () => {
  it.each([
    ['a horizontal rule (y alone)', { y: { field: 'v', type: 'quantitative' } }],
    ['a vertical rule (x alone)', { x: { field: 'v', type: 'quantitative' } }],
    [
      'a horizontal segment (x, x2, y)',
      {
        x: { field: 'a', type: 'quantitative' },
        x2: { field: 'b', type: 'quantitative' },
        y: { field: 'v', type: 'quantitative' },
      },
    ],
  ])('accepts %s', (_, encoding) => {
    expect(
      validateSpec({ specVersion: '1.2', mark: 'rule', encoding, data: { values: [] } }).ok,
    ).toBe(true);
  });

  it('rejects x and y without a range channel', () => {
    const result = validateSpec({
      specVersion: '1.2',
      mark: 'rule',
      encoding: {
        x: { field: 'a', type: 'quantitative' },
        y: { field: 'v', type: 'quantitative' },
      },
      data: { values: [] },
    });
    expect(result.ok).toBe(false);
  });

  it('spans the plot for a lone y', () => {
    const context = computeContext(
      parseChartSpec({
        specVersion: '1.2',
        mark: 'rule',
        encoding: { y: { field: 'v', type: 'quantitative' } },
        data: { values: [{ v: 0 }, { v: 10 }] },
      }),
      box,
    );
    const { rules } = geometryOf(context, 'rule');
    expect(rules).toHaveLength(2);
    for (const rule of rules) {
      expect(rule.x1).toBe(0);
      expect(rule.x2).toBe(context.dimensions.plot.width);
      expect(rule.y1).toBe(rule.y2);
    }
  });

  it.each([
    ['vertical', { x: 'q', y: 'a', y2: 'b' }, (r: { x1: number; x2: number }) => r.x1 === r.x2],
    ['horizontal', { x: 'a', x2: 'b', y: 'q' }, (r: { y1: number; y2: number }) => r.y1 === r.y2],
  ] as const)('draws a %s segment', (_, fields, flat) => {
    const encoding = Object.fromEntries(
      Object.entries(fields).map(([channel, field]) => [channel, { field, type: 'quantitative' }]),
    );
    const context = computeContext(
      parseChartSpec({
        specVersion: '1.2',
        mark: 'rule',
        encoding,
        data: {
          values: [
            { q: 1, a: 2, b: 5 },
            { q: 3, a: null, b: 5 },
          ],
        },
      }),
      box,
    );
    const { rules } = geometryOf(context, 'rule');
    // The row with a missing start draws nothing.
    expect(rules).toHaveLength(1);
    expect(rules.every((rule) => flat(rule))).toBe(true);
  });
});

describe('empty data', () => {
  it.each([
    ['rule', { y: { field: 'v', type: 'quantitative' } }],
    ['rect', { x: { field: 'a', type: 'nominal' }, y: { field: 'b', type: 'nominal' } }],
    ['sector', { theta: { field: 'v', type: 'quantitative' } }],
    ['bar', { x: { field: 'a', type: 'nominal' }, y: { field: 'v', type: 'quantitative' } }],
    ['line', { x: { field: 'a', type: 'nominal' }, y: { field: 'v', type: 'quantitative' } }],
    ['area', { x: { field: 'a', type: 'nominal' }, y: { field: 'v', type: 'quantitative' } }],
    ['point', { x: { field: 'a', type: 'nominal' }, y: { field: 'v', type: 'quantitative' } }],
    [
      'tree',
      { id: { field: 'id', type: 'nominal' }, parent: { field: 'parent', type: 'nominal' } },
    ],
  ])('a %s with no rows draws nothing', (mark, encoding) => {
    const context = computeContext(
      parseChartSpec({ specVersion: '1.2', mark, encoding, data: { values: [] } }),
      box,
    );
    expect(context.geometry.mark).toBe(mark);
    // No datum reaches the geometry: every mark's items carry the row they draw.
    expect(JSON.stringify(context.geometry)).not.toContain('"datum"');
  });
});

describe('rect', () => {
  it('fills bands on two discrete axes (a heatmap)', () => {
    const context = computeContext(
      parseChartSpec({
        specVersion: '1.2',
        mark: 'rect',
        encoding: {
          x: { field: 'col', type: 'nominal' },
          y: { field: 'row', type: 'nominal' },
          color: { field: 'v', type: 'quantitative' },
        },
        data: {
          values: [
            { col: 'a', row: 'p', v: 1 },
            { col: 'b', row: 'p', v: 2 },
            { col: 'a', row: 'q', v: 3 },
          ],
        },
      }),
      box,
    );
    const { rects } = geometryOf(context, 'rect');
    expect(rects).toHaveLength(3);
    const [first, second, third] = rects;
    expect(first?.width).toBeGreaterThan(0);
    expect(first?.width).toBeCloseTo(second?.width ?? 0);
    expect(first?.height).toBeCloseTo(third?.height ?? 0);
    // A quantitative colour is a sequential ramp, not one flat colour.
    expect(new Set(rects.map((rect) => rect.color)).size).toBe(3);
  });

  it('needs the end of a continuous axis', () => {
    const result = validateSpec({
      specVersion: '1.2',
      mark: 'rect',
      encoding: {
        x: { field: 'a', type: 'quantitative' },
        y: { field: 'row', type: 'nominal' },
      },
      data: { values: [] },
    });
    expect(result.ok).toBe(false);
  });
});

describe('sector', () => {
  it('draws one slice per positive value, clockwise from 12 o’clock', () => {
    const { sectors, innerRadius } = geometryOf(computeContext(parseChartSpec(pie), box), 'sector');
    expect(sectors.map((slice) => slice.key)).toEqual(['A', 'B']);
    expect(sectors[0]?.startAngle).toBe(0);
    expect(sectors[0]?.endAngle).toBeCloseTo(Math.PI / 2);
    expect(sectors[1]?.endAngle).toBeCloseTo(2 * Math.PI);
    expect(innerRadius).toBe(0);
  });

  it('draws a donut with sector.innerRadius', () => {
    const { radius, innerRadius } = geometryOf(
      computeContext(parseChartSpec({ ...pie, sector: { innerRadius: 0.5 } }), box),
      'sector',
    );
    expect(innerRadius).toBeCloseTo(radius / 2);
  });

  it.each([
    ['without theta', { color: { field: 'party', type: 'nominal' } }],
    [
      'with a positional channel',
      {
        theta: { field: 'share', type: 'quantitative' },
        x: { field: 'party', type: 'nominal' },
      },
    ],
  ])('rejects a sector %s', (_, encoding) => {
    expect(validateSpec({ ...pie, encoding }).ok).toBe(false);
  });

  it('rejects theta on another mark', () => {
    const result = validateSpec({
      specVersion: '1.2',
      mark: 'bar',
      encoding: {
        x: { field: 'a', type: 'nominal' },
        y: { field: 'v', type: 'quantitative' },
        theta: { field: 'v', type: 'quantitative' },
      },
      data: { values: [] },
    });
    expect(result.ok).toBe(false);
  });

  it('adds a percentage column to the data table', () => {
    const result = resolveChart(pie, box);
    if (result.kind !== 'ready') throw new Error(result.kind);
    expect(result.table.columns.map((column) => column.header)).toEqual([
      'party',
      'share',
      'Percent',
    ]);
    expect(result.table.rows.map((row) => row[2])).toEqual(['25%', '75%', '0%']);
  });

  it('emits a Vega-Lite arc', () => {
    const emitted = emitVegaLite(parseChartSpec({ ...pie, sector: { innerRadius: 0.5 } }));
    expect(emitted.mark).toMatchObject({ type: 'arc' });
    expect(emitted.encoding).toMatchObject({ theta: { field: 'share' } });
  });
});

describe('stack', () => {
  it('stacks by colour by default, and adds a total column', () => {
    const result = resolveChart(stackedBar(), box);
    if (result.kind !== 'ready') throw new Error(result.kind);
    expect(result.table.columns.at(-1)?.header).toBe('Total');
    expect(result.table.rows.map((row) => row.at(-1))).toEqual(['40', '40', '40', '40']);
  });

  it('"none" lays the bars over each other, with no total', () => {
    const result = resolveChart(stackedBar('none'), box);
    if (result.kind !== 'ready') throw new Error(result.kind);
    expect(result.table.columns.map((column) => column.header)).not.toContain('Total');
    const { bars } = geometryOf(result.context, 'bar');
    // Unstacked, every bar starts at the baseline.
    expect(new Set(bars.map((bar) => bar.y + bar.height)).size).toBe(1);
  });

  it('"normalize" fills each stack to the full height', () => {
    const context = computeContext(parseChartSpec(stackedBar('normalize')), box);
    const { bars } = geometryOf(context, 'bar');
    const tops = new Set(bars.map((bar) => Math.round(bar.y)));
    expect(Math.min(...tops)).toBe(0);
    const heights = bars.map((bar) => bar.height);
    // Jan's North (10 of 40) is a quarter of the plot; Feb's two are halves.
    expect(heights[0]).toBeCloseTo(context.dimensions.plot.height / 4);
    expect(heights[2]).toBeCloseTo(context.dimensions.plot.height / 2);
  });

  it('only stacks the measure axis', () => {
    const spec = stackedBar();
    const result = validateSpec({
      ...spec,
      encoding: { ...spec.encoding, x: { ...spec.encoding.x, stack: 'zero' } },
    });
    expect(result.ok).toBe(false);
  });

  it('emits stack: null for "none"', () => {
    const emitted = emitVegaLite(parseChartSpec(stackedBar('none')));
    expect(emitted.encoding).toMatchObject({ y: { stack: null } });
  });
});

describe('layers', () => {
  it('parses a layered document', () => {
    const doc = parseSpec(layered);
    expect(isLayerSpec(doc)).toBe(true);
  });

  it('draws every layer on shared scales', () => {
    const doc = parseSpec(layered);
    const context = computeContext(doc, box);
    expect(context.layers.map((geometry) => geometry.mark)).toEqual(['line', 'rule']);
    const [line, rule] = context.layers;
    if (line?.mark !== 'line' || rule?.mark !== 'rule') throw new Error('unexpected layers');
    // The target (20) sits above every price, so the shared y domain reaches it.
    const target = rule.rules[0]?.y1 ?? Number.NaN;
    expect(target).toBeGreaterThanOrEqual(0);
    for (const series of line.series)
      for (const point of series.points) expect(point.y).toBeGreaterThan(target);
  });

  it('builds one data table per layer', () => {
    const result = resolveChart(layered, box);
    if (result.kind !== 'ready') throw new Error(result.kind);
    expect(result.tables).toHaveLength(2);
    expect(result.tables[1]?.layer).toEqual({ index: 1, count: 2 });
    expect(result.tables[1]?.rows).toEqual([['20']]);
  });

  it('requires data for each layer', () => {
    const { data: _shared, ...withoutData } = layered;
    const errors = errorsOf(validateSpec(withoutData));
    expect(errors.some((error) => error.startsWith('["layer"][0]'))).toBe(true);
  });

  it('rejects layers that disagree on a shared channel type', () => {
    const [line, rule] = layered.layer;
    const result = validateSpec({
      ...layered,
      layer: [line, { ...rule, encoding: { y: { field: 'target', type: 'nominal' } } }],
    });
    expect(result.ok).toBe(false);
  });

  it('emits a Vega-Lite layer spec', () => {
    const emitted = emitVegaLite(parseSpec(layered));
    if (!('layer' in emitted)) throw new Error('expected a layer spec');
    expect(emitted.layer.map((layer) => layer.mark)).toEqual([{ type: 'line' }, { type: 'rule' }]);
  });

  it('a newer 1.N interpreter keeps the layers it knows and lists the rest', () => {
    const result = validateSpec({
      ...layered,
      specVersion: '1.3',
      layer: [...layered.layer, { mark: 'violin', encoding: {} }],
    });
    if (!result.ok) throw new Error(result.errors.join('\n'));
    expect(result.degradation?.ignored).toContain('["layer"][2]');
    const doc = result.value;
    if (!isLayerSpec(doc)) throw new Error('expected a layered document');
    expect(doc.layer).toHaveLength(2);
  });
});
