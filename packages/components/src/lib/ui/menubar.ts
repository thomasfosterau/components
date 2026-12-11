/**
 * `@thomasfosterau/components/menubar` — a desktop-app menu bar, kept out of
 * the root barrel so bits-ui's menu runtime loads only on the pages that use
 * it.
 *
 * Its items (`MenuItem`, `MenuSeparator`, `MenuCheckboxItem`,
 * `MenuRadioGroup`, `MenuRadioItem`, `MenuSub`) come from the root barrel:
 * `Menubar` lends them its parts through context.
 *
 * @module
 */

export { default as Menubar } from './Menubar.svelte';
export { default as MenubarMenu } from './MenubarMenu.svelte';
