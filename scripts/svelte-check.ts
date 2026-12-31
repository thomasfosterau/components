/**
 * `const_tag_deprecated` is ignored because its replacement, declaration tags,
 * needs a newer Svelte than the `svelte` peer range allows, and the packages
 * ship their components uncompiled.
 */
export const svelteCheck = (tsconfig: string): string =>
  `svelte-check --fail-on-warnings --compiler-warnings "const_tag_deprecated:ignore" --tsconfig ./${tsconfig}`;
