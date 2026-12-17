/**
 * Stacking in the core: a `bar` or `area` with a colour channel stacks rows
 * that share a position from zero, in colour-domain order, as Vega-Lite and
 * Swift Charts do; negatives stack below the baseline; ties keep input order.
 */
import { describe, expect, it } from 'vite-plus/test';
import { computeContext } from '../../src/core/index.ts';
import { stackRows } from '../../src/core/stack.ts';
import { parseSpec, type Channel } from '../../src/spec/index.ts';

const box = { width: 400, height: 200 };
const margins = { top: 0, right: 0, bottom: 0, left: 0 };

const shops = [
  { fruit: 'Apple', shop: 'North', count: 2 },
  { fruit: 'Apple', shop: 'South', count: 3 },
  { fruit: 'Pear', shop: 'North', count: 1 },
  { fruit: 'Pear', shop: 'South', count: 4 },
];

const coloured = (mark: 'bar' | 'area', values: ReadonlyArray<Record<string, unknown>>) =>
  parseSpec({
    specVersion: '1.1',
    mark,
    encoding: {
      x: { field: 'fruit', type: 'nominal' },
      y: { field: 'count', type: 'quantitative' },
      color: { field: 'shop', type: 'nominal' },
    },
    data: { values },
  });

describe('stacked bars', () => {
  it('stack the colours at one position instead of overlapping', () => {
    const context = computeContext(coloured('bar', shops), box, undefined, { margins });
    if (context.geometry.mark !== 'bar') throw new Error('expected bars');
    const [northApple, southApple] = context.geometry.bars;
    if (northApple === undefined || southApple === undefined) throw new Error('missing bars');

    // The domain reaches the tallest stack (5), not the tallest bar (4).
    expect(context.scales.y?.domain).toEqual([0, 5]);
    expect(northApple.x).toBeCloseTo(southApple.x);
    // North (first in the colour domain) sits on the baseline, South on top of it.
    expect(northApple.y + northApple.height).toBeCloseTo(200);
    expect(southApple.y + southApple.height).toBeCloseTo(northApple.y);
    expect(northApple.height).toBeCloseTo(80);
    expect(southApple.height).toBeCloseTo(120);
  });

  it('stack horizontal bars along x', () => {
    const spec = parseSpec({
      specVersion: '1.1',
      mark: 'bar',
      encoding: {
        y: { field: 'fruit', type: 'nominal' },
        x: { field: 'count', type: 'quantitative' },
        color: { field: 'shop', type: 'nominal' },
      },
      data: { values: shops },
    });
    const context = computeContext(spec, box, undefined, { margins });
    if (context.geometry.mark !== 'bar') throw new Error('expected bars');
    const [northApple, southApple] = context.geometry.bars;
    if (northApple === undefined || southApple === undefined) throw new Error('missing bars');
    expect(context.scales.x?.domain).toEqual([0, 5]);
    expect(northApple.x).toBeCloseTo(0);
    expect(southApple.x).toBeCloseTo(northApple.width);
  });

  it('without a colour channel, do not stack', () => {
    const spec = parseSpec({
      specVersion: '1.1',
      mark: 'bar',
      encoding: {
        x: { field: 'fruit', type: 'nominal' },
        y: { field: 'count', type: 'quantitative' },
      },
      data: { values: shops },
    });
    expect(computeContext(spec, box, undefined, { margins }).scales.y?.domain).toEqual([0, 4]);
  });
});

const channel = (field: string, type: Channel['type']): Channel => ({ field, type });

describe('stackRows', () => {
  it('stacks negatives below zero and positives above, in colour order, ties in input order', () => {
    const data = [
      { at: 'a', series: 'B', value: 2 },
      { at: 'a', series: 'A', value: -1 },
      { at: 'a', series: 'A', value: 3 },
      { at: 'a', series: 'B', value: -2 },
      { at: 'a', series: 'A', value: 1 },
    ];
    const { spans } = stackRows({
      data,
      axis: 'y',
      measure: channel('value', 'quantitative'),
      position: channel('at', 'nominal'),
      color: channel('series', 'nominal'),
      colorScale: {
        kind: 'ordinal',
        domain: ['A', 'B'],
        range: [],
        bandwidth: 0,
        apply: () => undefined,
      },
    });
    expect(data.map((datum) => spans.get(datum))).toEqual([
      { start: 4, end: 6 },
      { start: 0, end: -1 },
      { start: 0, end: 3 },
      { start: -1, end: -3 },
      { start: 3, end: 4 },
    ]);
  });

  it('keeps positions apart, and skips a row without a measure', () => {
    const data = [
      { at: 'a', series: 'A', value: 1 },
      { at: 'b', series: 'A', value: 2 },
      { at: 'a', series: 'B', value: null },
    ];
    const { spans } = stackRows({
      data,
      axis: 'y',
      measure: channel('value', 'quantitative'),
      position: channel('at', 'nominal'),
      color: channel('series', 'nominal'),
      colorScale: undefined,
    });
    expect(data.map((datum) => spans.get(datum))).toEqual([
      { start: 0, end: 1 },
      { start: 0, end: 2 },
      undefined,
    ]);
  });
});

describe('stacked areas', () => {
  it('sit each series on the ones before it', () => {
    const context = computeContext(coloured('area', shops), box, undefined, { margins });
    if (context.geometry.mark !== 'area') throw new Error('expected areas');
    const [north, south] = context.geometry.series;
    const [northApple] = north?.points ?? [];
    const [southApple] = south?.points ?? [];
    if (northApple === undefined || southApple === undefined) throw new Error('missing points');
    expect(northApple.y0).toBeCloseTo(200);
    expect(southApple.y0).toBeCloseTo(northApple.y);
    expect(context.scales.y?.domain[1]).toBe(5);
  });
});
