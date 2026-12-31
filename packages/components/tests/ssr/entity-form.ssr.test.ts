import * as Option from 'effect/Option';
import { render } from 'svelte/server';
import { expect, test } from 'vite-plus/test';
import EntityForm from '../../src/lib/forms/EntityForm.svelte';
import { thingForm } from '../forms/fixtures/entity-form-definitions.ts';

// The page a form submitted without JavaScript comes back to is only ever server HTML.
test('a failed submission is in the server HTML: posted values, field errors, summary', () => {
  const { body } = render(EntityForm, {
    props: {
      definition: thingForm,
      mode: 'create',
      errorSummary: true,
      formState: Option.some({
        data: { title: 'Typed', rows: '[{"agentId":"a"}]' },
        errors: { _errors: ['Not saved.'], title: { _errors: ['Already taken'] } },
      }),
    },
  });
  expect(body).toContain('value="Typed"');
  expect(body).toContain('aria-invalid="true"');
  // The summary links to the field, whose id is this form's own.
  const [, fieldId] = /href="#([^"]+)"/.exec(body) ?? [];
  expect(fieldId).toMatch(/^entity-form-.+-title$/);
  expect(body).toContain(`id="${fieldId}"`);
  expect(body).toContain('Not saved.');
  expect(body).toContain('1 rows');
});
