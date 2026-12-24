import { expect, test } from 'vite-plus/test';
import { textboxAttributes } from '../src/lib/editor-config.ts';

test('a field label wins over a fallback label, and only true flags are set', () => {
  expect(
    textboxAttributes({
      id: 'spec',
      labelId: 'spec-label',
      label: 'Spec',
      description: 'spec-hint',
      invalid: true,
      required: false,
    }),
  ).toEqual({
    id: 'spec',
    'aria-labelledby': 'spec-label',
    'aria-describedby': 'spec-hint',
    'aria-invalid': 'true',
  });
});

test('without a field, the label names it and an empty description is left out', () => {
  expect(
    textboxAttributes({
      id: 'q',
      labelId: '',
      label: 'Query',
      description: '',
      invalid: false,
      readonly: true,
    }),
  ).toEqual({ id: 'q', 'aria-label': 'Query', 'aria-readonly': 'true' });
});
