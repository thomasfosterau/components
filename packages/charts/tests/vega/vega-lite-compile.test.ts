/**
 * The strongest validation that the portable spec is Vega-Lite-shaped:
 * every emitted spec must compile with the *real* Vega-Lite compiler
 * without errors or warnings.
 */
import { describe, expect, it } from 'vite-plus/test';
import { parseChartSpec as parseSpec } from '../spec/single.ts';
import { parseSpec as parseDocument } from '../../src/spec/index.ts';
import { compile } from 'vega-lite';
import { emitVegaLite } from '../../src/vega/index.ts';
import type { TopLevelSpec } from 'vega-lite';

/**
 * Whether `value` has the shape of a Vega-Lite top-level spec. The emitter's
 * own `VegaLiteSpec` is narrower than vega-lite's `TopLevelSpec` (and not
 * assignable to it under `exactOptionalPropertyTypes`), so the structural
 * agreement is checked by `compile()` itself, not by the type system.
 */
function isTopLevelSpec(value: unknown): value is TopLevelSpec {
  return (
    typeof value === 'object' &&
    value !== null &&
    (('mark' in value && 'encoding' in value) || 'layer' in value)
  );
}

function compileEmitted(
  spec: Parameters<typeof emitVegaLite>[0],
  options?: Parameters<typeof emitVegaLite>[1],
) {
  const emitted = emitVegaLite(spec, options);
  // Handed to the compiler as its own type: if the structural shapes diverge,
  // compile() throws or logs, and the test fails.
  if (!isTopLevelSpec(emitted)) throw new Error('expected an emitted unit spec');
  return compile(emitted, {
    logger: failOnWarnLogger(),
  });
}

function failOnWarnLogger() {
  const messages: string[] = [];
  return {
    level: () => failOnWarnLogger(),
    info: () => failOnWarnLogger(),
    debug: () => failOnWarnLogger(),
    warn: (...args: readonly unknown[]) => {
      messages.push(args.join(' '));
      throw new Error(`Vega-Lite warning: ${args.join(' ')}`);
    },
    error: (...args: readonly unknown[]) => {
      throw new Error(`Vega-Lite error: ${args.join(' ')}`);
    },
  };
}

describe('emitted specs compile with the real Vega-Lite compiler', () => {
  it.each(['bar', 'line', 'point', 'area'] as const)('%s mark with categorical x', (mark) => {
    const spec = parseSpec({
      specVersion: '1',
      mark,
      encoding: {
        x: { field: 'category', type: 'nominal' },
        y: { field: 'count', type: 'quantitative' },
      },
      data: {
        values: [
          { category: 'a', count: 1 },
          { category: 'b', count: 2 },
        ],
      },
    });
    const result = compileEmitted(spec, { width: 400, height: 300 });
    expect(result.spec).toBeDefined();
    expect(result.spec.data).toBeDefined();
  });

  it('temporal line chart with colour series and tooltip', () => {
    const spec = parseSpec({
      specVersion: '1',
      mark: 'line',
      encoding: {
        x: { field: 'date', type: 'temporal' },
        y: { field: 'price', type: 'quantitative' },
        color: { field: 'ticker', type: 'nominal' },
      },
      data: {
        values: [
          { date: '2024-01-01', price: 100, ticker: 'AAPL' },
          { date: '2024-01-02', price: 110, ticker: 'AAPL' },
          { date: '2024-01-01', price: 200, ticker: 'GOOG' },
        ],
      },
      config: { title: 'Prices', tooltip: true },
    });
    const result = compileEmitted(spec, { width: 400, height: 300 });
    expect(JSON.stringify(result.spec)).toContain('AAPL');
  });

  it('scatter with size encoding and scale hints', () => {
    const spec = parseSpec({
      specVersion: '1',
      mark: 'point',
      encoding: {
        x: { field: 'gdp', type: 'quantitative' },
        y: { field: 'life', type: 'quantitative' },
        size: { field: 'population', type: 'quantitative' },
        color: { field: 'region', type: 'nominal' },
      },
      data: {
        values: [
          { gdp: 1000, life: 70, population: 1000000, region: 'EU' },
          { gdp: 2000, life: 80, population: 5000000, region: 'APAC' },
        ],
      },
      scales: { x: { zero: false, nice: true }, y: { domain: [60, 90] } },
    });
    const result = compileEmitted(spec, { width: 400, height: 300 });
    expect(result.spec).toBeDefined();
  });

  it('url-referenced data', () => {
    const spec = parseSpec({
      specVersion: '1',
      mark: 'area',
      encoding: {
        x: { field: 'date', type: 'temporal' },
        y: { field: 'value', type: 'quantitative' },
      },
      data: { ref: { kind: 'url', id: 'https://example.com/data.json' } },
    });
    const result = compileEmitted(spec, { width: 400, height: 300 });
    expect(JSON.stringify(result.spec)).toContain('https://example.com/data.json');
  });

  it('ordinal encodings', () => {
    const spec = parseSpec({
      specVersion: '1',
      mark: 'bar',
      encoding: {
        x: { field: 'quarter', type: 'ordinal' },
        y: { field: 'revenue', type: 'quantitative' },
      },
      data: {
        values: [
          { quarter: 'Q1', revenue: 10 },
          { quarter: 'Q2', revenue: 20 },
        ],
      },
    });
    const result = compileEmitted(spec, { width: 400, height: 300 });
    expect(result.spec).toBeDefined();
  });
});

describe('range bars (spec 1.1)', () => {
  it('emit x2 and compile with the real compiler', () => {
    const spec = parseSpec({
      specVersion: '1.1',
      mark: 'bar',
      encoding: {
        y: { field: 'task', type: 'nominal' },
        x: { field: 'start', type: 'temporal' },
        x2: { field: 'end', type: 'temporal' },
      },
      data: { values: [{ task: 'Sow tomatoes', start: '2026-09-01', end: '2026-10-15' }] },
    });
    expect(emitVegaLite(spec).encoding.x2).toEqual({ field: 'end' });
    // A nominal y without a height is a discrete (step) height, which the
    // default container width's fit cannot honour; a Gantt passes a height.
    expect(() => compileEmitted(spec, { height: 200 })).not.toThrow();
  });
});

describe('spec 1.2 marks and layers', () => {
  const size = { width: 400, height: 300 };

  it.each([
    ['rule', { y: { field: 'v', type: 'quantitative' } }, [{ v: 1 }, { v: 2 }]],
    [
      'rect',
      {
        x: { field: 'col', type: 'nominal' },
        y: { field: 'row', type: 'nominal' },
        color: { field: 'v', type: 'quantitative' },
      },
      [
        { col: 'a', row: 'p', v: 1 },
        { col: 'b', row: 'q', v: 2 },
      ],
    ],
    [
      'sector',
      { theta: { field: 'v', type: 'quantitative' }, color: { field: 'k', type: 'nominal' } },
      [
        { k: 'a', v: 1 },
        { k: 'b', v: 2 },
      ],
    ],
  ])('%s compiles', (mark, encoding, values) => {
    const spec = parseSpec({ specVersion: '1.2', mark, encoding, data: { values } });
    expect(() => compileEmitted(spec, size)).not.toThrow();
  });

  it('a donut compiles', () => {
    const spec = parseSpec({
      specVersion: '1.2',
      mark: 'sector',
      sector: { innerRadius: 0.5 },
      encoding: { theta: { field: 'v', type: 'quantitative' } },
      data: { values: [{ v: 1 }, { v: 2 }] },
    });
    expect(() => compileEmitted(spec, size)).not.toThrow();
  });

  it('a normalized stack compiles', () => {
    const spec = parseSpec({
      specVersion: '1.2',
      mark: 'bar',
      encoding: {
        x: { field: 'm', type: 'nominal' },
        y: { field: 'v', type: 'quantitative', stack: 'normalize' },
        color: { field: 'k', type: 'nominal' },
      },
      data: {
        values: [
          { m: 'a', k: 'x', v: 1 },
          { m: 'a', k: 'y', v: 3 },
        ],
      },
    });
    expect(() => compileEmitted(spec, size)).not.toThrow();
  });

  it('a layered document compiles', () => {
    const doc = parseDocument({
      specVersion: '1.2',
      data: {
        values: [
          { d: 1, p: 10 },
          { d: 2, p: 12 },
        ],
      },
      layer: [
        {
          mark: 'line',
          encoding: {
            x: { field: 'd', type: 'quantitative' },
            y: { field: 'p', type: 'quantitative' },
          },
        },
        {
          mark: 'rule',
          encoding: { y: { field: 't', type: 'quantitative' } },
          data: { values: [{ t: 11 }] },
        },
      ],
    });
    expect(() => compileEmitted(doc, size)).not.toThrow();
  });
});
