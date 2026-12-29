<!-- The lists render first; a citation and a footnote register later, when `more` turns on. -->
<script lang="ts">
  import Citation from '../../../src/lib/citations/Citation.svelte';
  import Footnote from '../../../src/lib/citations/Footnote.svelte';
  import FootnoteList from '../../../src/lib/citations/FootnoteList.svelte';
  import ReferenceList from '../../../src/lib/citations/ReferenceList.svelte';
  import { setupBibliography } from '../../../src/lib/citations/bibliography.svelte.ts';

  let { more = false }: { more?: boolean } = $props();

  setupBibliography();
</script>

<ReferenceList />
<FootnoteList />
<p>
  Dog rose<Citation citation={{ id: 'flora', kind: 'book', title: 'Flora of New South Wales' }} />
  <Footnote id="hip" content="The fruit is a hip." />
  {#if more}
    and sweet briar<Citation
      citation={{ id: 'revision', kind: 'article', title: 'A revision of Rosa section Caninae' }}
    />
    <Footnote id="prickles" content="Strictly, prickles." />
  {/if}
</p>
