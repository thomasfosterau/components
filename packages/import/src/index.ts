/**
 * `@thomasfosterau/components-import`: the headless core of the data import
 * mapper. The target descriptor, the mapping spec and the engine; plain
 * TypeScript over Effect, with no DOM, so an app server can import it too.
 * Documents come from `@thomasfosterau/effect-document`: its candidate
 * tables are the sources.
 *
 * @module
 */

export type { ImportAliases } from './annotations.ts';
export {
  applyMapping,
  UnknownTargetField,
  type ApplyMappingError,
  type ApplyMappingOptions,
  type CellEdit,
  type CellPosition,
  type MappedRow,
  type RowIssue,
} from './apply.ts';
export { ColumnNotFound, InvalidMapping, resolveColumn, UnknownTransform } from './fields.ts';
export {
  ColumnMapping,
  ColumnRef,
  ConstantMapping,
  CustomMapping,
  decodeImportSpec,
  FieldMapping,
  ImportSource,
  ImportSpec,
  ParseOptions,
  RegexMapping,
  SkipMapping,
  SourceFingerprint,
  SplitMapping,
  TableLocator,
  TemplateMapping,
  ValueMapMapping,
} from './spec.ts';
export { findRegion, regionRead, sourceTableFromRegion } from './region.ts';
export {
  columnRef,
  fingerprintOf,
  isSameSource,
  suggestMapping,
  type ColumnSuggestion,
  type MatchSignal,
} from './suggest.ts';
export {
  sourceTableFromGrid,
  type SourceCell,
  type SourceRead,
  type SourceRow,
  type SourceTable,
} from './table.ts';
export {
  EnumMember,
  FieldDescriptor,
  FieldKind,
  importTarget,
  TargetDescriptor,
  UnsupportedFieldType,
  type ImportTarget,
  type TargetSchema,
} from './target.ts';
export { makeTransforms, type Transform, type Transforms } from './transforms.ts';
