/**
 * Storybook only: a `defineEntityForm` definition shaped like an app's — a
 * client-id create, a required title, a gated parent picker, a note, a
 * summary, a date and an enum-kind status — and a `defineForm` one whose two
 * boxes make one command field.
 */

import { defineEntityForm, defineForm } from '@thomasfosterau/effect-forms-svelte/EntityForm';
import type { ComponentProps } from 'svelte';
import { createAttachmentKey } from 'svelte/attachments';
import { on } from 'svelte/events';
import * as Schema from 'effect/Schema';
import type EntityForm from '../../lib/forms/EntityForm.svelte';
import ParentPicker from './EntityFormParentPicker.svelte';

const Uuid = Schema.String.check(Schema.isUUID());
const Status = Schema.Literals(['draft', 'published']);

// Read by EntityForm.stories.svelte's template, a reference fallow's Svelte
// extraction does not credit.
// fallow-ignore-next-line unused-export
export const bedForm = defineEntityForm(
  {
    create: Schema.Struct({
      id: Schema.optional(Uuid),
      name: Schema.String,
      gardenId: Schema.String,
      notes: Schema.optional(Schema.String),
      planted: Schema.optional(Schema.String),
      status: Status,
    }),
    update: Schema.Struct({
      id: Uuid,
      name: Schema.optional(Schema.String),
      gardenId: Schema.optional(Schema.NullOr(Schema.String)),
      notes: Schema.optional(Schema.NullOr(Schema.String)),
      planted: Schema.optional(Schema.NullOr(Schema.String)),
      status: Schema.optional(Status),
    }),
    submit: { create: () => 'Create bed', update: () => 'Save bed' },
  },
  (entryBuilders) => [
    entryBuilders.text('name', { label: () => 'Name', required: true, placeholder: () => 'Bed 4' }),
    entryBuilders.custom(
      'gardenId',
      ParentPicker,
      () => ({
        label: 'Garden',
        options: [
          { value: 'north', label: 'North garden' },
          { value: 'kitchen', label: 'Kitchen garden' },
        ],
      }),
      { gate: true },
    ),
    entryBuilders.textarea('notes', { label: () => 'Notes' }),
    entryBuilders.text('planted', { label: () => 'Planted', type: 'date' }),
    entryBuilders.select('status', {
      label: () => 'Status',
      required: true,
      optionLabels: { draft: () => 'Draft', published: () => 'Published' },
    }),
  ],
);

const Harvest = Schema.Struct({
  id: Schema.String,
  quantity: Schema.String,
  unit: Schema.String,
  pickedOn: Schema.String,
});

// fallow-ignore-next-line unused-export
export const harvestForm = defineForm(
  {
    create: Harvest,
    update: Harvest,
    submit: { create: () => 'Log harvest', update: () => 'Save harvest' },
  },
  (field) => [
    field.text('quantity', { label: () => 'Quantity', type: 'number', limits: { min: 0 } }),
    field.select('unit', {
      label: () => 'Unit',
      options: () => [
        { value: 'kg', label: 'Kilograms' },
        { value: 'bunch', label: 'Bunches' },
      ],
    }),
    field.text('pickedOn', { label: () => 'Picked on', type: 'date' }),
  ],
);

/** An `enhance` that keeps every submission, as the form library's does while offline. */
// fallow-ignore-next-line unused-export
export const keepOnSubmit: NonNullable<ComponentProps<typeof EntityForm>['enhance']> = (form) => ({
  method: 'post',
  [createAttachmentKey()]: (node: HTMLFormElement) =>
    on(node, 'submit', (event) => {
      event.preventDefault();
      form.markSent('kept');
    }),
});
