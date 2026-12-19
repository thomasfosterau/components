# Charts

`@thomasfosterau/components/charts`. Two plain-SVG components with no charting dependency: `Chart` over a declarative series spec, and `NetworkGraph` over linked nodes. For the portable, renderer-agnostic spec and its other interpreters, see the separate `@thomasfosterau/charts` package.

```svelte
<script lang="ts">
  import { Chart, type ChartSeries } from '@thomasfosterau/components/charts';

  const series: ChartSeries[] = [
    { key: 'flowering', label: 'Flowering', points: [{ label: 'Sep', value: 4 }, { label: 'Oct', value: 9 }] },
    { key: 'pest', label: 'Pest', points: [{ label: 'Sep', value: 6 }, { label: 'Oct', value: 5 }] },
  ];
</script>

<Chart {series} kind="bar" title="Observations by kind" formatValue={(v) => `${v} kg`} showTable />
```

`ChartSeries` is `{ key, label, points: readonly ChartPoint[] }` and `ChartPoint` is `{ label, value }` — `label` the x-axis category, already localised; every series shares the first series' categories, in x order. `ChartKind` is `'line' | 'area' | 'bar'`.

Rules it enforces rather than leaving to the caller: one y axis (two measures of different scale are two charts); the zero line is always drawn; identity is never colour alone (a legend for 2+ series, a direct end-of-line label for ≤4); the numbers are always readable as a `<table>`, visually hidden by default. `key` is stable identity and picks the colour, so a filtered-out series never repaints the survivors that remain.

## Chart palette rules

Series colours come from four validated custom properties in [`theme.css`](../packages/components/src/lib/theme.css) (its "Categorical chart slots" block), `--color-chart-1…4`, assigned to series by order and never cycled.

- **Order is the safety mechanism.** The separation gates are measured on adjacent pairs, which is what a line, bar or stack actually puts side by side. Re-ordering the slots invalidates the measurement: slots 2 and 4 (indigo/blue) are ΔE 2.7 apart in light and 0.4 in dark under simulated dichromacy, i.e. no colour difference at all for that reader if put next to each other.
- **Four is the cap; three is the cap for a form that compares every pair at once** (a scatter, a choropleth, a pie), where even the best-separated pair (1↔3) falls to ΔE 4.9 under protanopia. A fifth series is a design problem: fold it into "other", or facet; never a generated hue. `Chart` draws a fifth in `--color-neutral` and names it in the legend.
- **Status colours are not series colours.** Slot 3 is amber-600, not the amber-500 that is `--color-warning`, so a series can never impersonate a state.
- **The data table is always in the DOM.** `Chart`'s `sr-only` table is present regardless of `showTable`: colour is the fast path, never the only one.

A consumer replacing `theme.css`'s two themes must replace all four chart slots with their own measured set, in the same order.

## Network graphs

`NetworkGraph` takes `nodes` (`id`, `label`, `kind`, `href`) and `edges` (`source`, `target`, `kind`). Links are undirected for layout and neighbourhood selection. `kindColours` maps either kind to a CSS colour token; an unmapped kind uses `--color-neutral`.

```svelte
<script lang="ts">
  import { NetworkGraph, type NetworkEdge, type NetworkNode } from '@thomasfosterau/components/charts';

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
  kindColours={{ person: 'var(--color-chart-1)', project: 'var(--color-chart-2)', 'works on': 'var(--color-neutral)' }}
/>
```

The force layout starts deterministically and settles after a bounded number of frames. Drag the background or use arrow keys to pan; scroll or press `+` / `-` to zoom; drag a node to reposition it. `animate={false}` settles immediately, and reduced-motion preferences also select the settled layout. `showLabels={false}` hides visible labels without removing node names or links.

Set `focusId` and `hops` to render only that node’s neighbourhood, with the focus pinned at the centre. The default is one hop; omit `focusId` for the whole graph. Edges with missing endpoints are ignored.

An always-present list gives every visible node, its kind, and its linked nodes with edge kinds. It is visually hidden by default; `showList` reveals it. Hidden-list links stay out of the Tab order because the SVG nodes are the keyboard links. `listLabel`, `legendLabel`, and `instructions` localise the alternative’s name, legend, and control description.
