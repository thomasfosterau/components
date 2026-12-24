<script lang="ts">
  import FloatingPanel from '../../../src/lib/ui/FloatingPanel.svelte';
  import PanelWorkspace from '../../../src/lib/ui/PanelWorkspace.svelte';
</script>

<button type="button">Before</button>
<PanelWorkspace label="Garden plan" style="width: 640px; height: 480px;">
  <FloatingPanel title="Layers" rect={{ x: 20, y: 20, width: 240, height: 180 }}>
    <button type="button">Roads</button>
  </FloatingPanel>
  <FloatingPanel title="Legend" rect={{ x: 60, y: 60, width: 240, height: 180 }}>
    <button type="button">Key</button>
  </FloatingPanel>
  <FloatingPanel title="Plants" rect={{ x: 100, y: 100, width: 240, height: 180 }}>
    <button type="button">Basil</button>
  </FloatingPanel>
</PanelWorkspace>
