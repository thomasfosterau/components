import type { Meta, StoryObj } from '@storybook/sveltekit';
import NetworkGraph from '../svelte/NetworkGraph.svelte';
import type { NetworkEdge, NetworkNode } from '../svelte/network.ts';

const kindColours = {
  person: 'var(--color-chart-1)',
  project: 'var(--color-chart-2)',
  topic: 'var(--color-chart-3)',
  knows: 'var(--color-chart-4)',
};

const nodes: readonly NetworkNode[] = [
  { id: 'ada', label: 'Ada Lovelace', kind: 'person', href: '#ada' },
  { id: 'grace', label: 'Grace Hopper', kind: 'person', href: '#grace' },
  { id: 'alan', label: 'Alan Turing', kind: 'person', href: '#alan' },
  { id: 'analytical', label: 'Analytical Engine', kind: 'project', href: '#analytical' },
  { id: 'compiler', label: 'Compiler', kind: 'project', href: '#compiler' },
  { id: 'computing', label: 'Computing', kind: 'topic', href: '#computing' },
  { id: 'mathematics', label: 'Mathematics', kind: 'topic', href: '#mathematics' },
];

const edges: readonly NetworkEdge[] = [
  { source: 'ada', target: 'analytical', kind: 'works' },
  { source: 'ada', target: 'mathematics', kind: 'writes' },
  { source: 'grace', target: 'compiler', kind: 'works' },
  { source: 'grace', target: 'ada', kind: 'knows' },
  { source: 'alan', target: 'computing', kind: 'writes' },
  { source: 'alan', target: 'ada', kind: 'knows' },
  { source: 'analytical', target: 'computing', kind: 'works' },
  { source: 'compiler', target: 'computing', kind: 'works' },
];

const meta = {
  title: 'Charts/NetworkGraph',
  component: NetworkGraph,
  tags: ['autodocs'],
  args: { nodes, edges, kindColours, title: 'People, projects and ideas' },
} satisfies Meta<typeof NetworkGraph>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WholeNetwork: Story = {
  args: {
    description:
      'Drag the background to pan, scroll with Ctrl or ⌘ held to zoom, or drag a node to reposition it.',
  },
};

export const LocalNeighbourhood: Story = {
  args: {
    focusId: 'ada',
    hops: 1,
    showList: true,
    listLabel: 'Ada and her links, as a list',
    description: 'Only Ada and her immediate neighbours are included.',
  },
};

export const FillsThePage: Story = {
  args: {
    cooperativeGestures: false,
    description: 'Every wheel turn and touch moves the graph, so the page does not scroll past it.',
  },
};

const largeKinds = ['person', 'project', 'topic'] as const;
const largeNodes: readonly NetworkNode[] = Array.from({ length: 300 }, (_unused, index) => ({
  id: `node-${index}`,
  label: `Node ${index + 1}`,
  kind: largeKinds[index % largeKinds.length] ?? 'topic',
  href: `#node-${index}`,
}));
const largeEdges: readonly NetworkEdge[] = largeNodes.slice(1).flatMap((node, index) => {
  const result: NetworkEdge[] = [
    { source: node.id, target: largeNodes[index]?.id ?? '', kind: 'knows' },
  ];
  if (index % 11 === 0) {
    result.push({ source: node.id, target: largeNodes[0]?.id ?? '', kind: 'works' });
  }
  return result;
});

export const LargeNetwork: Story = {
  args: {
    nodes: largeNodes,
    edges: largeEdges,
    title: 'Three hundred linked items',
    description:
      'Labels are hidden to keep the large drawing legible; each node still has its accessible name.',
    width: 800,
    height: 600,
    showLabels: false,
  },
};
