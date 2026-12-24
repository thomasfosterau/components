<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import Badge from '../../lib/ui/Badge.svelte';

  const { Story } = defineMeta({
    title: 'UI/Badge',
    component: Badge,
    parameters: {
      docs: {
        description: {
          component:
            'A short inline label. A semantic `tone` for a status; a `colourToken` naming a custom property the consuming theme declares for a subject colour. The badge has no ARIA of its own — its text has to carry the meaning.',
        },
      },
    },
  });
</script>

<Story name="Tones" tags={['vrt']} asChild>
  <div class="flex flex-wrap gap-2">
    <Badge>Draft</Badge>
    <Badge tone="primary">Featured</Badge>
    <Badge tone="info">In review</Badge>
    <Badge tone="success">Published</Badge>
    <Badge tone="warning">Needs photos</Badge>
    <Badge tone="error">Overdue</Badge>
  </div>
</Story>

<!--
  `tone="none"` is daisyUI's bare badge: no colour class, so it draws in
  `base-content` and stays legible on a dark theme, outline included.
-->
<Story name="Toneless" asChild>
  <div class="flex flex-wrap gap-2">
    <Badge tone="none" variant="solid">Disabled</Badge>
    <Badge tone="none" variant="outline">12 reactions</Badge>
    <Badge tone="neutral" variant="outline">Neutral outline</Badge>
  </div>
</Story>

<Story name="Variants and sizes" asChild>
  <div class="flex flex-wrap items-center gap-2">
    <Badge tone="primary" variant="solid">Solid</Badge>
    <Badge tone="primary" variant="outline">Outline</Badge>
    <Badge tone="primary" variant="soft">Soft</Badge>
    <Badge tone="primary" variant="dash">Dash</Badge>
    <Badge tone="primary" variant="ghost">Ghost</Badge>
    <Badge tone="primary" size="xs">xs</Badge>
    <Badge tone="primary" size="lg">lg</Badge>
  </div>
</Story>

<!--
  The theme declares the token; the badge only ever names it. An undeclared
  token falls back to the theme's neutral colour, which is what the third
  badge below shows.
-->
<Story name="Subject colour from a theme token" asChild>
  <div
    class="flex flex-wrap gap-2"
    style="--demo-sun: var(--color-warning); --demo-shade: var(--color-info)"
  >
    <Badge colourToken="--demo-sun">Full sun</Badge>
    <Badge colourToken="--demo-shade">Deep shade</Badge>
    <Badge colourToken="--demo-undeclared">Unclassified</Badge>
    <Badge colourToken="--demo-sun" variant="solid">Full sun</Badge>
    <Badge colourToken="--demo-shade" variant="solid">Deep shade</Badge>
    <Badge colourToken="--demo-sun" variant="outline">Full sun</Badge>
  </div>
</Story>
