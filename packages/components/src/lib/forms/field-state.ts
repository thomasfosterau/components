/**
 * The parts of an effect-forms `FieldHandle` that `fieldState` reads, typed
 * structurally so this module needs nothing from the form library.
 */
export interface FieldStateSource {
  readonly value: unknown;
  readonly visibleErrors: readonly string[];
  readonly constraints: { readonly required?: boolean };
  readonly meta: { readonly isBlurred: boolean };
}

/** The `FormField` props `fieldState` fills in. */
export interface FieldStateProps {
  errors: readonly string[];
  touched: boolean;
  filled: boolean;
  required: boolean;
}

const isFilled = (value: unknown): boolean => {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value !== '';
  if (Array.isArray(value)) return value.length > 0;
  return true;
};

/**
 * `FormField` props from an effect-forms field: its visible errors (already
 * gated by the form's validation mode), whether it has been left, whether it
 * holds a value, and whether its schema requires it. Call it in the markup,
 * `<FormField {...fieldState(field)} label="Title">`, so it stays reactive.
 */
export const fieldState = (field: FieldStateSource): FieldStateProps => ({
  errors: field.visibleErrors,
  touched: field.meta.isBlurred,
  filled: isFilled(field.value),
  required: field.constraints.required === true,
});
