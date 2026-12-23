import { markdown as markdownLanguage } from '@codemirror/lang-markdown';
import type { Extension } from '@codemirror/state';

/** Markdown (CommonMark) highlighting, without code-block languages, so none are bundled. */
export const markdown = (): Extension => markdownLanguage();
