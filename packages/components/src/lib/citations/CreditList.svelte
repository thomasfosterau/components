<!-- @component
A locale-joined byline for one credited role (authors, editors, translators), each name in Schema.org microdata.
-->
<!--
  CreditList — a locale-joined byline for one role: the authors, the editors,
  the translators, or any other credited role a citation carries. Generalises `Authors` / `Editors` / `Translators`, which were the same
  component three times over (a `FormatList` of names, each wrapped in
  Schema.org microdata, plus one role's own punctuation) into one.

  Each credit renders as a `Person` or `Organization` microdata item when it
  carries an `itemtype` — a name with a known Agent behind it — and as plain
  (`itemprop`-only) text otherwise.

  `roleLabel` / `roleLabelPosition` generalise the label each of the three
  source components hard-coded: `Editors` printed "(ed)"/"(eds)" AFTER the
  names, `Translators` printed "trans." BEFORE them. The defaults below
  reproduce both; a caller naming a role of its own supplies its own label.

  List punctuation comes from `./list-format.ts`, not the `formatting/`
  family's `FormatList` — see that module's header for why.
-->
<script lang="ts">
  import { getComponentsContext } from '../context.svelte.ts';
  import { safeHref } from '../links/safe-href.ts';
  import { formatListParts } from './list-format.ts';

  /** One credited name. */
  export interface Credit {
    readonly name: string;
    /** Link to the credited party's own page, if it has one; ignored unless relative or `http(s):`, `mailto:` or `tel:`. */
    readonly href?: string | undefined;
    /** Present exactly when the credit resolved to a real Agent. */
    readonly itemtype?: 'Person' | 'Organization' | undefined;
  }

  interface Props {
    /** The people or organisations credited, in order. */
    credits: readonly Credit[];
    /**
     * The role this list credits — also the default Schema.org `itemprop`.
     * @defaultValue `'author'`
     */
    role?: string | undefined;
    /** Count → the role's punctuation, e.g. `(n) => (n > 1 ? '(eds)' : '(ed)')`. */
    roleLabel?: ((count: number) => string) | undefined;
    /**
     * Whether `roleLabel` goes before or after the names.
     * @defaultValue `'before'` for `role="translator"`, otherwise `'after'`
     */
    roleLabelPosition?: 'before' | 'after' | undefined;
    /** Overrides `role` as the Schema.org property each credit carries. */
    itemprop?: string | undefined;
    /**
     * Locale(s) for `Intl` formatting.
     * @defaultValue the components context's `locale()`
     */
    locales?: string | readonly string[] | undefined;
    /**
     * `Intl.ListFormat` style.
     * @defaultValue `'long'`
     */
    style?: Intl.ListFormatOptions['style'] | undefined;
    /**
     * `Intl.ListFormat` type.
     * @defaultValue `'conjunction'`
     */
    type?: Intl.ListFormatOptions['type'] | undefined;
    /** Extra classes, merged last. */
    class?: string | undefined;
  }

  let {
    credits,
    role = 'author',
    roleLabel,
    roleLabelPosition,
    itemprop,
    locales,
    style = 'long',
    type = 'conjunction',
    class: className,
  }: Props = $props();

  const ctx = getComponentsContext();

  /** Reproduces `Editors.svelte` (after) and `Translators.svelte` (before). */
  const defaultRoleLabel = (count: number): string => {
    if (role === 'editor') return count > 1 ? '(eds)' : '(ed)';
    if (role === 'translator') return 'trans.';
    return '';
  };

  const resolvedRoleLabel = $derived(roleLabel ?? defaultRoleLabel);
  const resolvedPosition = $derived(
    roleLabelPosition ?? (role === 'translator' ? 'before' : 'after'),
  );
  const labelText = $derived(credits.length > 0 ? resolvedRoleLabel(credits.length) : '');
  const creditItemprop = $derived(itemprop ?? role);
  const parts = $derived(
    formatListParts(credits, { locales: locales ?? ctx.locale(), style, type }),
  );
</script>

{#if credits.length > 0}
  <span class={['inline', className]}>
    {#if labelText !== '' && resolvedPosition === 'before'}
      {labelText}
    {/if}
    {#each parts as part, index (index)}
      {#if part.kind === 'item'}
        {const credit = $derived(part.value)}
        {const href = $derived(safeHref(credit.href))}
        {#if credit.itemtype !== undefined}
          <span
            itemprop={creditItemprop}
            itemscope
            itemtype={`https://schema.org/${credit.itemtype}`}
          >
            {#if href !== undefined}
              <a itemprop="name" href={ctx.href(href)}>{credit.name}</a>
            {:else}
              <span itemprop="name">{credit.name}</span>
            {/if}
          </span>
        {:else if href !== undefined}
          <a itemprop={creditItemprop} href={ctx.href(href)}>{credit.name}</a>
        {:else}
          <span itemprop={creditItemprop}>{credit.name}</span>
        {/if}
      {:else}
        {part.value}
      {/if}
    {/each}{#if labelText !== '' && resolvedPosition === 'after'}{' '}{labelText}{/if}
  </span>
{/if}
