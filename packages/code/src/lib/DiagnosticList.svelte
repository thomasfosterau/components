<!--
  @component
  The problems under a `CodeEditor`: a polite count, then one button per
  problem that moves the editor's cursor to it.
-->
<script lang="ts">
  import { lineAt, type Diagnostic } from './diagnostics.ts';

  interface Props {
    countId: string;
    diagnostics: readonly Diagnostic[];
    /** The editor's text, to find each problem's line. */
    text: string;
    diagnosticsLabel: (count: number) => string;
    diagnosticLabel: (diagnostic: Diagnostic, line: number) => string;
    onselect: (diagnostic: Diagnostic) => void;
  }

  let { countId, diagnostics, text, diagnosticsLabel, diagnosticLabel, onselect }: Props = $props();

  const tone = (diagnostic: Diagnostic): string =>
    diagnostic.severity === 'error' ? 'text-error' : 'text-base-content';
</script>

<p id={countId} role="status" class="text-base-content/70 text-sm">
  {diagnosticsLabel(diagnostics.length)}
</p>
{#if diagnostics.length > 0}
  <ul class="flex flex-col gap-0.5 text-sm">
    {#each diagnostics as diagnostic, index (index)}
      <li>
        <button
          type="button"
          class={['link link-hover text-start', tone(diagnostic)]}
          onclick={() => onselect(diagnostic)}
        >
          {diagnosticLabel(diagnostic, lineAt(text, diagnostic.from))}
        </button>
      </li>
    {/each}
  </ul>
{/if}
