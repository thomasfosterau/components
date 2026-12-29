<script lang="ts">
  import Sheet from '../lib/Sheet.svelte';
  import { createSheet } from '../lib/model.ts';
  import { readXLSX, toXLSX, XLSXError, type XLSXWorksheet } from '../lib/xlsx.ts';

  const sample = createSheet({
    cells: {
      A1: 'Item',
      B1: 'Cost',
      A2: 'Seeds',
      B2: 12,
      A3: 'Compost',
      B3: 18,
      A4: 'Total',
      B4: '=SUM(B2:B3)',
    },
  });

  let worksheets = $state.raw<readonly XLSXWorksheet[]>([]);
  let name = $state('Budget');
  let sheet = $state.raw(sample);
  let error = $state('');

  const show = (worksheet: XLSXWorksheet | undefined) => {
    if (worksheet) {
      name = worksheet.name;
      sheet = worksheet.open();
    }
  };

  const open = async (file: File | undefined) => {
    if (!file) return;
    try {
      const read = await readXLSX(file);
      error = '';
      worksheets = read.filter(({ hidden }) => !hidden);
      show(worksheets[0]);
    } catch (cause) {
      error = cause instanceof XLSXError ? cause.message : 'The file could not be opened.';
    }
  };

  const save = async () => {
    const url = URL.createObjectURL(new Blob([await toXLSX(sheet, { name })]));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${name}.xlsx`;
    link.click();
    URL.revokeObjectURL(url);
  };
</script>

<div class="flex flex-col gap-3">
  <div class="flex flex-wrap items-end gap-3">
    <label class="flex flex-col gap-1 text-sm">
      Workbook
      <input
        type="file"
        accept=".xlsx"
        class="file-input"
        onchange={(event) => open(event.currentTarget.files?.[0])}
      />
    </label>
    {#if worksheets.length > 1}
      <label class="flex flex-col gap-1 text-sm">
        Worksheet
        <select
          class="select"
          value={name}
          onchange={(event) => show(worksheets[event.currentTarget.selectedIndex])}
        >
          {#each worksheets as worksheet (worksheet.name)}
            <option>{worksheet.name}</option>
          {/each}
        </select>
      </label>
    {/if}
    <button type="button" class="btn" onclick={save}>Save as XLSX</button>
  </div>
  <p role="alert" class="text-error text-sm">{error}</p>
  <Sheet {sheet} label={name} style="height: 420px" />
</div>
