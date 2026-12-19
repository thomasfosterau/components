import { describe, expect, it } from 'vite-plus/test';
import { resolveChart, sequentialColor, type ResolvedChart } from '../../src/core/index.ts';
import {
  isDataRef,
  isLayerSpec,
  parseSpec,
  type ChartDocument,
  type Datum,
} from '../../src/spec/index.ts';
import { chartPoints, legendItems } from '../../src/svelte/interaction.ts';

function ready(spec: ChartDocument): Extract<ResolvedChart, { kind: 'ready' }> {
  const resolved = resolveChart(spec, { width: 640, height: 360 });
  if (resolved.kind !== 'ready') throw new Error(resolved.message);
  return resolved;
}

function expectCellsToMatchRows(spec: ChartDocument, values: ReadonlyArray<Datum>): void {
  const resolved = ready(spec);
  const points = chartPoints(resolved.spec, undefined, resolved.context, resolved.tables);
  if (isLayerSpec(resolved.spec) || isDataRef(resolved.spec.data))
    throw new Error('expected a single-mark spec with inline data');
  const rows = new Map(
    resolved.spec.data.values.map((datum, index) => [datum, resolved.table.rows[index]]),
  );
  expect(points).toHaveLength(values.length);
  for (const point of points) expect(point.cells).toEqual(rows.get(point.datum));
}

describe('Chart interaction model', () => {
  it('uses formatted sector rows, including derived percentages', () => {
    const values: ReadonlyArray<Datum> = [
      { k: 'a', v: 1 },
      { k: 'b', v: 3 },
    ];
    const spec = parseSpec({
      specVersion: '1.2',
      mark: 'sector',
      encoding: {
        theta: { field: 'v', type: 'quantitative' },
        color: { field: 'k', type: 'nominal' },
      },
      data: { values },
    });
    expectCellsToMatchRows(spec, values);
    const resolved = ready(spec);
    const points = chartPoints(resolved.spec, undefined, resolved.context, resolved.tables);
    expect(points.map((point) => point.cells)).toEqual([
      ['a', '1', '25%'],
      ['b', '3', '75%'],
    ]);
  });

  it('uses formatted stacked-bar rows, including derived totals', () => {
    const values: ReadonlyArray<Datum> = [
      { cat: 'a', v: 1, series: 'x' },
      { cat: 'a', v: 2, series: 'y' },
      { cat: 'b', v: 3, series: 'x' },
    ];
    const spec = parseSpec({
      specVersion: '1.2',
      mark: 'bar',
      encoding: {
        x: { field: 'cat', type: 'nominal' },
        y: { field: 'v', type: 'quantitative' },
        color: { field: 'series', type: 'nominal' },
      },
      data: { values },
    });
    expectCellsToMatchRows(spec, values);
    const resolved = ready(spec);
    const points = chartPoints(resolved.spec, undefined, resolved.context, resolved.tables);
    expect(points.map((point) => point.cells.at(-1))).toEqual(['3', '3', '3']);
  });

  it('keeps each layered point attached to its own layer table', () => {
    const shared: ReadonlyArray<Datum> = [
      { x: 1, y: 2, k: 'a' },
      { x: 2, y: 3, k: 'a' },
    ];
    const own: ReadonlyArray<Datum> = [{ y: 4, k: 'b' }];
    const spec = parseSpec({
      specVersion: '1.2',
      data: { values: shared },
      layer: [
        {
          mark: 'line',
          encoding: {
            x: { field: 'x', type: 'quantitative' },
            y: { field: 'y', type: 'quantitative' },
            color: { field: 'k', type: 'nominal' },
          },
        },
        {
          mark: 'rule',
          encoding: {
            y: { field: 'y', type: 'quantitative' },
            color: { field: 'k', type: 'nominal' },
          },
          data: { values: own },
        },
      ],
    });
    const resolved = ready(spec);
    const points = chartPoints(resolved.spec, undefined, resolved.context, resolved.tables);
    expect(points).toHaveLength(3);
    expect(points.slice(0, 2).map((point) => point.cells)).toEqual(resolved.tables[0]?.rows);
    expect(points[2]?.cells).toEqual(resolved.tables[1]?.rows[0]);
  });

  it('renders continuous color legends with the same colors as the marks', () => {
    const values: ReadonlyArray<Datum> = [
      { x: 'a', y: 'u', v: 0 },
      { x: 'b', y: 'u', v: 10 },
    ];
    const spec = parseSpec({
      specVersion: '1.2',
      mark: 'rect',
      encoding: {
        x: { field: 'x', type: 'nominal' },
        y: { field: 'y', type: 'nominal' },
        color: { field: 'v', type: 'quantitative' },
      },
      data: { values },
    });
    const resolved = ready(spec);
    expect(
      legendItems(resolved.spec, undefined, resolved.context, resolved.tables).map(
        ({ label, color }) => ({
          label,
          color,
        }),
      ),
    ).toEqual([
      { label: '0', color: sequentialColor(0) },
      { label: '10', color: sequentialColor(1) },
    ]);
    expect(resolved.context.geometry.mark).toBe('rect');
    if (resolved.context.geometry.mark === 'rect') {
      expect(resolved.context.geometry.rects.map((rect) => rect.color)).toEqual([
        sequentialColor(0),
        sequentialColor(1),
      ]);
    }
  });
});
