# @thomasfosterau/charts

A portable, renderer-agnostic charting system built around a durable chart specification: the spec and its JSON Schema, a pure TypeScript geometry core, and interpreters for Svelte, effect-richtext and Vega-Lite.

`seriesSpec` migrates the deprecated `@thomasfosterau/components/charts` series props to this spec. The Svelte interpreter uses the theme's four chart slots without cycling, with a neutral overflow, and provides legends, direct series labels and an always-present, optionally visible data table.

## Install

```sh
pnpm add @thomasfosterau/charts
```

The package is ESM-only. The spec, core and Vega-Lite entries need nothing else. The framework entries need their framework, declared as an optional peer: `svelte` (`^5.40.0`) for `/svelte`, and `@thomasfosterau/effect-richtext` (`^0.3.0`, with its `effect` peer) for `/richtext`.

## Example

```ts
import { parseSpec } from '@thomasfosterau/charts';
import { computeContext } from '@thomasfosterau/charts/core';

const spec = parseSpec({
  specVersion: '1.1',
  mark: 'bar',
  encoding: {
    x: { field: 'fruit', type: 'nominal' },
    y: { field: 'count', type: 'quantitative' },
  },
  data: {
    values: [
      { fruit: 'apple', count: 3 },
      { fruit: 'pear', count: 5 },
    ],
  },
});

const context = computeContext(spec, { width: 640, height: 360 });
context.geometry; // bars in plot coordinates, ready for any renderer
```

In Svelte, `<Chart {spec} />` from `@thomasfosterau/charts/svelte` renders the same spec as SVG.

```ts
import { seriesSpec } from '@thomasfosterau/charts';
import { Chart } from '@thomasfosterau/charts/svelte';

const spec = seriesSpec(series, 'bar', {
  title: 'Observations by kind',
  description: 'Observations by month',
  categoryLabel: 'Month',
});
```

Formatter functions remain renderer props so the spec stays JSON. Format values and reveal the table with:

```svelte
<Chart {spec} formatValue={(value) => `${value} kg`} showTable />
```

## Entry points

| Entry | What | Peer to install |
| --- | --- | --- |
| `@thomasfosterau/charts` | The portable spec: types, `parseSpec` / `validateSpec` / `encodeSpec`, `ganttSpec`, `seriesSpec` | none |
| `@thomasfosterau/charts/core` | Pure geometry core: `computeContext`, `resolveChart`, scales, ticks, data tables | none |
| `@thomasfosterau/charts/svelte` | Svelte 5 `Chart` and `NetworkGraph` components, SSR-compatible, shipped as `.svelte` source | `svelte` |
| `@thomasfosterau/charts/richtext` | Chart node, edit-time NodeView and a DOM-free SVG string renderer for effect-richtext | `@thomasfosterau/effect-richtext` |
| `@thomasfosterau/charts/vega` | Spec to Vega-Lite emitter | none |
| `@thomasfosterau/charts/schema.json` | The JSON Schema (draft 2020-12) | none |

## Network graphs

`NetworkGraph` takes `nodes` (`id`, `label`, `kind`, `href`) and `edges` (`source`, `target`, `kind`). Links are undirected for layout and neighbourhood selection. `kindColours` maps either kind to a CSS colour token; an unmapped kind uses `--color-base-content`. Caller-supplied URLs are restricted to relative URLs and the `http`, `https`, `mailto`, and `tel` schemes.

```svelte
<script lang="ts">
  import { NetworkGraph, type NetworkEdge, type NetworkNode } from '@thomasfosterau/charts/svelte';

  const nodes: NetworkNode[] = [
    { id: 'ada', label: 'Ada Lovelace', kind: 'person', href: '/people/ada' },
    { id: 'engine', label: 'Analytical Engine', kind: 'project', href: '/projects/engine' },
  ];
  const edges: NetworkEdge[] = [{ source: 'ada', target: 'engine', kind: 'works on' }];
</script>

<NetworkGraph
  {nodes}
  {edges}
  title="Ada’s collaborators"
  kindColours={{ person: 'var(--color-chart-1)', project: 'var(--color-chart-2)' }}
/>
```

The force layout starts deterministically and settles after a bounded number of frames. Drag the background or use arrow keys to pan; scroll with Ctrl or ⌘ held, or press `+` / `-`, to zoom; drag a node to reposition it. `animate={false}` settles immediately, and reduced-motion preferences also select the settled layout. `showLabels={false}` hides visible labels without removing node names or links.

The page scrolls past the graph: a plain wheel turn or one finger scrolls the page and shows a short hint, and two fingers pan and zoom the graph. `cooperativeGestures={false}` gives the graph every wheel turn and touch, for one that fills its page. `zoomHintLabel`, `zoomHintMacLabel` and `panHintLabel` localise the hints.

Set `focusId` and `hops` to render only that node’s neighbourhood, with the focus pinned at the centre. The default is one hop; omit `focusId` for the whole graph. Edges with missing endpoints are ignored.

An always-present list gives every visible node, its kind, and its linked nodes with edge kinds. It is visually hidden by default; `showList` reveals it. Hidden-list links stay out of the Tab order because the SVG nodes are the keyboard links. `listLabel`, `legendLabel`, and `instructions` localise the alternative’s name, legend, and control description.

## Docs

- [Chart spec](https://github.com/thomasfosterau/components/blob/trunk/packages/charts/docs/spec.md): architecture, invariants, example specs (line, Gantt, taxonomy) and the versioning rule.
- API reference: the TSDoc on each export, which your editor shows on hover and which ships in the published `.d.ts`. Per-entry usage examples are in the chart spec guide.
- [Capability matrix](https://github.com/thomasfosterau/components/blob/trunk/packages/charts/docs/capability-matrix.md): which interpreters honour which spec fields, and how each degrades.
- Contributing: the [root README](https://github.com/thomasfosterau/components/blob/trunk/README.md) and [AGENTS.md](https://github.com/thomasfosterau/components/blob/trunk/packages/charts/AGENTS.md).

## License

MIT © Thomas Foster
