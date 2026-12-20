import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, test } from 'vite-plus/test';
import NetworkGraph from '../../src/svelte/NetworkGraph.svelte';
import type { NetworkEdge, NetworkNode } from '../../src/svelte/network.ts';

const nodes: readonly NetworkNode[] = [
  { id: 'alpha', label: 'Alpha', kind: 'person', href: '#alpha' },
  { id: 'beta', label: 'Beta', kind: 'person', href: '#beta' },
  { id: 'gamma', label: 'Gamma', kind: 'project', href: '#gamma' },
  { id: 'delta', label: 'Delta', kind: 'project', href: '#delta' },
];

const edges: readonly NetworkEdge[] = [
  { source: 'alpha', target: 'beta', kind: 'knows' },
  { source: 'beta', target: 'gamma', kind: 'works on' },
  { source: 'gamma', target: 'delta', kind: 'contains' },
];

const kindColours = {
  person: 'var(--color-chart-1)',
  project: 'var(--color-chart-2)',
  knows: 'var(--color-chart-3)',
  'works on': 'var(--color-chart-4)',
  contains: 'var(--color-neutral)',
};

type Props = ComponentProps<typeof NetworkGraph>;

const renderGraph = (extra: Partial<Props> = {}): string =>
  render(NetworkGraph, {
    props: {
      nodes,
      edges,
      kindColours,
      title: 'People and projects',
      animate: false,
      ...extra,
    },
  }).body;

const svg = (html: string): string => {
  const start = html.indexOf('<svg');
  const end = html.indexOf('</svg>');
  if (start < 0 || end < 0) throw new Error('Expected an SVG surface');
  return html.slice(start, end);
};

const count = (html: string, pattern: RegExp): number => html.match(pattern)?.length ?? 0;

describe('accessible contract', () => {
  test('names the interactive graph and describes its controls', () => {
    const html = renderGraph();

    expect(html).toContain('role="application"');
    expect(html).toContain('aria-label="People and projects"');
    expect(html).toContain('aria-describedby="network-instructions-');
    expect(html).toContain('Drag the background to pan and a node to move it');
  });

  test('always includes the same nodes and links as a named list', () => {
    const html = renderGraph();

    expect(html).toContain('<ul aria-label="People and projects"');
    expect(html).toContain('href="#alpha"');
    expect(html).toContain('Alpha');
    expect(html).toContain('person');
    expect(html).toContain('knows:');
    expect(html).toContain('Beta');
    expect(html).toContain('tabindex="-1"');
  });

  test('makes list links keyboard-visible when the list is shown', () => {
    const html = renderGraph({ showList: true, listLabel: 'Graph as a list' });

    expect(html).toContain('<ul aria-label="Graph as a list"');
    expect(html).toContain('<div class="overflow-x-auto">');
    expect(html).not.toContain('tabindex="-1"');
  });

  test('uses caller copy for the legend and list', () => {
    const html = renderGraph({ legendLabel: 'Kinds', listLabel: 'Links' });

    expect(html).toContain('aria-label="Kinds"');
    expect(html).toContain('aria-label="Links"');
  });
});

describe('graph rendering', () => {
  test('renders nodes as links and maps node and edge kinds to colour tokens', () => {
    const html = svg(renderGraph());

    expect(html).toContain('aria-label="Alpha"');
    expect(html).toContain('href="#alpha"');
    expect(html).toContain('fill="var(--color-chart-1)"');
    expect(html).toContain('stroke="var(--color-chart-3)"');
  });

  test('limits both the drawing and the list to the focused neighbourhood', () => {
    const html = renderGraph({ focusId: 'beta', hops: 1, showLabels: false });

    expect(count(svg(html), /<a /g)).toBe(3);
    expect(html).not.toContain('Delta');
  });

  test('renders three hundred node links', () => {
    const manyNodes = Array.from({ length: 300 }, (_unused, index) => ({
      id: `n${index}`,
      label: `Node ${index}`,
      kind: 'item',
      href: `#n${index}`,
    }));
    const manyEdges = manyNodes.slice(1).map((entry, index) => ({
      source: entry.id,
      target: manyNodes[index]?.id ?? '',
      kind: 'next',
    }));
    const html = renderGraph({
      nodes: manyNodes,
      edges: manyEdges,
      title: 'Large network',
      kindColours: { item: 'var(--color-chart-1)', next: 'var(--color-neutral)' },
      showLabels: false,
    });

    expect(count(svg(html), /<a /g)).toBe(300);
  });

  test('renders an unknown focus as an empty graph without throwing', () => {
    const html = renderGraph({ focusId: 'missing' });

    expect(html).toContain('role="application"');
    expect(count(svg(html), /<a /g)).toBe(0);
  });

  test('omits hrefs with unsafe schemes in the graph and the list', () => {
    const html = renderGraph({
      nodes: [{ id: 'unsafe', label: 'Unsafe', kind: 'item', href: ' \tJaVaScRiPt:alert(1)' }],
      edges: [],
    });

    expect(html).toContain('aria-label="Unsafe"');
    expect(html.toLowerCase()).not.toContain('javascript:');
  });
});
