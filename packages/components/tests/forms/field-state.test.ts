import { expect, test } from 'vite-plus/test';
import { fieldState, type FieldStateSource } from '../../src/lib/forms/field-state.ts';

const source = (overrides: Partial<FieldStateSource>): FieldStateSource => ({
  value: '',
  visibleErrors: [],
  constraints: {},
  meta: { isBlurred: false },
  ...overrides,
});

test('maps visible errors, blur and the required constraint', () => {
  expect(
    fieldState(
      source({
        visibleErrors: ['Required'],
        meta: { isBlurred: true },
        constraints: { required: true },
      }),
    ),
  ).toEqual({ errors: ['Required'], touched: true, filled: false, required: true });
});

test('filled is false for empty strings, nullish values and empty arrays, true otherwise', () => {
  expect(fieldState(source({ value: '' })).filled).toBe(false);
  expect(fieldState(source({ value: null })).filled).toBe(false);
  expect(fieldState(source({ value: undefined })).filled).toBe(false);
  expect(fieldState(source({ value: [] })).filled).toBe(false);
  expect(fieldState(source({ value: 'Rosa' })).filled).toBe(true);
  expect(fieldState(source({ value: 0 })).filled).toBe(true);
  expect(fieldState(source({ value: false })).filled).toBe(true);
  expect(fieldState(source({ value: ['a'] })).filled).toBe(true);
});
