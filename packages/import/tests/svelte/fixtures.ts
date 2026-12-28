/** The target, files and formats the UI suites share. */

import {
  contentToBytes,
  document,
  narrow,
  para,
  str,
  table,
  worksheet,
} from '@thomasfosterau/effect-document';
import { Docx, Xlsx } from '@thomasfosterau/effect-document/ooxml';
import * as Effect from 'effect/Effect';
import * as Option from 'effect/Option';

/**
 * The stories' target and formats: `Contact` (a full name, an email that
 * must hold an `@`, an optional plan), CSV with TSV, and a CSV text's table.
 */
export {
  contactTarget,
  documentFormats,
  formats,
  peopleRegion,
  personTarget,
  regionOf,
} from '../../src/stories/demo.ts';

/** A text file, as a user picks one. */
export const fileOf = (name: string, contents: string, type = 'text/csv'): File =>
  new File([contents], name, { type });

/** A clean CSV: every row decodes. */
export const cleanCsv = (): File =>
  fileOf(
    'contacts.csv',
    'Name,E-mail,Plan,Notes\nAda Lovelace,ada@example.com,pro,first\nLin,lin@example.com,free,\n',
  );

/** A CSV with one row the target rejects (no `@` in the email). */
export const csvWithIssues = (): File =>
  fileOf(
    'contacts.csv',
    'Name,E-mail,Plan\nAda Lovelace,ada@example.com,pro\nNia,not-an-email,free\nLin,lin@example.com,free\n',
  );

/** An Excel workbook of these sheets, each a grid of text, as a user picks one. */
export const workbookFile = async (
  name: string,
  sheets: Readonly<Record<string, ReadonlyArray<ReadonlyArray<string>>>>,
): Promise<File> => {
  const doc = document(Object.entries(sheets).map(([sheet, rows]) => worksheet(sheet, rows)));
  const writer = Option.getOrElse(Xlsx.format.writer, () => {
    throw new Error('The XLSX format has no writer.');
  });
  const content = await Effect.runPromise(writer.write(narrow(doc, Xlsx.profile).document));
  // A copy, so the bytes sit in a plain `ArrayBuffer`, which `BlobPart` requires.
  return new File([new Uint8Array(contentToBytes(content))], name, {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
};

const paragraph = (text: string) => para([str(text)]);

/**
 * A Word document of these tables, each a grid of text under a paragraph.
 * None declares its first row as a header, as most Word tables don't.
 */
export const wordFile = async (
  name: string,
  tables: ReadonlyArray<ReadonlyArray<ReadonlyArray<string>>>,
): Promise<File> => {
  const doc = document(
    tables.flatMap((rows) => [
      paragraph('A table follows.'),
      table({ rows: rows.map((row) => row.map((text) => [paragraph(text)])) }),
    ]),
  );
  const writer = Option.getOrElse(Docx.format.writer, () => {
    throw new Error('The DOCX format has no writer.');
  });
  const content = await Effect.runPromise(writer.write(narrow(doc, Docx.profile).document));
  return new File([new Uint8Array(contentToBytes(content))], name, {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
};

/** The formats with reader factories, and the CSV texts and sources their read options fix. */
export { readerFormats, semicolonCsv, sourceOf, titledCsv } from '../../src/stories/demo.ts';
