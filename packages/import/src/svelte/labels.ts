/**
 * The field map's words for the ways to fill a field and their settings.
 *
 * @module
 */

import type { NumberStyle } from './choices.ts';

/** Every string of the field map's transforms and column options. */
export interface FieldMapLabels {
  /** The group of the table's columns in a field's picker. */
  readonly columns: string;
  /** The group of the other ways to fill a field. */
  readonly otherWays: string;
  /** The way that gives every row the same value. */
  readonly constant: string;
  /** The way that joins columns. */
  readonly template: string;
  /** A saved mapping the field map has no controls for. */
  readonly saved: string;
  /** The heading of a column's options, by the field's name. */
  readonly options: (field: string) => string;
  /** The accessible name of a field's settings, by the field's name. */
  readonly settings: (field: string) => string;
  /** What to take from the column. */
  readonly take: string;
  /** Each thing to take: the whole value, one part of it, what a pattern finds, or a value looked up. */
  readonly takes: Readonly<Record<'whole' | 'split' | 'regex' | 'valueMap', string>>;
  /** The constant's value. */
  readonly value: string;
  /** The choice of no value yet, for a field with a fixed set of them. */
  readonly chooseValue: string;
  /** True and false, as constant values. */
  readonly booleans: Readonly<Record<'true' | 'false', string>>;
  /** The template. */
  readonly templateText: string;
  readonly templateHint: string;
  /** The error on a template that names no column of the table. */
  readonly unknownColumn: (name: string) => string;
  /** What the column is split on. */
  readonly separator: string;
  /** Which part, from 1. */
  readonly part: string;
  /** The regular expression. */
  readonly pattern: string;
  /** Which of its groups. */
  readonly group: string;
  readonly groupHint: string;
  /** One value of the column, before what it becomes. */
  readonly becomes: (value: string) => string;
  /** The choice, for one value, of leaving it unmapped. */
  readonly notMapped: string;
  /** How many of the column's values are not listed. */
  readonly moreValues: (count: number) => string;
  /** What happens to a value with nothing to become. */
  readonly otherwise: string;
  readonly otherwises: Readonly<Record<'keep' | 'undefined' | 'error', string>>;
  /** The texts that mean an empty cell. */
  readonly empty: string;
  readonly emptyHint: string;
  /** How the column's numbers are written. */
  readonly numbers: string;
  readonly numberStyles: Readonly<Record<NumberStyle, string>>;
  readonly percent: string;
  /** How the column's dates are written. */
  readonly date: string;
  readonly dateHint: string;
  /** The words for true and false. */
  readonly yes: string;
  readonly no: string;
}

/** {@link FieldMapLabels} in English. */
export const defaultFieldMapLabels: FieldMapLabels = {
  columns: 'Columns',
  otherWays: 'Other ways',
  constant: 'The same value on every row',
  template: 'Several columns joined',
  saved: 'As in the saved mapping',
  options: (field) => `Options for ${field}`,
  settings: (field) => `How ${field} is filled`,
  take: 'Use',
  takes: {
    whole: 'The whole value',
    split: 'One part of the value',
    regex: 'What a pattern finds',
    valueMap: 'A different value for each value',
  },
  value: 'Value',
  chooseValue: 'Choose a value',
  booleans: { true: 'True', false: 'False' },
  templateText: 'Columns to join',
  templateHint:
    'Put each column’s name in braces, such as {First name} {Last name}, or its number, such as {2}.',
  unknownColumn: (name) => `There is no column named “${name}”.`,
  separator: 'Split at',
  part: 'Part number',
  pattern: 'Regular expression',
  group: 'Group number',
  groupHint: '0 is everything the pattern matches.',
  becomes: (value) => `“${value}” becomes`,
  notMapped: 'Not mapped',
  moreValues: (count) =>
    count === 1 ? '1 more value is not listed.' : `${count} more values are not listed.`,
  otherwise: 'Values that are not mapped',
  otherwises: { keep: 'Keep them as they are', undefined: 'Leave empty', error: 'Report them' },
  empty: 'Texts that mean empty',
  emptyHint: 'Separate them with commas, such as N/A, -.',
  numbers: 'Numbers are written as',
  numberStyles: { plain: '1234.56', comma: '1,234.56', point: '1.234,56', space: '1 234,56' },
  percent: 'Read 12% as 0.12',
  date: 'Dates are written as',
  dateHint: 'Such as D/M/YYYY or D MMM YYYY. Leave empty for 2024-12-31.',
  yes: 'Text for true',
  no: 'Text for false',
};
