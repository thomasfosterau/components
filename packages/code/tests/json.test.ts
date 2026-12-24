import { expect, test } from 'vite-plus/test';
import { formatJson } from '../src/lib/format.ts';
import { jsonSyntax } from '../src/lib/languages/json.ts';

const lint = async (text: string) => jsonSyntax(text, new AbortController().signal);

test('jsonSyntax finds nothing in valid or empty JSON', async () => {
  expect(await lint('{"a": [1, 2]}')).toEqual([]);
  expect(await lint('   ')).toEqual([]);
});

test('jsonSyntax points at the parse error', async () => {
  const text = '{\n  "a": 1\n  "b": 2\n}';
  const [problem] = await lint(text);
  expect(problem?.severity).toBe('error');
  expect(text.slice(0, problem?.from).split('\n')).toHaveLength(3);
  expect(problem?.message).not.toMatch(/position|line \d+ column/);
});

test('jsonSyntax keeps a truncated document in range', async () => {
  const [problem] = await lint('{"a":');
  expect(problem?.from).toBeLessThanOrEqual(5);
  expect(problem?.to).toBeLessThanOrEqual(5);
});

test('formatJson re-indents valid JSON and refuses the rest', () => {
  expect(formatJson('{"a":[1,2]}')).toBe('{\n  "a": [\n    1,\n    2\n  ]\n}');
  expect(formatJson('{"a":1}', 4)).toBe('{\n    "a": 1\n}');
  expect(formatJson('{')).toBeUndefined();
});
