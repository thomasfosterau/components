<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import XlsxDemo from './XlsxDemo.svelte';

  const { Story } = defineMeta({ title: 'Data/Sheet/XLSX' });
</script>

<!-- Opens an `.xlsx` file, lists its worksheets to pick from, and saves the sheet shown as a new one. -->
<Story name="Open and save" asChild>
  <XlsxDemo />
</Story>
