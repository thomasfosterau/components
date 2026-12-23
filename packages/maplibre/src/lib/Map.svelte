<!-- @component
Your own picture of the map first, upgraded to the interactive map on hydration, when it scrolls into view, or when the reader asks for it (`upgrade`). MapLibre has no static-image service, so the picture is yours to supply.
-->
<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import { UpgradingMap } from '@thomasfosterau/components/maps';
  import DynamicMap from './DynamicMap.svelte';

  interface Props
    extends Omit<ComponentProps<typeof DynamicMap>, 'height' | 'label' | 'onSettle'> {
    /** The URL of the picture shown until the live map has painted: a screenshot of the same view. */
    placeholder: string;
    /** Intrinsic width of the picture; the live map fills its container's width. */
    width: number;
    /** Intrinsic height of the picture, and the height of the live map. */
    height: number;
    /** What this map tells the reader; `''` only where it is decoration. */
    alt: string;
    /**
     * Whether to upgrade to the live map at all.
     * @defaultValue `true`
     */
    interactive?: boolean | undefined;
    /**
     * When the picture becomes the live map: on hydration, once it nears the
     * viewport, or only when the reader presses the explore button over it.
     * @defaultValue `'hydrate'`
     */
    upgrade?: 'hydrate' | 'visible' | 'interaction' | undefined;
    /**
     * The explore button's text and accessible name, with `upgrade="interaction"`.
     * @defaultValue `'Explore the map'`
     */
    exploreLabel?: string | undefined;
    /**
     * Load the picture straight away with high priority, for a map above the
     * fold; otherwise it loads lazily.
     * @defaultValue `false`
     */
    eager?: boolean | undefined;
  }

  let {
    placeholder: picture,
    width,
    height,
    alt,
    interactive,
    upgrade,
    exploreLabel,
    eager,
    class: className,
    ...rest
  }: Props = $props();
</script>

<UpgradingMap {alt} {interactive} {upgrade} {exploreLabel} {eager} class={className}>
  {#snippet placeholder({ class: pictureClass, alt: pictureAlt, ...props })}
    <img
      src={picture}
      {width}
      {height}
      alt={pictureAlt}
      {...props}
      class={['h-auto max-w-full', pictureClass]}
    />
  {/snippet}
  {#snippet live(props)}
    <DynamicMap {...rest} {height} {...props} />
  {/snippet}
</UpgradingMap>
