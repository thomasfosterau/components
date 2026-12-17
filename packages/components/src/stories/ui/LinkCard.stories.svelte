<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import LinkCard from '../../lib/ui/LinkCard.svelte';

  const image =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 191 100"><rect width="191" height="100" fill="#2f5d50"/><circle cx="140" cy="40" r="22" fill="#e9c46a"/><path d="M0 100 60 45l40 30 30-20 61 45z" fill="#1d3b33"/></svg>',
    );
  const favicon =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" rx="3" fill="#2f5d50"/></svg>',
    );

  const { Story } = defineMeta({
    title: 'UI/LinkCard',
    component: LinkCard,
    parameters: {
      docs: {
        description: {
          component:
            'A block preview card for a link on its own line, from metadata the app already has. The whole card is one link, named by its title; the image and favicon are decorative.',
        },
      },
    },
  });
</script>

<Story name="Large" asChild>
  <div class="max-w-md">
    <LinkCard
      href="https://example.com/essays/gardens"
      title="On gardens"
      description="Why the walled garden keeps coming back, from Persian paradeisos to the modern allotment."
      siteName="Example Essays"
      {image}
      {favicon}
    />
  </div>
</Story>

<Story name="Compact" asChild>
  <div class="max-w-lg">
    <LinkCard
      variant="compact"
      href="https://example.com/essays/gardens"
      title="On gardens"
      description="Why the walled garden keeps coming back, from Persian paradeisos to the modern allotment."
      siteName="Example Essays"
      {image}
      {favicon}
    />
  </div>
</Story>

<Story name="No metadata" asChild>
  <div class="max-w-md">
    <LinkCard href="https://example.com/some/page" />
  </div>
</Story>

<Story name="New tab" asChild>
  <div class="max-w-md">
    <LinkCard href="https://example.com/" title="Example" newTab untrusted={false} />
  </div>
</Story>
