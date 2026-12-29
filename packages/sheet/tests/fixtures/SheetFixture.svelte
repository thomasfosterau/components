<script lang="ts">
  import Sheet from '../../src/lib/Sheet.svelte';
  import type { SheetModel } from '../../src/lib/model.ts';

  let { sheet, frozen }: { sheet: SheetModel; frozen?: { rows: number; columns: number } } =
    $props();
</script>

<div style="width: 640px; height: 360px; display: flex;">
  <Sheet {sheet} label="Budget" {frozen} style="flex: 1; min-height: 0;" />
</div>
