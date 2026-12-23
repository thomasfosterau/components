import { render } from 'svelte/server';
import { expect, test } from 'vite-plus/test';
import CodeEditor from '../src/lib/CodeEditor.svelte';

test('renders a plain textarea, with the same name and text, before hydration', () => {
  const { body } = render(CodeEditor, {
    props: { value: '{"a": 1}', name: 'spec', label: 'Chart spec' },
  });

  expect(body).toMatch(/<textarea[^>]*name="spec"/);
  expect(body).toContain('{"a": 1}</textarea>');
  expect(body).toContain('aria-label="Chart spec"');
});
