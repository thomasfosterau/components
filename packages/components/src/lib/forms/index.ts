/**
 * forms — the pieces of a form that are not one control: the auth-page card, a form root that focuses the first invalid control, the field-error summary, the whole-form error
 * list, the submit row, a hidden command field, and the site search form, plus
 * the unsaved-changes pair: `SaveBar` and the leave guard.
 *
 * Everything field-level lives in `fields/`. The split is by who owns the
 * message: a `FormErrors` message has no field to attach to, and a
 * `FormActions` row belongs to the form rather than to anything in it.
 *
 * @module
 */

export { default as AuthCard } from './AuthCard.svelte';
export { default as ErrorSummary } from './ErrorSummary.svelte';
export { default as FormActions } from './FormActions.svelte';
export { default as Form } from './Form.svelte';
export { default as FormErrors } from './FormErrors.svelte';
export { focusFirstInvalid } from './focus-invalid.ts';
export { default as HiddenField } from './HiddenField.svelte';
export { default as SearchForm } from './SearchForm.svelte';
export { default as LeaveGuardDialog } from './LeaveGuardDialog.svelte';
export { default as SaveBar } from './SaveBar.svelte';
export {
  errorSummaryItems,
  fieldId,
  type ErrorSummaryItem,
  type ErrorSummaryRecord,
} from './error-summary.ts';

export { createLeaveGuard } from './leave-guard.svelte.ts';
export type { LeaveGuard, LeaveGuardDialogState, LeaveGuardOptions } from './leave-guard.svelte.ts';
