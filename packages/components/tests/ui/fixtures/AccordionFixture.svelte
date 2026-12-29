<!-- Three seasons, with the bound value echoed into an output, so a test can
     read what the Accordion reports back. -->
<script lang="ts">
  import Accordion from '../../../src/lib/ui/Accordion.svelte';
  import DirectionProvider from '../../../src/lib/ui/DirectionProvider.svelte';
  import AccordionItem from '../../../src/lib/ui/AccordionItem.svelte';
  import type { HeadingLevel } from '../../../src/lib/ui/tones.ts';

  interface Props {
    type?: 'single' | 'multiple' | undefined;
    required?: boolean | undefined;
    headingLevel?: HeadingLevel | undefined;
    searchable?: boolean | undefined;
    initial?: string | undefined;
    orientation?: 'vertical' | 'horizontal' | undefined;
    dir?: 'ltr' | 'rtl' | undefined;
    /** Give each panel a short opacity transition, to observe the exit. */
    transition?: boolean | undefined;
  }

  let {
    type = 'single',
    required = false,
    headingLevel,
    searchable,
    initial = '',
    orientation,
    dir = 'ltr',
    transition = false,
  }: Props = $props();

  // svelte-ignore state_referenced_locally
  let single = $state(initial);
  let multiple = $state<readonly string[]>([]);
</script>

{#snippet seasons()}
  <AccordionItem value="spring" title="Spring" contentClass={transition ? 'fade' : undefined}>
    Sow broad beans.
  </AccordionItem>
  <AccordionItem value="summer" title="Summer">Water at dusk.</AccordionItem>
  <AccordionItem value="autumn" title="Autumn" disabled>Lift the potatoes.</AccordionItem>
{/snippet}

<DirectionProvider {dir}>
  {#if type === 'single'}
    <Accordion
      type="single"
      bind:value={single}
      {required}
      {headingLevel}
      {searchable}
      {orientation}
    >
      {@render seasons()}
    </Accordion>
    <output data-testid="value">{single}</output>
  {:else}
    <Accordion type="multiple" bind:value={multiple} {headingLevel} {searchable}>
      {@render seasons()}
    </Accordion>
    <output data-testid="value">{multiple.join(',')}</output>
  {/if}
</DirectionProvider>

<style>
  :global(.fade[data-ending-style]) {
    opacity: 0;
  }
  :global(.fade) {
    transition: opacity 150ms;
  }
</style>
