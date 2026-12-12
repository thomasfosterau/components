<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import VirtualTable from '../../lib/data/VirtualTable.svelte';

  interface Observation {
    readonly id: number;
    readonly taxon: string;
    readonly site: string;
    readonly count: number;
    readonly notes: string;
  }

  const names = ['Eucalyptus', 'Acacia', 'Banksia', 'Grevillea', 'Callistemon', 'Melaleuca'];
  const sites = ['Wilsons Promontory', 'Grampians', 'Otways', 'Mallee'];
  const notes = [
    'Flowering.',
    'Seedlings along the track edge after the autumn burn.',
    'A single mature stand on the ridge, several stems dead; resurvey next spring to see whether the lignotubers resprout after rain.',
  ];

  /** 10,000 observations: the case windowing exists for. */
  const observations: readonly Observation[] = Array.from({ length: 10_000 }, (_, index) => ({
    id: index,
    taxon: `${names[index % names.length] ?? ''} sp. ${index + 1}`,
    site: sites[index % sites.length] ?? '',
    count: (index * 7) % 23,
    notes: notes[index % notes.length] ?? '',
  }));

  const { Story } = defineMeta({
    title: 'Data/VirtualTable',
    component: VirtualTable,
    parameters: {
      docs: {
        description: {
          component:
            'A long read-only `<table>` that mounts only the rows in or near the viewport, under a sticky header. `aria-rowcount` counts the whole table and each row carries its `aria-rowindex`; the spacer rows are `aria-hidden`, and the focused row stays mounted until focus leaves it.',
        },
      },
    },
  });
</script>

{#snippet head()}
  <th scope="col">Taxon</th>
  <th scope="col">Site</th>
  <th scope="col" class="text-end">Count</th>
{/snippet}

{#snippet row(observation: Observation)}
  <td><a class="link" href="/taxa/{observation.id}">{observation.taxon}</a></td>
  <td>{observation.site}</td>
  <td class="text-end tabular-nums">{observation.count}</td>
{/snippet}

{#snippet noteHead()}
  <th scope="col">Taxon</th>
  <th scope="col">Notes</th>
{/snippet}

{#snippet noteRow(observation: Observation)}
  <td class="align-top">{observation.taxon}</td>
  <td>{observation.notes}</td>
{/snippet}

<Story name="Fixed rows, 10,000" asChild>
  <!-- Open the a11y tree: ~30 rows in the DOM, each "row n of 10001". -->
  <VirtualTable
    items={observations}
    key={(observation) => observation.id}
    {head}
    {row}
    columns={3}
    estimateSize={41}
    label="Observations"
    class="border-base-300 h-96 rounded-box border"
  />
</Story>

<Story name="Measured rows" asChild>
  <VirtualTable
    items={observations}
    key={(observation) => observation.id}
    head={noteHead}
    row={noteRow}
    columns={2}
    measure
    estimateSize={56}
    label="Observation notes"
    class="border-base-300 h-96 rounded-box border"
  />
</Story>
