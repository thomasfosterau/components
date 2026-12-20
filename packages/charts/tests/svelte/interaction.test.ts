// @vitest-environment happy-dom
import { flushSync, mount, unmount, type ComponentProps } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { parseSpec, seriesSpec, type Datum } from '../../src/spec/index.ts';
import { Chart } from '../../src/svelte/index.ts';
import { instanceOf } from '../dom.ts';

const values: ReadonlyArray<Datum> = [
  { date: '2024-01-01', price: 100, ticker: 'AAPL' },
  { date: '2024-01-01', price: 200, ticker: 'GOOG' },
  { date: '2024-01-02', price: 110, ticker: 'AAPL' },
  { date: '2024-01-02', price: 190, ticker: 'GOOG' },
];

const spec = parseSpec({
  specVersion: '1',
  mark: 'line',
  encoding: {
    x: { field: 'date', type: 'temporal' },
    y: { field: 'price', type: 'quantitative' },
    color: { field: 'ticker', type: 'nominal' },
  },
  data: { values },
  config: { title: 'Prices' },
});

const cleanups: Array<() => void> = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

function mountChart(props: ComponentProps<typeof Chart>): HTMLElement {
  const target = document.createElement('div');
  document.body.append(target);
  const component = mount(Chart, { target, props });
  cleanups.push(() => {
    void unmount(component);
    target.remove();
  });
  flushSync();
  return target;
}

function svgOf(target: HTMLElement): SVGSVGElement {
  return instanceOf(target.querySelector('svg'), SVGSVGElement);
}

function key(svg: SVGSVGElement, value: string): void {
  svg.dispatchEvent(new KeyboardEvent('keydown', { key: value, bubbles: true }));
  flushSync();
}

function rowCells(row: Element | null | undefined): string[] {
  if (row == null) throw new Error('expected a table row');
  return [...row.querySelectorAll('td')].map((cell) => cell.textContent ?? '');
}

function dataRows(target: HTMLElement): string[][] {
  return [...target.querySelectorAll('[data-chart-table] tbody tr')].map((row) => rowCells(row));
}

function tooltipCells(target: HTMLElement): string[] {
  return rowCells(target.querySelector('[data-chart-tooltip-row]'));
}

describe('interactive Chart', () => {
  it('reaches every datum with arrows and shows its formatted data-table row', () => {
    const target = mountChart({ spec, interactive: true });
    const svg = svgOf(target);
    const rows = dataRows(target);
    const visited: string[][] = [];

    svg.focus();
    flushSync();
    visited.push(tooltipCells(target));
    expect(target.querySelector('[data-chart-focus-marker]')).not.toBeNull();

    for (const arrow of ['ArrowRight', 'ArrowDown', 'ArrowLeft']) {
      key(svg, arrow);
      visited.push(tooltipCells(target));
    }

    expect(visited).toEqual([rows[0], rows[2], rows[3], rows[1]]);
    expect(new Set(visited.map((row) => row.join('\0'))).size).toBe(rows.length);
  });

  it('shows the same tooltip on pointer hover and selects the datum on click', () => {
    const onSelect = vi.fn<(datum: Datum) => void>();
    const target = mountChart({ spec, interactive: true, onSelect });
    const point = target.querySelectorAll('[data-chart-point]')[2];
    expect(point).toBeDefined();
    if (point === undefined) return;

    point.dispatchEvent(new Event('pointerenter', { bubbles: true }));
    flushSync();
    expect(tooltipCells(target)).toEqual(dataRows(target)[1]);

    point.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    flushSync();
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(values[1]);
  });

  it('selects the active datum with Enter', () => {
    const onSelect = vi.fn<(datum: Datum) => void>();
    const target = mountChart({ spec, interactive: true, onSelect });
    const svg = svgOf(target);
    svg.focus();
    flushSync();
    key(svg, 'Enter');
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(values[0]);
  });

  it('honours config.tooltip false without disabling keyboard selection', () => {
    const onSelect = vi.fn<(datum: Datum) => void>();
    const target = mountChart({
      spec: parseSpec({ ...spec, config: { title: 'Prices', tooltip: false } }),
      interactive: true,
      onSelect,
    });
    const svg = svgOf(target);
    svg.focus();
    flushSync();

    expect(target.querySelector('[data-chart-tooltip]')).toBeNull();
    expect(target.querySelector('[data-chart-focus-marker]')).not.toBeNull();
    key(svg, 'Enter');
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(values[0]);
  });
});

describe('Chart data tables', () => {
  it('renders migrated series columns whose channel keys repeat', () => {
    const target = mountChart({
      spec: seriesSpec(
        [
          { key: 'a', label: 'A', points: [{ label: 'Sep', value: 1 }] },
          { key: 'b', label: 'B', points: [{ label: 'Sep', value: 2 }] },
        ],
        'line',
        { title: 'Observations' },
      ),
    });

    expect(target.querySelectorAll('[data-chart-table] thead th')).toHaveLength(3);
    expect(dataRows(target)).toEqual([['1', '2']]);
  });
});
