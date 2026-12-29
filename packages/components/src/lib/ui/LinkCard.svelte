<!-- @component
A block card for a link that stands on its own line (site, title, description, image), from metadata the app has already fetched.
-->
<!--
  LinkCard — the block counterpart of `LinkPreview`: where that adds a hover
  card to an inline link, this is the link, drawn as a preview card.

  ARIA contract: the whole card is ONE ordinary `<a href>`, so there is one
  Tab stop and nothing interactive nested inside it. Its accessible name is
  the title alone (`aria-labelledby`), not every word on the card, and the
  description and site are its description (`aria-describedby`). The image
  and favicon are decorative (`alt=""`): the title already says what the
  link is. A card that opens a new tab announces it, as `ExternalLink` does.

  Missing metadata degrades: without a title the name is the URL's host and
  path; without an image the card is text only. An unsafe `href` (such as
  `javascript:`) renders the card without a link.

  The image is lazy and sits in a box of fixed aspect ratio, so the card
  takes its final size before the image loads.
-->
<script lang="ts">
  import type { HTMLAnchorAttributes } from 'svelte/elements';
  import { getComponentsContext } from '../context.svelte.ts';
  import { resolveSafeHref } from '../links/safe-href.ts';
  import VisuallyHidden from './VisuallyHidden.svelte';

  interface Props extends Omit<HTMLAnchorAttributes, 'href' | 'title' | 'children'> {
    /** The link's URL; an app path is resolved through the components context. */
    href: string;
    /** The page's title; the link's accessible name. Falls back to the URL. */
    title?: string | undefined;
    /** A sentence or two about the page. */
    description?: string | undefined;
    /** The site's name; falls back to the URL's host. */
    siteName?: string | undefined;
    /** The preview image's URL. Decorative: the title names the link. */
    image?: string | undefined;
    /** The site's icon URL, shown beside its name. Decorative. */
    favicon?: string | undefined;
    /**
     * `'large'` puts the image above the text, `'compact'` a thumbnail beside it.
     * @defaultValue `'large'`
     */
    variant?: 'large' | 'compact' | undefined;
    /**
     * Open in a new tab, announced to assistive technology.
     * @defaultValue `false`
     */
    newTab?: boolean | undefined;
    /**
     * Whether the destination is user-supplied, which adds `rel="nofollow"`.
     * Pass `false` for a link the site chose itself.
     * @defaultValue `true`
     */
    untrusted?: boolean | undefined;
    /**
     * The announcement appended for assistive technology when `newTab` is set.
     * @defaultValue `'(opens in a new tab)'`
     */
    newTabLabel?: string | undefined;
  }

  let {
    href,
    title,
    description,
    siteName,
    image,
    favicon,
    variant = 'large',
    newTab = false,
    untrusted = true,
    newTabLabel = '(opens in a new tab)',
    class: className,
    ...rest
  }: Props = $props();

  const uid = $props.id();
  const context = getComponentsContext();

  /** The URL, when it parses as an absolute one. */
  const url = $derived(URL.canParse(href) ? new URL(href) : undefined);
  const resolved = $derived(resolveSafeHref(href, url !== undefined, (path) => context.href(path)));
  const host = $derived(url?.hostname.replace(/^www\./, ''));
  const heading = $derived(
    title?.trim() ||
      (url === undefined ? href : `${host ?? ''}${url.pathname === '/' ? '' : url.pathname}`),
  );
  const site = $derived(siteName?.trim() || host);

  const rel = $derived(
    [newTab ? 'noreferrer' : undefined, untrusted ? 'nofollow' : undefined]
      .filter((part) => part !== undefined)
      .join(' ') || undefined,
  );

  const linked = $derived(resolved !== undefined);
  const announceNewTab = $derived(linked && newTab);
  const descriptionText = $derived(description?.trim() || undefined);
  const hasDescription = $derived(descriptionText !== undefined || site !== undefined);
  const imageSrc = $derived(image || undefined);
  const faviconSrc = $derived(favicon || undefined);
  const anchor = $derived(
    linked
      ? {
          target: newTab ? '_blank' : undefined,
          rel,
          'aria-labelledby': announceNewTab ? `${uid}-title ${uid}-new-tab` : `${uid}-title`,
          'aria-describedby': hasDescription ? `${uid}-description` : undefined,
        }
      : {},
  );
  const clamp = $derived(variant === 'compact' ? 'line-clamp-2' : 'line-clamp-3');

  const layout = {
    large: 'flex-col',
    compact: 'flex-row items-stretch',
  } as const;
  const media = {
    large: 'aspect-[1.91/1] w-full',
    compact: 'aspect-square w-24 shrink-0 sm:w-32',
  } as const;
</script>

<svelte:element
  this={linked ? 'a' : 'div'}
  {...rest}
  href={resolved}
  {...anchor}
  class={[
    'card card-border bg-base-100 text-base-content flex overflow-hidden no-underline',
    'focus-visible:outline-primary focus-visible:outline-2 focus-visible:outline-offset-2 outline-hidden',
    linked && 'hover:bg-base-200 transition-colors',
    layout[variant],
    className,
  ]}
>
  {#if imageSrc !== undefined}
    <div class={['bg-base-200 overflow-hidden', media[variant]]}>
      <img src={imageSrc} alt="" loading="lazy" decoding="async" class="size-full object-cover" />
    </div>
  {/if}
  <div class="flex min-w-0 flex-1 flex-col gap-1 p-4">
    <span id="{uid}-title" class="line-clamp-2 font-semibold break-words">
      {heading}
    </span>
    {#if announceNewTab}<VisuallyHidden id="{uid}-new-tab">{newTabLabel}</VisuallyHidden>{/if}
    <span id="{uid}-description" class="contents">
      {#if descriptionText !== undefined}
        <span class={['text-base-content/80 text-sm', clamp]}>
          {descriptionText}
        </span>
      {/if}
      {#if site !== undefined}
        <span class="text-base-content/70 mt-auto flex items-center gap-2 pt-1 text-xs">
          {#if faviconSrc !== undefined}
            <img
              src={faviconSrc}
              alt=""
              loading="lazy"
              decoding="async"
              class="size-4 shrink-0 rounded-sm"
            />
          {/if}
          <span class="truncate">{site}</span>
        </span>
      {/if}
    </span>
  </div>
</svelte:element>
