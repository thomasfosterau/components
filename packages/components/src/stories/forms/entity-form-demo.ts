/**
 * Storybook only: a `defineEntityForm` definition shaped like an app's — a
 * client-id create, a required title, a gated parent picker, a note, a
 * summary, a date and an enum-kind status.
 */

import { defineEntityForm } from '@thomasfosterau/effect-forms-svelte/EntityForm';
import * as Schema from 'effect/Schema';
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
