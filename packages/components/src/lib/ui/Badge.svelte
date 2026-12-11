<!-- @component
The daisyUI `badge`: a short inline label for a status, a count or a category.
-->
<!--
  Badge — the daisyUI `badge`: a short, inline label for a status, a count or
  a category.

  Two colour paths. A semantic `tone` picks the badge's daisyUI colour, which
  is what a status ("Draft", "Overdue") wants. A `colourToken` instead names a
  custom property the consuming app's theme declares, which is what a
  subject-coloured label (a party, a rank, a project) wants: every colour the
  badge draws comes from that one variable. `variant` still applies: `soft`
  (the default), `outline`, `dash` and `ghost` keep `base-content` text, and
  `solid` fills the badge and writes its text in `contrast-color()` of the
  fill, so each stays legible on either theme whatever the hue. `colourToken`
  wins over `tone` — a subject's colour is not a tone.
  `tone="none"` is daisyUI's bare `badge`: no colour class, so it draws in
  `base-content` and its outline in `currentColor`, legible on either theme
  (a neutral outline draws in `--color-neutral`, which a dark theme puts
  close to `base-100`).

  ARIA contract: none, deliberately. A badge is a decorative frame around
  text, so the text has to carry the meaning: a status badge showing only a
  colour is a status nobody can read. If the badge's own text is not enough
  in context, label the thing it sits on, not the badge.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { BADGE_COLOUR_PROPERTY, colourTokenStyle } from './colour-token.ts';
  import {
    badgeSize,
    badgeTokenVariant,
    badgeTone,
    badgeVariant,
    type BadgeVariant,
    type Size,
    type Tone,
  } from './tones.ts';

  interface Props extends HTMLAttributes<HTMLSpanElement> {
    /**
     * Semantic colour; `'none'` for daisyUI's bare, toneless `badge`.
     * @defaultValue `'neutral'`
     */
    tone?: Tone | 'none' | undefined;
    /**
     * daisyUI badge style.
     * @defaultValue `'soft'`
     */
    variant?: BadgeVariant | undefined;
    /**
     * daisyUI size step.
     * @defaultValue `'md'`
     */
    size?: Size | undefined;
    /**
     * A CSS custom-property name the app's theme declares (`--party-alp`).
     * Overrides `tone`; falls back to the theme's neutral
     * colour when the token is undeclared.
     */
    colourToken?: string | undefined;
    /** The badge text; keep it to a word or a count. */
    children: Snippet<[]>;
  }

  let {
    tone = 'neutral',
    variant = 'soft',
    size = 'md',
    colourToken,
    children,
    class: className,
    ...rest
  }: Props = $props();

  const classes = $derived(
    colourToken === undefined
      ? [
          'badge',
          tone !== 'none' && badgeTone[tone],
          badgeVariant[variant],
          badgeSize[size],
          className,
        ]
      : ['badge', badgeTokenVariant[variant], badgeSize[size], className],
  );
</script>

<span {...rest} class={classes} style={colourTokenStyle(BADGE_COLOUR_PROPERTY, colourToken)}>
  {@render children()}
</span>
