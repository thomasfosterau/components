import { describe, expect, test } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import { render } from 'vitest-browser-svelte';
import NetworkGraph from '../../src/lib/charts/NetworkGraph.svelte';
import type { NetworkEdge, NetworkNode } from '../../src/lib/charts/types.ts';
import { instanceOf } from '../dom.ts';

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

const renderGraph = (extra: Record<string, unknown> = {}) =>
  render(NetworkGraph, {
    nodes,
    edges,
    kindColours,
    title: 'People and projects',
    animate: false,
    ...extra,
  });

describe('accessible contract', () => {
  test('names the interactive graph and describes its controls', async () => {
    const screen = await renderGraph();
    const graph = screen.getByRole('application');

    await expect.element(graph).toHaveAccessibleName('People and projects');
    await expect
      .element(graph)
      .toHaveAccessibleDescription(/Drag the background to pan and a node to move it/u);
  });

  test('always includes the same nodes and links as a named list', async () => {
    const screen = await renderGraph();
    const list = screen.getByRole('list', { name: 'People and projects' });
    const items = list.element().querySelectorAll(':scope > li');

    await expect.element(list).toBeInTheDocument();
    expect(items).toHaveLength(4);
    expect(items[0]?.textContent).toContain('Alpha');
    expect(items[0]?.textContent).toContain('person');
    expect(items[0]?.textContent).toContain('knows:');
    expect(items[0]?.textContent).toContain('Beta');
    expect(items[0]?.querySelector('a')?.getAttribute('href')).toBe('#alpha');
    expect(items[0]?.querySelector('a')?.getAttribute('tabindex')).toBe('-1');
  });

  test('makes list links keyboard-visible when the list is shown', async () => {
    const screen = await renderGraph({ showList: true, listLabel: 'Graph as a list' });
    const list = screen.getByRole('list', { name: 'Graph as a list' });

    await expect.element(list).toBeVisible();
    expect(list.element().querySelector('a')?.hasAttribute('tabindex')).toBe(false);
  });

  test('uses caller copy for the legend and list', async () => {
    const screen = await renderGraph({ legendLabel: 'Kinds', listLabel: 'Links' });

    await expect.element(screen.getByRole('list', { name: 'Kinds' })).toBeInTheDocument();
    await expect.element(screen.getByRole('list', { name: 'Links' })).toBeInTheDocument();
  });
});

describe('graph rendering', () => {
  test('renders nodes as links and maps node and edge kinds to colour tokens', async () => {
    const screen = await renderGraph();
    const graph = screen.getByRole('application');
    const alpha = graph.getByRole('link', { name: 'Alpha', exact: true });

    await expect.element(alpha).toHaveAttribute('href', '#alpha');
    expect(alpha.element().querySelector('circle')?.getAttribute('fill')).toBe(
      'var(--color-chart-1)',
    );
    expect(graph.element().querySelector('line')?.getAttribute('stroke')).toBe(
      'var(--color-chart-3)',
    );
  });

  test('limits both the drawing and the list to the focused neighbourhood', async () => {
    const screen = await renderGraph({ focusId: 'beta', hops: 1, showLabels: false });
    const graph = screen.getByRole('application');

    await expect.element(graph.getByRole('link').first()).toBeInTheDocument();
    expect(graph.getByRole('link').elements()).toHaveLength(3);
    expect(screen.container.textContent).not.toContain('Delta');
  });

  test('renders three hundred node links', async () => {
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
    const screen = await render(NetworkGraph, {
      nodes: manyNodes,
      edges: manyEdges,
      title: 'Large network',
      kindColours: { item: 'var(--color-chart-1)', next: 'var(--color-neutral)' },
      showLabels: false,
      animate: false,
    });
    const links = screen.getByRole('application').getByRole('link');

    await expect.element(links.first()).toBeInTheDocument();
    expect(links.elements()).toHaveLength(300);
  });

  test('renders an unknown focus as an empty graph without throwing', async () => {
    const screen = await renderGraph({ focusId: 'missing' });

    await expect.element(screen.getByRole('application')).toBeInTheDocument();
    expect(screen.getByRole('application').getByRole('link').elements()).toHaveLength(0);
  });
});

describe('viewport and dragging', () => {
  test('pans and zooms from the keyboard', async () => {
    const screen = await renderGraph();
    const graph = screen.getByRole('application');
    instanceOf(graph.element(), SVGSVGElement).focus();
    const viewport = graph.element().querySelector(':scope > g');
    const initial = viewport?.getAttribute('transform');

    await userEvent.keyboard('+');
    const zoomed = viewport?.getAttribute('transform');
    expect(zoomed).not.toBe(initial);

    await userEvent.keyboard('{ArrowRight}');
    expect(viewport?.getAttribute('transform')).not.toBe(zoomed);
  });

  test('pans from a pointer drag on the background', async () => {
    const screen = await renderGraph();
    const graph = screen.getByRole('application');
    const viewport = graph.element().querySelector(':scope > g');
    const initial = viewport?.getAttribute('transform');

    await userEvent.dragAndDrop(graph, graph, {
      sourcePosition: { x: 5, y: 5 },
      targetPosition: { x: 100, y: 80 },
    });

    expect(viewport?.getAttribute('transform')).not.toBe(initial);
  });

  test('zooms about the pointer with the wheel', async () => {
    const screen = await renderGraph();
    const graph = screen.getByRole('application');
    const viewport = graph.element().querySelector(':scope > g');
    const initial = viewport?.getAttribute('transform');

    await graph.wheel({ delta: { y: -100 } });

    expect(viewport?.getAttribute('transform')).not.toBe(initial);
  });

  test('advances the force layout on animation frames when enabled', async () => {
    const screen = await render(NetworkGraph, {
      nodes,
      edges,
      kindColours,
      title: 'Animated network',
      showLabels: false,
    });
    const alpha = screen.getByRole('application').getByRole('link', { name: 'Alpha', exact: true });
    const position = alpha.element().querySelector('g');
    const initial = position?.getAttribute('transform');

    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });

    expect(position?.getAttribute('transform')).not.toBe(initial);
  });

  test('drags a node to a new position', async () => {
    const screen = await renderGraph({ showLabels: false });
    const graph = screen.getByRole('application');
    const alpha = graph.getByRole('link', { name: 'Alpha', exact: true });
    const position = alpha.element().querySelector('g');
    const initial = position?.getAttribute('transform');

    await userEvent.dragAndDrop(alpha, graph, {
      sourcePosition: { x: 10, y: 10 },
      targetPosition: { x: 500, y: 350 },
    });

    expect(position?.getAttribute('transform')).not.toBe(initial);
  });
});
