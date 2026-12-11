import { expect, test } from 'vite-plus/test';
import { groupFieldOptions } from '../../src/lib/fields/field-types.ts';

test('groupFieldOptions splits options into runs of neighbours, in order', () => {
  const groups = groupFieldOptions([
    { value: 'a', label: 'A' },
    { value: 'b', label: 'B', group: 'X' },
    { value: 'c', label: 'C', group: 'X' },
    { value: 'd', label: 'D', group: 'Y' },
    { value: 'e', label: 'E', group: 'X' },
  ]);

  expect(groups.map((group) => [group.label, group.options.map((option) => option.value)])).toEqual(
    [
      [undefined, ['a']],
      ['X', ['b', 'c']],
      ['Y', ['d']],
      ['X', ['e']],
    ],
  );
});
