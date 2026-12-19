import { render } from 'svelte/server';
import { describe, expect, it } from 'vite-plus/test';
import { resolveChart } from '../../src/core/index.ts';
import { parseSpec, seriesSpec, type ChartKind, type ChartSeries } from '../../src/spec/index.ts';
import { Chart } from '../../src/svelte/index.ts';

const entry = (key: string, label: string, values: ReadonlyArray<number>): ChartSeries => ({
  key,
  label,
  points: values.map((value, index) => ({ label: ['Sep', 'Oct'][index] ?? '', value })),
});

const series = (count: number): ChartSeries[] =>
  Array.from({ length: count }, (_, index) =>
    entry(`key-${index}`, `Series ${index + 1}`, [index + 1, index + 2]),
  );

const ssr = (spec: ChartSeries[] | ReturnType<typeof seriesSpec>, kind: ChartKind = 'line') =>
  render(Chart, {
    props: {
      spec: Array.isArray(spec) ? seriesSpec(spec, kind, { title: 'Observations' }) : spec,
    },
  }).body;

const count = (html: string, pattern: RegExp): number => html.match(pattern)?.length ?? 0;

describe('migrated series charts in SSR', () => {
  it.each(['line', 'area', 'bar'] as const)(
    'round-trips %s marks and tables for one, four and five series',
    (kind) => {
      for (const size of [1, 4, 5]) {
        const html = ssr(series(size), kind);
        const marks = kind === 'bar' ? count(html, /<rect /g) : count(html, /<path /g);
        expect(marks).toBe(kind === 'bar' ? size * 2 : size);
        expect(count(html, /<table /g)).toBe(1);
        expect(count(html, /<th scope="row">/g)).toBe(2);
        expect(count(html, /<th scope="col">/g)).toBe(size + (kind === 'bar' && size > 1 ? 2 : 1));
      }
    },
  );

  it('uses four theme slots and neutral for the fifth series without cycling', () => {
    const html = ssr(series(5));
    for (const slot of [1, 2, 3, 4]) {
      expect(html).toContain(`stroke="var(--color-chart-${slot})"`);
    }
    expect(html).toContain('stroke="var(--color-neutral)"');
    expect(count(html, /stroke="var\(--color-chart-1\)"/g)).toBe(1);
  });

  it('labels the last point for one through four series and omits direct labels at five', () => {
    expect(count(ssr(series(1)), /data-direct-label/g)).toBe(1);
    expect(count(ssr(series(4)), /data-direct-label/g)).toBe(4);
    expect(count(ssr(series(5)), /data-direct-label/g)).toBe(0);
  });

  it('renders a named legend outside the SVG with labels rather than keys', () => {
    const html = ssr(
      seriesSpec(series(2), 'line', { title: 'Observations', legendLabel: 'Kinds' }),
    );
    expect(html.indexOf('data-chart-legend')).toBeLessThan(html.indexOf('<svg'));
    expect(html).toContain('aria-label="Kinds"');
    expect(html).toContain('Series 1');
    expect(html).toContain('Series 2');
    expect(html).not.toContain('key-0');
  });

  it('keeps the wide table hidden by default and reveals it with showTable', () => {
    const spec = seriesSpec(series(2), 'line', {
      title: 'Observations',
      categoryLabel: 'Month',
      tableLabel: 'Monthly observations',
    });
    const hidden = render(Chart, { props: { spec } }).body;
    expect(hidden).toMatch(/<table style="position:absolute;[^"]*" data-chart-table="">/);
    expect(hidden).toContain('<caption>Monthly observations</caption>');
    expect(hidden).toContain('<th scope="col">Month</th>');
    expect(hidden).toContain('<th scope="col">Series 1</th>');
    expect(hidden).toContain('<th scope="row">Sep</th>');

    const visible = render(Chart, { props: { spec, showTable: true } }).body;
    expect(visible).toContain('<table data-chart-table="">');
    expect(visible).not.toMatch(/<table style="position:absolute;/);
  });

  it('renders migration descriptions and lets explicit props override them', () => {
    const spec = seriesSpec(series(1), 'line', {
      title: 'Observations',
      description: 'Migration description',
      tableLabel: 'Migration caption',
    });
    expect(render(Chart, { props: { spec } }).body).toContain('Migration description');
    const html = render(Chart, {
      props: { spec, description: 'Explicit description', tableLabel: 'Explicit caption' },
    }).body;
    expect(html).toContain('Explicit description');
    expect(html).toContain('<caption>Explicit caption</caption>');
    expect(html).not.toContain('Migration description');
  });

  it('formats table values and y-axis ticks with the renderer formatter', () => {
    const html = render(Chart, {
      props: {
        spec: seriesSpec(series(1), 'line', { title: 'Rain' }),
        formatValue: (v) => `${v} mm`,
      },
    }).body;
    expect(html).toContain('<td>1 mm</td>');
    expect(html).toContain(' mm</text>');
  });

  it('draws one y axis and a baseline, with a zero-or-minimum domain', () => {
    const html = ssr(series(2));
    expect(count(html, /data-y-axis/g)).toBe(1);
    expect(count(html, /data-zero-line/g)).toBe(1);

    const makeSpec = (values: ReadonlyArray<number>) =>
      parseSpec({
        specVersion: '1.2',
        mark: 'line',
        encoding: {
          x: { field: 'category', type: 'nominal' },
          y: { field: 'value', type: 'quantitative' },
        },
        data: { values: values.map((value, index) => ({ category: String(index), value })) },
      });
    const positive = resolveChart(makeSpec([2, 4]), { width: 640, height: 360 }, undefined, {
      defaultZero: true,
    });
    const negative = resolveChart(makeSpec([-2, -4]), { width: 640, height: 360 }, undefined, {
      defaultZero: true,
    });
    const zero = resolveChart(makeSpec([0]), { width: 640, height: 360 }, undefined, {
      defaultZero: true,
    });
    expect(positive.kind).toBe('ready');
    expect(negative.kind).toBe('ready');
    expect(zero.kind).toBe('ready');
    if (positive.kind === 'ready') expect(positive.context.scales.y?.domain).toEqual([0, 4]);
    if (negative.kind === 'ready') expect(negative.context.scales.y?.domain).toEqual([-4, 0]);
    if (zero.kind === 'ready') expect(zero.context.scales.y?.domain).toEqual([0, 1]);
  });

  it('does not mark a range axis that excludes zero as a zero baseline', () => {
    const spec = parseSpec({
      specVersion: '1.2',
      mark: 'bar',
      encoding: {
        x: { field: 'category', type: 'nominal' },
        y: { field: 'low', type: 'quantitative' },
        y2: { field: 'high', type: 'quantitative' },
      },
      data: { values: [{ category: 'A', low: 5, high: 25 }] },
    });
    const html = render(Chart, { props: { spec } }).body;
    expect(html).not.toContain('data-zero-line');
    expect(html).toContain('data-x-axis');
  });
});

it('renders an empty migrated series with its table and accessible name', () => {
  const html = ssr(seriesSpec([], 'line', { title: 'Nothing recorded' }));
  expect(html).toContain('aria-label="Nothing recorded"');
  expect(html).toContain('<table');
  expect(html).toContain('<caption>Nothing recorded</caption>');
});
