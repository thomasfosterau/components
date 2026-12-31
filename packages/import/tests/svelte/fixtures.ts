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
import * as Numbers from '@thomasfosterau/effect-document/iwork/numbers';
import * as Pages from '@thomasfosterau/effect-document/iwork/pages';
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

/** The formats of Apple's apps. */
export const iworkFormats = [Numbers.format, Pages.format];

const fileFromBase64 = (name: string, base64: string): File =>
  new File([Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))], name);

/**
 * A Numbers document whose one sheet, "People", has a cell of each type. No
 * writer makes iWork files, so this one and {@link pagesFile} are the bytes of
 * minimal packages built with effect-document's own test encoders.
 */
export const numbersFile = (): File =>
  fileFromBase64(
    'people.numbers',
    'UEsDBBQAAAAIAAAAIVyyiyeyKAAAACgAAAASAAAASW5kZXgvRG9jdW1lbnQuaXdhY1BhYFBq4eBgFGLhYJRg4WLiYOLgYAJymCR4uNgCUvMLclKFmDhSAFBLAwQUAAAACAAAACFcV8bhJNoBAAAVAwAAFwAAAEluZGV4L1RhYmxlcy9UYWJsZXMuaXdhbVIxb9NAFD6f7+x3BqmHp9MtRAFVUQfLykJVIdF2QiiqIjGw4sTXNKljpyWEiT+A+BVMDEwVIxLqilhYECssjJSKsnTpOzupnKjPep++d+999z3LJndc8tb7d8sVkIYcziLFQgpGgMHqb6T2HjvN9cCeZZhjDYEHBNl+k8LgjUPhoE2hOEFyFLubfNfrmmKSmXNKIX/H/YDDV5D+CfNCFhJNAtgPPTiP1He60QPS7nKXlAGYDma9piu1pfWardQccysgRJIGick2PhszcNppfcazc3Zwrsf48fr04pRbs/kOW78sLuJhXNf7Vm8vme9Xxdmjyvc+enYrX7rsW+637Et+Pvi45PthvWa74itu9F2878J30xEwwA93EamRBnA020vGBhnVbLc4zrUAV/OnE5NPkTLNO2ZmMh0A195OfzqcGS3B07d30qTRKbCV9K3a12xQZCnOgfY6w7zx7CVyob0Xw2xmjgUcVJ7YBecJhZGAIZ5cRipA9W9fu9NXhYARnn2JFQsoHAo4xOrbmtUkQe/P508C/zAO/yNFBIyvWW7vidV2wOC59BGTEnsl9ktMpS+ZdCWVjiTNsoeIPUTstWjLaeFNRbUjsqNrNkH2/q5am/+m6l6vlFwBUEsBAhQAFAAAAAgAAAAhXLKLJ7IoAAAAKAAAABIAAAAAAAAAAAAAAAAAAAAAAEluZGV4L0RvY3VtZW50Lml3YVBLAQIUABQAAAAIAAAAIVxXxuEk2gEAABUDAAAXAAAAAAAAAAAAAAAAAFgAAABJbmRleC9UYWJsZXMvVGFibGVzLml3YVBLBQYAAAAAAgACAIUAAABnAgAAAAA=',
  );

/** A Pages document of two tables, each with a header row: actions, then contacts. */
export const pagesFile = (): File =>
  fileFromBase64(
    'minutes.pages',
    'UEsDBBQAAAAIAAAAIVzHl1hEFgAAABQAAAASAAAASW5kZXgvRG9jdW1lbnQuaXdhYxBgYOAz4eRgFGLlmOAnwaLExCECAFBLAwQUAAAACAAAACFcZqXQsk0CAAAIBAAAFQAAAEluZGV4L1RhYmxlcy9UZXh0Lml3Yb2Tz2sTQRTH58du9s2gZE09LHMxRJBS7BLipRaENiJIKLa9iQdhm2ybNPuj1WA9e+yf4cmj5Cx4rbVa2+rf4FEt6kVQv7sbQ3rz1MCb/b63b17evM8Osyz2x/n+WyrqVGz66ntWRVCoKIT3zfeW7/LaNZ3FIlhsSJeIQa3XBG3sckHdhqB0CLFdF3Oi6Sy2B700eXwqBCXPbUfbdECuM7RKFavCDFO0jsKnvvdw5jqxRtWWLP8RjMMmfQGbtxhz2QJDNj+bnclJH4nj7DmuaAP/88P3bhhN3JSKtowiYezlnSR8ZC6RNBebadqvDrphtRtEkXHIMnKplyjqFpvJlIi3BG0q6iHyy/e0IfrsGDnYSRVtIrZf9ywtqK+oD++onO0J9NqX168URmbTT9/DoeOxSrI6da+qLWq7DtaO67jcZbXcxwp/mk8jMy16gNoeqy2oF1e88mis3tW1fIOmPV7QsyuS3nANK/jdB79ZnUU/cCxH3CjtgKCkfV6T9JbvckkHvCHphA8hP/EcI91Ok0HQHoCjpGNegHypJkBqFDgXkhpNFue/hdlzY90L4hBQhSndmY2DXmRckLyw2AmqS+mTMAraoZkCyHLQCRbCp0G8FYV+O401jlnUUQDNW5Leo/a7LHaWq8aLAqytJR0i6TDzJ9HqbJoFUY2ZjuVxXu0/6GqMewRVY+Zj+TGTAOyOxg3ANti6jqIVvDkp5x9bR9Fq4WUd7uFjv1w0eJOY8UY3UGd9/sOYOTNsnjVZy8UNJtzgFTyn8Fx9wJ5x9hdQSwECFAAUAAAACAAAACFcx5dYRBYAAAAUAAAAEgAAAAAAAAAAAAAAAAAAAAAASW5kZXgvRG9jdW1lbnQuaXdhUEsBAhQAFAAAAAgAAAAhXGal0LJNAgAACAQAABUAAAAAAAAAAAAAAAAARgAAAEluZGV4L1RhYmxlcy9UZXh0Lml3YVBLBQYAAAAAAgACAIMAAADGAgAAAAA=',
  );

/** The formats with reader factories, and the CSV texts and sources their read options fix. */
export { readerFormats, semicolonCsv, sourceOf, titledCsv } from '../../src/stories/demo.ts';
