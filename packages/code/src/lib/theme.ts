import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import type { Extension } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { tags } from '@lezer/highlight';

/** A semantic colour pulled toward the text colour, so tokens keep their contrast on either theme. */
const token = (name: string): string =>
  `color-mix(in oklab, var(--color-${name}) 70%, var(--color-base-content))`;

const muted = 'color-mix(in oklab, var(--color-base-content) 65%, transparent)';
const faint = 'color-mix(in oklab, var(--color-base-content) 6%, transparent)';

/** The editor's chrome, in daisyUI's theme variables, so it follows `data-theme`. */
export const daisyTheme: Extension = EditorView.theme({
  '&': {
    color: 'var(--color-base-content)',
    backgroundColor: 'var(--color-base-100)',
    border:
      'var(--border, 1px) solid color-mix(in oklab, var(--color-base-content) 20%, transparent)',
    borderRadius: 'var(--radius-field, 0.25rem)',
    fontSize: '0.875rem',
  },
  // An outline, not a ring or shadow, so forced-colours mode keeps it.
  '&.cm-focused': {
    outline: '2px solid var(--color-primary)',
    outlineOffset: '2px',
  },
  '.cm-scroller': {
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    lineHeight: '1.5',
  },
  '.cm-content': { caretColor: 'var(--color-base-content)' },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--color-base-content)' },
  '.cm-gutters': {
    backgroundColor: 'var(--color-base-200)',
    color: muted,
    border: 'none',
  },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: faint },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection':
    {
      backgroundColor: 'color-mix(in oklab, var(--color-primary) 25%, transparent)',
    },
  '.cm-matchingBracket, .cm-nonmatchingBracket': {
    backgroundColor: 'transparent',
    outline: '1px solid currentColor',
  },
  // A wavy underline, so a problem doesn't rest on colour alone.
  '.cm-lintRange': { backgroundImage: 'none', textDecorationSkipInk: 'none' },
  '.cm-lintRange-error': { textDecoration: 'underline wavy var(--color-error)' },
  '.cm-lintRange-warning': { textDecoration: 'underline wavy var(--color-warning)' },
  '.cm-lintRange-info, .cm-lintRange-hint': {
    textDecoration: 'underline dotted var(--color-info)',
  },
  '.cm-tooltip': {
    backgroundColor: 'var(--color-base-200)',
    color: 'var(--color-base-content)',
    border: '1px solid color-mix(in oklab, var(--color-base-content) 20%, transparent)',
  },
});

/** Token colours from daisyUI's semantic palette. */
export const daisyHighlightStyle = HighlightStyle.define([
  { tag: [tags.keyword, tags.operatorKeyword, tags.modifier], color: token('primary') },
  { tag: [tags.string, tags.special(tags.string), tags.regexp], color: token('success') },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: token('secondary') },
  { tag: [tags.propertyName, tags.attributeName], color: token('info') },
  { tag: [tags.typeName, tags.className, tags.tagName], color: token('accent') },
  { tag: [tags.comment, tags.meta], color: muted, fontStyle: 'italic' },
  { tag: tags.invalid, color: 'var(--color-error)' },
  { tag: tags.heading, fontWeight: 'bold' },
  { tag: tags.emphasis, fontStyle: 'italic' },
  { tag: tags.strong, fontWeight: 'bold' },
  { tag: tags.link, textDecoration: 'underline' },
  { tag: tags.strikethrough, textDecoration: 'line-through' },
]);

/** The theme and token colours together. */
export const daisyCodeTheme: Extension = [daisyTheme, syntaxHighlighting(daisyHighlightStyle)];

/** Visible rows: the editor grows from `min` to `max` lines, then scrolls. */
export const editorRows = ([min, max]: readonly [number, number]): Extension =>
  EditorView.theme({
    '.cm-content, .cm-gutter': { minHeight: `${min * 1.5}em` },
    '.cm-scroller': { maxHeight: `${max * 1.5}em`, overflow: 'auto' },
  });
