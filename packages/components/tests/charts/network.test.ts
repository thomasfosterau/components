import { describe, expect, it } from 'vite-plus/test';
import {
  advanceNetworkLayout,
  buildNetworkNeighbours,
  createNetworkLayout,
  moveNetworkNode,
  selectNetwork,
  settleNetworkLayout,
} from '../../src/lib/charts/network.ts';
import type { NetworkEdge, NetworkNode } from '../../src/lib/charts/types.ts';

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
