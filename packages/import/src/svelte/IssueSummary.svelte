<!--
  IssueSummary — how many rows have issues, what happens to them, and how many
  there are with each field. Internal to `ImportSubmit`.
-->
<script lang="ts">
  import { Button } from '@thomasfosterau/components';

  interface Props {
    message: string;
    /** How many rows are not marked yet, in words. */
    more: string | undefined;
    /** The list's accessible name. */
    label: string;
    fields: readonly { readonly key: string; readonly text: string }[];
    onFieldSelect: ((field: string) => void) | undefined;
  }

  let { message, more, label, fields, onFieldSelect }: Props = $props();
</script>

<div class="flex flex-col gap-2">
  <p>{message}</p>
  <ul class="flex flex-wrap gap-2 text-sm" aria-label={label}>
    {#each fields as { key, text } (key)}
      <li>
        {#if onFieldSelect === undefined}
          {text}
        {:else}
          <Button size="sm" variant="outline" type="button" onclick={() => onFieldSelect(key)}>
            {text}
          </Button>
        {/if}
      </li>
    {/each}
  </ul>
  {#if more !== undefined}
    <p class="text-sm">{more}</p>
  {/if}
</div>
