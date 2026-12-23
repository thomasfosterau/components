import { PostgreSQL, SQLite, StandardSQL, sql as sqlLanguage } from '@codemirror/lang-sql';
import type { Extension } from '@codemirror/state';

const dialects = { standard: StandardSQL, postgresql: PostgreSQL, sqlite: SQLite } as const;

/** A SQL dialect `sql` knows. */
export type SqlDialect = keyof typeof dialects;

/**
 * SQL highlighting and keyword completion.
 * @param dialect Which keywords and quoting to use; `'standard'` by default.
 */
export const sql = (dialect: SqlDialect = 'standard'): Extension =>
  sqlLanguage({ dialect: dialects[dialect] });
