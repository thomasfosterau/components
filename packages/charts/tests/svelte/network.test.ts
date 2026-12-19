import { describe, expect, it } from 'vite-plus/test';
import {
  advanceNetworkLayout,
  buildNetworkNeighbours,
  createNetworkLayout,
  moveNetworkNode,
  panNetworkViewport,
  selectNetwork,
  settleNetworkLayout,
  zoomNetworkViewport,
} from '../../src/svelte/network.ts';
import type { NetworkEdge, NetworkNode } from '../../src/svelte/network.ts';
import { safeNetworkHref } from '../../src/svelte/safe-href.ts';

const node = (id: string): NetworkNode => ({
  id,
  label: id.toUpperCase(),
  kind: 'item',
  href: `#${id}`,
});

const edge = (source: string, target: string): NetworkEdge => ({
  source,
  target,
  kind: 'related',
});

const nodes = ['a', 'b', 'c', 'd', 'e'].map(node);
const edges = [edge('a', 'b'), edge('b', 'c'), edge('c', 'd'), edge('a', 'e')];

describe('network selection', () => {
  it('keeps the whole graph and ignores edges with missing endpoints', () => {
    const selected = selectNetwork(nodes, [...edges, edge('a', 'missing')]);

    expect(selected.nodes.map((entry) => entry.id)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(selected.edges).toEqual(edges);
  });

  it('selects an undirected neighbourhood to the requested depth', () => {
    expect(selectNetwork(nodes, edges, 'a', 1)).toEqual({
      nodes: [nodes[0], nodes[1], nodes[4]],
      edges: [edges[0], edges[3]],
    });
    expect(selectNetwork(nodes, edges, 'c', 1).nodes.map((entry) => entry.id)).toEqual([
      'b',
      'c',
      'd',
    ]);
    expect(selectNetwork(nodes, edges, 'a', 2).nodes.map((entry) => entry.id)).toEqual([
      'a',
      'b',
      'c',
      'e',
    ]);
  });

  it('keeps only the focus at zero hops and returns empty for an unknown focus', () => {
    expect(selectNetwork(nodes, edges, 'a', 0)).toEqual({ nodes: [nodes[0]], edges: [] });
    expect(selectNetwork(nodes, edges, 'missing', 2)).toEqual({ nodes: [], edges: [] });
  });

  it('lists both sides of a link and a self-link only once', () => {
    const data = selectNetwork([nodes[0]!, nodes[1]!], [edge('a', 'b'), edge('a', 'a')]);
    const neighbours = buildNetworkNeighbours(data);

    expect(neighbours.get('a')?.map((entry) => entry.node.id)).toEqual(['b', 'a']);
    expect(neighbours.get('b')?.map((entry) => entry.node.id)).toEqual(['a']);
  });
});

describe('force layout', () => {
  it('is deterministic and centres and pins the local focus', () => {
    const first = createNetworkLayout(nodes, edges, 640, 480, 'c');
    const second = createNetworkLayout(nodes, edges, 640, 480, 'c');
    const focus = first.nodes.find((entry) => entry.id === 'c');

    expect(first).toEqual(second);
    expect(focus).toMatchObject({ x: 320, y: 240, fixed: true });
  });

  it('advances without mutating the previous layout', () => {
    const initial = createNetworkLayout(nodes, edges, 640, 480);
    const before = initial.nodes.map((entry) => ({ ...entry }));
    const next = advanceNetworkLayout(initial, 640, 480, 1);

    expect(initial.nodes).toEqual(before);
    expect(next.nodes).not.toEqual(before);
  });

  it('moves and pins a dragged node', () => {
    const initial = createNetworkLayout(nodes, edges, 640, 480);
    const moved = moveNetworkNode(initial, 'a', 100, 120, true);

    expect(moved.nodes.find((entry) => entry.id === 'a')).toMatchObject({
      x: 100,
      y: 120,
      vx: 0,
      vy: 0,
      fixed: true,
    });
    expect(initial.nodes.find((entry) => entry.id === 'a')?.x).not.toBe(100);
  });

  it('settles a few hundred nodes to finite positions', () => {
    const manyNodes = Array.from({ length: 300 }, (_unused, index) => node(`n${index}`));
    const manyEdges = manyNodes.slice(1).flatMap((entry, index) => {
      const linked = [edge(entry.id, manyNodes[index]?.id ?? '')];
      if (index % 7 === 0) linked.push(edge(entry.id, manyNodes[0]?.id ?? ''));
      return linked;
    });
    const initial = createNetworkLayout(manyNodes, manyEdges, 800, 600);
    const settled = settleNetworkLayout(initial, 800, 600);

    expect(settled.nodes).toHaveLength(300);
    expect(new Set(settled.nodes.map((entry) => entry.id)).size).toBe(300);
    expect(
      settled.nodes.every(
        (entry) =>
          Number.isFinite(entry.x) &&
          Number.isFinite(entry.y) &&
          Number.isFinite(entry.vx) &&
          Number.isFinite(entry.vy),
      ),
    ).toBe(true);
  });
});

describe('network viewport', () => {
  const viewport = { offsetX: 100, offsetY: 50, zoom: 2 };

  it('pans one-for-one in screen coordinates', () => {
    expect(panNetworkViewport(viewport, 10, -4)).toEqual({
      offsetX: 110,
      offsetY: 46,
      zoom: 2,
    });
  });

  it('keeps the point under the pointer fixed while zooming', () => {
    const point = { x: 300, y: 150 };
    const before = {
      x: (point.x - viewport.offsetX) / viewport.zoom,
      y: (point.y - viewport.offsetY) / viewport.zoom,
    };
    const zoomed = zoomNetworkViewport(viewport, point, 1.1);
    const after = {
      x: (point.x - zoomed.offsetX) / zoomed.zoom,
      y: (point.y - zoomed.offsetY) / zoomed.zoom,
    };

    expect(zoomed.zoom).toBeCloseTo(2.2);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it('clamps zoom at both ends', () => {
    const point = { x: 0, y: 0 };
    expect(zoomNetworkViewport({ ...viewport, zoom: 3.5 }, point, 4).zoom).toBe(4);
    expect(zoomNetworkViewport({ ...viewport, zoom: 0.5 }, point, 0.1).zoom).toBe(0.25);
  });
});

describe('safeNetworkHref', () => {
  it.each([
    '#alpha',
    '/people/ada',
    './ada',
    '../ada',
    'people/ada',
    '?q=ada',
    '//example.com/ada',
  ])('keeps relative URL %s', (href) => {
    expect(safeNetworkHref(href)).toBe(href);
  });

  it.each(['https://example.com/ada', 'mailto:ada@example.com', 'tel:+123456789'])(
    'keeps safe scheme %s',
    (href) => {
      expect(safeNetworkHref(href)).toBe(href);
    },
  );

  it.each([
    'javascript:alert(1)',
    'data:text/html,hello',
    'vbscript:msgbox(1)',
    ' \tJaVaScRiPt:alert(1)',
  ])('drops unsafe URL %s', (href) => {
    expect(safeNetworkHref(href)).toBeUndefined();
  });

  it('cleans browser-ignored whitespace before checking the scheme', () => {
    expect(safeNetworkHref(' \n/people/ada\t ')).toBe('/people/ada');
  });
});
