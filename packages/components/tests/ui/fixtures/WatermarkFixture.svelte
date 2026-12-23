<!-- A Watermark on the library's own themes, with Tailwind loaded so computed styles can be read. -->
<script lang="ts">
  import './watermark.css';
  import Watermark from '../../../src/lib/ui/Watermark.svelte';

  interface Props {
    theme?: 'light' | 'dark';
    layer?: 'under' | 'over';
    print?: boolean;
  }

  let { theme = 'light', layer = 'under', print = true }: Props = $props();
</script>

<div data-theme={theme} data-testid="surface" class="bg-base-100 p-4 text-base-content">
  <Watermark content="Draft" {layer} {print} data-testid="watermark">
    <p data-testid="text">Bed 4: tomatoes and basil.</p>
    <a href="#bed-4">Open Bed 4</a>
  </Watermark>
</div>
