import { yaml as yamlLanguage } from '@codemirror/lang-yaml';
import type { Extension } from '@codemirror/state';

/** YAML highlighting, folding and indentation. */
export const yaml = (): Extension => yamlLanguage();
