import { css as cssLanguage } from '@codemirror/lang-css';
import type { Extension } from '@codemirror/state';

/** CSS highlighting, completion of properties and values, and indentation. */
export const css = (): Extension => cssLanguage();
