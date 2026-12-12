/**
 * data — the tables, lists and pagers an index page and a detail page are
 * built from.
 *
 * Two shapes of list run through this family, and the split is worth stating
 * once. `Table` and `ItemList` present a window a caller already chose:
 * they never decide which rows exist, so they serve a server-paged collection
 * of 40,000 as happily as a list of four. `DataGrid` is the other shape —
 * it sorts, filters and pages a bounded set the page already holds, entirely
 * on the client — and it composes the first two rather than duplicating them.
 * `VirtualList` is the third: it holds the whole of a long list and mounts
 * only the window the reader is looking at.
 *
 * Every optional prop in this family is declared `T | undefined`, not bare
 * `T`: the workspace compiles with `exactOptionalPropertyTypes`, under which
 * `prop?: T` rejects an explicitly passed `undefined`, and a caller
 * forwarding its own optional prop straight through would not compile.
 *
 * @module
 */

export { default as ChatBubble } from './ChatBubble.svelte';
export { default as DataGrid } from './DataGrid.svelte';
export { default as DescriptionList } from './DescriptionList.svelte';
export { default as DescriptionRow } from './DescriptionRow.svelte';
export { default as DiffText } from './DiffText.svelte';
export { default as DiffView } from './DiffView.svelte';
export { default as ItemList } from './ItemList.svelte';
export { default as LinkListItem } from './LinkListItem.svelte';
export { default as ListGroup } from './ListGroup.svelte';
export { default as ListRow } from './ListRow.svelte';
export { default as MessageThread } from './MessageThread.svelte';
export { default as Pagination } from './Pagination.svelte';
export { default as PaginationFooter } from './PaginationFooter.svelte';
export { default as PullToRefresh } from './PullToRefresh.svelte';

export { default as PivotTable } from './PivotTable.svelte';
export { default as ResultCount } from './ResultCount.svelte';
export { default as KanbanBoard } from './KanbanBoard.svelte';
export { default as JsonView } from './JsonView.svelte';
export { default as SortableList } from './SortableList.svelte';
export { default as SwipeActions } from './SwipeActions.svelte';
export { default as SwipeGroup } from './SwipeGroup.svelte';
export { default as Table } from './Table.svelte';
export { default as TaskList } from './TaskList.svelte';
export { default as TaskListItem } from './TaskListItem.svelte';
export { default as TreeList } from './TreeList.svelte';
export { default as TreeListItem } from './TreeListItem.svelte';
export { default as TreeView } from './TreeView.svelte';
export { default as VirtualList } from './VirtualList.svelte';
export { default as VirtualTable } from './VirtualTable.svelte';

export * from './description-context.ts';
export * from './diff.ts';
export * from './line-diff.ts';
export * from './list-item.ts';
export type { ListGroupStyle, ListGroupVariant } from './list-group.ts';
export * from './pagination.ts';
export {
  dateKey,
  pivot,
  type PivotAggregate,
  type PivotConfig,
  type PivotDateGrouping,
  type PivotGroup,
  type PivotResult,
  type PivotValue,
} from './pivot.ts';
export {
  defaultPivotFieldsLabels,
  pivotAggregates,
  type PivotBuiltInAggregate,
  type PivotField,
  type PivotFieldsLabels,
} from './pivot-fields.ts';
export { defaultSortableAnnouncements, move, type SortableAnnouncements } from './sortable.ts';
export type { SwipeAction } from './swipe-actions.svelte.ts';
export * from './table-types.ts';
export {
  defaultTaskStatusLabels,
  type Task,
  type TaskListSection,
  type TaskStatus,
} from './task-list.ts';
export * from './tree-view.ts';
export {
  formatJsonPath,
  type JsonEntry,
  type JsonKind,
  type JsonPathSegment,
} from './json-path.ts';
export type {
  VirtualAlign,
  VirtualKey,
  VirtualListApi,
  VirtualScrollOptions,
} from './virtual.svelte.ts';
export type { BoardAnnouncements, BoardColumn } from './board.ts';
