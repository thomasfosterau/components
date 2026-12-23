<!-- @component
A faint, repeated mark ("DRAFT", "Sample", "Confidential, ada@example.org") behind or over its content, which also prints.
-->
<!--
  A watermark is a status indicator, not access control: anyone can remove it
  in their browser, so it doesn't try to stop them.

  ARIA contract: the mark itself is `aria-hidden`. The status it shows is
  also text, a visually hidden `statusLabel` at the start of the content, so
  a screen reader learns what a sighted reader sees. The mark takes no
  pointer events, so links and controls under it keep working.

  The mark is an SVG tile used as a mask over `currentColor` (the theme's
  `base-content`) at low opacity, so it follows the theme. Its styles are
  inline, so it works without the consumer's Tailwind build seeing them.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import VisuallyHidden from './VisuallyHidden.svelte';
  import { watermarkTile } from './watermark.ts';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    /** The mark's text; an array gives several lines ("Confidential", "ada@example.org"). */
    content: string | readonly string[];
    /** An image URL to tile instead of the text, such as a logo. It is not turned. */
    image?: string | undefined;
    /**
     * Degrees to turn the text.
     * @defaultValue `-22`
     */
    rotate?: number | undefined;
    /**
     * The space between marks, `[x, y]`, in CSS pixels.
     * @defaultValue `[120, 120]`
     */
    gap?: readonly [number, number] | undefined;
    /**
     * Whether the mark is drawn under the content or over it. Over, it is fainter, so the content stays readable.
     * @defaultValue `'under'`
     */
    layer?: 'under' | 'over' | undefined;
    /**
     * The status read to assistive technology, such as "Draft".
     * @defaultValue the content, its lines joined by commas
     */
    statusLabel?: string | undefined;
    /**
     * Whether the mark is printed.
     * @defaultValue `true`
     */
    print?: boolean | undefined;
    /** The content the mark covers. */
    children: Snippet<[]>;
  }

  let {
    content,
    image,
    rotate = -22,
    gap = [120, 120],
    layer = 'under',
    statusLabel,
    print = true,
    children,
    class: className,
    ...rest
  }: Props = $props();

  const lines = $derived(typeof content === 'string' ? [content] : content);
  const label = $derived(statusLabel ?? lines.join(', '));

  const OPACITY = { under: 0.1, over: 0.08 } as const;
  const Z_INDEX = { under: -1, over: 1 } as const;

  const markStyle = $derived.by(() => {
    const base = [
      'position: absolute',
      'inset: 0',
      'pointer-events: none',
      `z-index: ${Z_INDEX[layer]}`,
      `opacity: ${OPACITY[layer]}`,
      'print-color-adjust: exact',
      '-webkit-print-color-adjust: exact',
    ];
    if (image !== undefined) {
      const url = JSON.stringify(image);
      return [
        ...base,
        `background-image: url(${url})`,
        'background-repeat: space',
        `background-size: ${gap[0]}px ${gap[1]}px`,
        'background-origin: content-box',
        `padding: ${gap[1] / 4}px ${gap[0] / 4}px`,
      ].join('; ');
    }
    const tile = watermarkTile({ lines, rotate, gap });
    const mask = `url("${tile.url}")`;
    const size = `${tile.width}px ${tile.height}px`;
    return [
      ...base,
      'background-color: currentColor',
      `mask-image: ${mask}`,
      `-webkit-mask-image: ${mask}`,
      `mask-size: ${size}`,
      `-webkit-mask-size: ${size}`,
      'mask-repeat: repeat',
      '-webkit-mask-repeat: repeat',
    ].join('; ');
  });
</script>

<div {...rest} class={['relative isolate', className]}>
  <VisuallyHidden>{label}</VisuallyHidden>
  {@render children()}
  <div
    aria-hidden="true"
    data-watermark=""
    class={['text-base-content', !print && 'print:hidden']}
    style={markStyle}
  ></div>
</div>
