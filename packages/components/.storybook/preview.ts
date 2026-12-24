import type { Preview } from '@storybook/sveltekit';
import './preview.css';

/**
 * Stories render against the two daisyUI themes this package ships, and in either
 * text direction, toggled from the toolbar without a second build.
 */
const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'daisyUI theme',
      toolbar: {
        icon: 'paintbrush',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
    direction: {
      description: 'Text direction',
      toolbar: {
        icon: 'transfer',
        items: [
          { value: 'ltr', title: 'Left to right' },
          { value: 'rtl', title: 'Right to left' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'light', direction: 'ltr' },
  decorators: [
    (story, context) => {
      document.documentElement.dataset.theme = String(context.globals.theme);
      document.documentElement.dir = String(context.globals.direction);
      return story();
    },
  ],
  parameters: {
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/ } },
    a11y: { test: 'error' },
  },
};

export default preview;
