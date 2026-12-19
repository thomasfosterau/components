import { describe, expect, it } from 'vite-plus/test';
import { CATEGORICAL_PALETTE, computeContext, resolveChart } from '../../src/core/index.ts';
import {
  parseSpec,
  SERIES_CHART_EXTENSION,
  seriesChartExtension,
  seriesSpec,
  type ChartSeries,
} from '../../src/spec/index.ts';

const entry = (key: string, label: string, values: ReadonlyArray<number>): ChartSeries => ({
  key,
  label,
  points: values.map((value, index) => ({ label: ['Sep', 'Oct', 'Nov'][index] ?? '', value })),
});

describe('seriesSpec', () => {
  it.each(['line', 'area', 'bar'] as const)('round-trips %s specs as JSON', (kind) => {
    const spec = seriesSpec([entry('a', 'Alpha', [1, 2])], kind, {
      title: 'Observations',
      description: 'By month',
      categoryLabel: 'Month',
    });
    expect(spec.mark).toBe(kind);
    expect(spec.scales?.y?.zero).toBe(true);
    expect(seriesChartExtension(spec)).toMatchObject({
      description: 'By month',
      categoryLabel: 'Month',
      series: [{ key: 'a', label: 'Alpha' }],
    });
    expect(parseSpec(JSON.parse(JSON.stringify(spec)))).toEqual(spec);
    expect(spec.extensions?.[SERIES_CHART_EXTENSION]).toBeDefined();
  });

  it('uses series order, not key order, for colours and keeps empty series in the domain', () => {
    const spec = seriesSpec([
      entry('z-last-alphabetically', 'First', []),
      entry('a-first-alphabetically', 'Second', [2]),
    ]);
    const context = computeContext(spec, { width: 640, height: 360 });
    expect(context.scales.color?.domain).toEqual([
      'z-last-alphabetically',
      'a-first-alphabetically',
    ]);
    expect(context.scales.color?.range).toEqual([CATEGORICAL_PALETTE[0], CATEGORICAL_PALETTE[1]]);
    expect(context.scales.color?.apply('z-last-alphabetically')).not.toBe(
      context.scales.color?.apply('a-first-alphabetically'),
    );
  });

  it('keeps duplicate labels as distinct series', () => {
    const spec = seriesSpec([entry('a', 'Same', [1]), entry('b', 'Same', [2])]);
    const context = computeContext(spec, { width: 640, height: 360 });
    expect(context.scales.color?.domain).toEqual(['a', 'b']);
    expect(context.geometry.mark).toBe('line');
    if (context.geometry.mark === 'line') {
      expect(context.geometry.series.map((series) => series.key)).toEqual(['a', 'b']);
    }
  });

  it('projects categories as row headers and series as column headers', () => {
    const spec = seriesSpec(
      [
        entry('a', 'Alpha', [1, 2]),
        { key: 'b', label: 'Beta', points: [{ label: 'Sep', value: 9 }] },
      ],
      'line',
      { title: 'Observations', categoryLabel: 'Month' },
    );
    const result = resolveChart(spec, { width: 640, height: 360 }, undefined, {
      formatValue: (value) => `${value} mm`,
    });
    expect(result.kind).toBe('ready');
    if (result.kind !== 'ready') return;
    expect(result.table).toEqual({
      caption: 'Observations',
      columns: [
        { channels: ['x'], header: 'Month' },
        { channels: ['y'], header: 'Alpha' },
        { channels: ['y'], header: 'Beta' },
      ],
      rows: [
        ['Sep', '1 mm', '9 mm'],
        ['Oct', '2 mm', '0 mm'],
      ],
      rowHeader: true,
    });
  });

  it('adds a formatted total to a stacked bar table', () => {
    const spec = seriesSpec([entry('a', 'Alpha', [1]), entry('b', 'Beta', [2])], 'bar');
    const result = resolveChart(spec, { width: 640, height: 360 }, undefined, {
      formatValue: (value) => `${value} kg`,
    });
    expect(result.kind).toBe('ready');
    if (result.kind !== 'ready') return;
    expect(result.table.columns.at(-1)).toEqual({
      channels: [],
      header: 'Total',
      derived: 'total',
    });
    expect(result.table.rows[0]?.at(-1)).toBe('3 kg');
  });
});
