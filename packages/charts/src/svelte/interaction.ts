import {
  isDataRef,
  isLayerSpec,
  layerAsSpec,
  type ChartSpec,
  type Data,
} from '@thomasfosterau/charts';
import {
  makeAccessor,
  sequentialColor,
  type ChartContext,
  type computeContext,
  type DataRows,
  type DataTable,
  type Geometry,
} from '@thomasfosterau/charts/core';
import { NEUTRAL_CHART_COLOR } from './palette.ts';

type ChartDocument = Parameters<typeof computeContext>[0];
type Datum = DataRows[number];

export interface LegendItem {
  readonly key: string;
  readonly label: string;
  readonly color: string;
}

export type PointShape =
  | { readonly kind: 'circle'; readonly x: number; readonly y: number; readonly radius: number }
  | {
      readonly kind: 'rect';
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
    }
  | {
      readonly kind: 'line';
      readonly x1: number;
      readonly y1: number;
      readonly x2: number;
      readonly y2: number;
    }
  | { readonly kind: 'path'; readonly d: string; readonly transform: string };

export interface ChartPoint {
  readonly id: string;
  readonly datum: Datum;
  readonly x: number;
  readonly y: number;
  readonly order: number;
  readonly series: string;
  readonly headers: ReadonlyArray<string>;
  readonly cells: ReadonlyArray<string>;
  readonly shape: PointShape;
}

interface Unit {
  readonly spec: ChartSpec;
  readonly rows: DataRows;
  readonly table: DataTable;
}

function resolveRows(source: Data | undefined, rows: DataRows | undefined): DataRows {
  if (rows !== undefined) return rows;
  if (source === undefined || isDataRef(source)) return [];
  return source.values;
}

function unitsOf(
  document: ChartDocument,
  data: DataRows | undefined,
  tables: ReadonlyArray<DataTable>,
): Unit[] {
  if (!isLayerSpec(document)) {
    const table = tables[0];
    return table === undefined
      ? []
      : [{ spec: document, rows: resolveRows(document.data, data), table }];
  }
  const shared = document.data === undefined ? data : resolveRows(document.data, data);
  return document.layer.flatMap((layer, index) => {
    const table = tables[index];
    if (table === undefined) return [];
    return [
      {
        spec: layerAsSpec(document, index),
        rows:
          layer.data === undefined
            ? resolveRows(undefined, shared)
            : resolveRows(layer.data, undefined),
        table,
      },
    ];
  });
}

function rowIndicesOf(rows: DataRows): Map<Datum, number[]> {
  const indices = new Map<Datum, number[]>();
  rows.forEach((datum, index) => {
    const existing = indices.get(datum);
    if (existing) existing.push(index);
    else indices.set(datum, [index]);
  });
  return indices;
}

function formattedValue(value: ReturnType<ReturnType<typeof makeAccessor>>): string {
  if (value === null) return '';
  if (!(value instanceof Date)) return String(value);
  const iso = value.toISOString();
  return iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : iso;
}

export function hasColorChannel(document: ChartDocument): boolean {
  return isLayerSpec(document)
    ? document.layer.some((layer) => layer.encoding.color !== undefined)
    : document.encoding.color !== undefined;
}

export function legendItems(
  document: ChartDocument,
  data: DataRows | undefined,
  context: ChartContext,
  tables: ReadonlyArray<DataTable>,
): LegendItem[] {
  const scale = context.scales.color;
  if (scale === undefined) return [];
  if (scale.kind === 'ordinal') {
    return scale.domain.map((value) => {
      const key = String(value);
      const resolved = scale.apply(value);
      return {
        key,
        label: key,
        color: typeof resolved === 'string' ? resolved : NEUTRAL_CHART_COLOR,
      };
    });
  }
  const items = new Map<string, LegendItem>();
  for (const unit of unitsOf(document, data, tables)) {
    const channel = unit.spec.encoding.color;
    if (channel === undefined) continue;
    const read = makeAccessor(channel);
    const colorColumn = unit.table.columns.findIndex((column) => column.channels.includes('color'));
    unit.rows.forEach((datum, rowIndex) => {
      const value = read(datum);
      if (value === null) return;
      const resolved = scale.apply(value);
      const color =
        typeof resolved === 'string'
          ? resolved
          : typeof resolved === 'number' && Number.isFinite(resolved)
            ? sequentialColor(resolved)
            : undefined;
      if (color === undefined) return;
      const label =
        colorColumn >= 0 ? (unit.table.rows[rowIndex]?.[colorColumn] ?? '') : formattedValue(value);
      const key = `${color}\0${label}`;
      if (!items.has(key)) items.set(key, { key, label, color });
    });
  }
  return [...items.values()];
}

export function chartPoints(
  document: ChartDocument,
  data: DataRows | undefined,
  context: ChartContext,
  tables: ReadonlyArray<DataTable>,
): ChartPoint[] {
  const units = unitsOf(document, data, tables);
  const points: ChartPoint[] = [];
  context.layers.forEach((geometry, layerIndex) => {
    const unit = units[layerIndex];
    if (unit === undefined) return;
    const indices = rowIndicesOf(unit.rows);
    const color = unit.spec.encoding.color;
    const readColor = color === undefined ? undefined : makeAccessor(color);
    const headers = unit.table.columns.map((column) => column.header);
    const add = (datum: Datum, x: number, y: number, series: string, shape: PointShape): void => {
      const rowIndex = indices.get(datum)?.shift() ?? -1;
      points.push({
        id: `${layerIndex}:${rowIndex}:${points.length}`,
        datum,
        x,
        y,
        order: points.length,
        series,
        headers,
        cells: rowIndex >= 0 ? (unit.table.rows[rowIndex] ?? []) : [],
        shape,
      });
    };
    const seriesOf = (datum: Datum): string => {
      const value = readColor?.(datum);
      return value === null || value === undefined
        ? `${layerIndex}:all`
        : `${layerIndex}:color:${formattedValue(value)}`;
    };
    addGeometry(geometry, add, seriesOf, layerIndex);
  });
  return points;
}

function addGeometry(
  geometry: Geometry,
  add: (datum: Datum, x: number, y: number, series: string, shape: PointShape) => void,
  seriesOf: (datum: Datum) => string,
  layerIndex: number,
): void {
  switch (geometry.mark) {
    case 'line':
    case 'area':
      geometry.series.forEach((series, seriesIndex) => {
        series.points.forEach((point) => {
          add(point.datum, point.x, point.y, `${layerIndex}:series:${seriesIndex}`, {
            kind: 'circle',
            x: point.x,
            y: point.y,
            radius: 8,
          });
        });
      });
      break;
    case 'bar':
    case 'rect':
      const rects = geometry.mark === 'bar' ? geometry.bars : geometry.rects;
      rects.forEach((rect) => {
        add(rect.datum, rect.x + rect.width / 2, rect.y + rect.height / 2, seriesOf(rect.datum), {
          kind: 'rect',
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
        });
      });
      break;
    case 'point':
      geometry.points.forEach((point) => {
        add(point.datum, point.cx, point.cy, seriesOf(point.datum), {
          kind: 'circle',
          x: point.cx,
          y: point.cy,
          radius: Math.max(8, point.r + 2),
        });
      });
      break;
    case 'rule':
      geometry.rules.forEach((rule) => {
        add(rule.datum, (rule.x1 + rule.x2) / 2, (rule.y1 + rule.y2) / 2, seriesOf(rule.datum), {
          kind: 'line',
          x1: rule.x1,
          y1: rule.y1,
          x2: rule.x2,
          y2: rule.y2,
        });
      });
      break;
    case 'tree':
      geometry.nodes.forEach((node) => {
        add(
          node.datum,
          node.x + node.width / 2,
          node.y + node.height / 2,
          `${layerIndex}:depth:${node.depth}`,
          { kind: 'rect', x: node.x, y: node.y, width: node.width, height: node.height },
        );
      });
      break;
    case 'sector':
      geometry.sectors.forEach((slice) => {
        const angle = (slice.startAngle + slice.endAngle) / 2;
        const radius = (geometry.radius + geometry.innerRadius) / 2;
        const x = geometry.center.x + Math.sin(angle) * radius;
        const y = geometry.center.y - Math.cos(angle) * radius;
        add(slice.datum, x, y, seriesOf(slice.datum), {
          kind: 'path',
          d: slice.path,
          transform: `translate(${geometry.center.x},${geometry.center.y})`,
        });
      });
      break;
  }
}

export function isArrowKey(key: string): boolean {
  return key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown';
}

export function nextPointIndex(
  points: ReadonlyArray<ChartPoint>,
  current: number,
  key: string,
): number {
  if (points.length === 0) return -1;
  if (current < 0 || current >= points.length) return 0;
  const point = points[current];
  if (point === undefined) return 0;
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    const direction = key === 'ArrowLeft' ? -1 : 1;
    const candidates = points.filter(
      (candidate) =>
        candidate.series === point.series &&
        ((candidate.x - point.x) * direction > 0 ||
          (candidate.x === point.x && (candidate.order - point.order) * direction > 0)),
    );
    const first = candidates[0];
    if (first === undefined) return current;
    return candidates.reduce<number>((best, candidate) => {
      const currentBest = points[best];
      if (currentBest === undefined) return candidate.order;
      const xDifference = (candidate.x - currentBest.x) * direction;
      if (xDifference !== 0) return xDifference < 0 ? candidate.order : best;
      return (candidate.order - currentBest.order) * direction < 0 ? candidate.order : best;
    }, first.order);
  }
  if (key === 'ArrowUp' || key === 'ArrowDown') {
    const series = [...new Set(points.map((candidate) => candidate.series))];
    const currentSeries = series.indexOf(point.series);
    const target = series[currentSeries + (key === 'ArrowUp' ? -1 : 1)];
    if (target === undefined) return current;
    const candidates = points.filter((candidate) => candidate.series === target);
    const first = candidates[0];
    if (first === undefined) return current;
    return candidates.reduce<number>((best, candidate) => {
      const currentBest = points[best];
      if (currentBest === undefined) return candidate.order;
      const distance = Math.abs(candidate.x - point.x) - Math.abs(currentBest.x - point.x);
      if (distance !== 0) return distance < 0 ? candidate.order : best;
      const yDistance = Math.abs(candidate.y - point.y) - Math.abs(currentBest.y - point.y);
      if (yDistance !== 0) return yDistance < 0 ? candidate.order : best;
      return candidate.order < currentBest.order ? candidate.order : best;
    }, first.order);
  }
  return current;
}
