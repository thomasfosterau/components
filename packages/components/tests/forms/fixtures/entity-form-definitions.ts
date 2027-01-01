/**
 * Synthetic `defineEntityForm` definitions for the `EntityForm` suite — a
 * command pair shaped like the apps' creative-work family: a client-id create,
 * a required title, a required FK behind a gated picker, an optional note, a
 * multiline summary, a date, a numeric field, an enum-kind status, and a
 * contributor-style row list. `flagForm` adds boolean-kind fields, `placeForm` hints,
 * a hidden parent, native types and limits. `commentForm` and `entryForm` are `defineForm` definitions.
 */

import { defineEntityForm, defineForm } from '@thomasfosterau/effect-forms-svelte/EntityForm';
import * as Schema from 'effect/Schema';
import Picker from './EntityFormPicker.svelte';
import RowsWidget from './EntityFormRows.svelte';

const Uuid = Schema.String.check(Schema.isUUID());
const Row = Schema.Struct({ agentId: Schema.String, orderingPosition: Schema.Finite });
const Status = Schema.Literals(['draft', 'published']);

const CreateThing = Schema.Struct({
  id: Schema.optional(Uuid),
  title: Schema.String,
  parentId: Uuid,
  note: Schema.optional(Schema.String),
  summary: Schema.optional(Schema.String),
  published: Schema.optional(Schema.String),
  pages: Schema.optional(Schema.Finite),
  status: Status,
  rows: Schema.optional(Schema.Array(Row)),
});

const UpdateThing = Schema.Struct({
  id: Uuid,
  title: Schema.optional(Schema.String),
  parentId: Schema.optional(Schema.NullOr(Uuid)),
  note: Schema.optional(Schema.NullOr(Schema.String)),
  summary: Schema.optional(Schema.NullOr(Schema.String)),
  published: Schema.optional(Schema.NullOr(Schema.String)),
  pages: Schema.optional(Schema.NullOr(Schema.Finite)),
  status: Schema.optional(Status),
  rows: Schema.optional(Schema.Array(Row)),
});

export const thingForm = defineEntityForm(
  {
    create: CreateThing,
    update: UpdateThing,
    submit: { create: () => 'Create thing', update: () => 'Save changes' },
  },
  (entryBuilders) => [
    entryBuilders.text('title', { label: () => 'Title', required: true }),
    entryBuilders.custom('parentId', Picker, () => ({ label: 'Parent', options: ['a', 'b'] }), {
      gate: true,
    }),
    entryBuilders.text('note', { label: () => 'Note', placeholder: () => 'Anything else' }),
    entryBuilders.textarea('summary', { label: () => 'Summary' }),
    entryBuilders.text('published', { label: () => 'Published', type: 'date' }),
    entryBuilders.text('pages', { label: () => 'Pages' }),
    entryBuilders.select('status', {
      label: () => 'Status',
      required: true,
      optionLabels: { draft: () => 'Draft', published: () => 'Published' },
    }),
    entryBuilders.rows('rows', RowsWidget, () => ({ label: 'Contributors' })),
  ],
);

const CreateFlag = Schema.Struct({
  name: Schema.String,
  isPinned: Schema.Boolean,
  isDraft: Schema.optional(Schema.Boolean),
});

const UpdateFlag = Schema.Struct({
  id: Uuid,
  name: Schema.optional(Schema.String),
  isPinned: Schema.optional(Schema.Boolean),
  isDraft: Schema.optional(Schema.NullOr(Schema.Boolean)),
});

export const flagForm = defineEntityForm(
  {
    create: CreateFlag,
    update: UpdateFlag,
    submit: { create: () => 'Create flag', update: () => 'Save flag' },
  },
  (entryBuilders) => [
    entryBuilders.text('name', { label: () => 'Name', required: true }),
    entryBuilders.text('isPinned', { label: () => 'Pinned', required: true }),
    entryBuilders.text('isDraft', { label: () => 'Draft' }),
  ],
);

const Name = Schema.String.check(Schema.isMaxLength(80));
const Latitude = Schema.Finite.check(Schema.isBetween({ minimum: -90, maximum: 90 }));

export const placeForm = defineEntityForm(
  {
    create: Schema.Struct({
      blogId: Uuid,
      name: Name,
      latitude: Schema.optional(Latitude),
      openedAt: Schema.optional(Schema.String),
      status: Status,
    }),
    update: Schema.Struct({
      id: Uuid,
      name: Schema.optional(Name),
      latitude: Schema.optional(Schema.NullOr(Latitude)),
      openedAt: Schema.optional(Schema.NullOr(Schema.String)),
      status: Schema.optional(Status),
    }),
    submit: { create: () => 'Create place', update: () => 'Save place' },
  },
  (field) => [
    field.hidden('blogId'),
    field.text('name', { label: () => 'Name', hint: () => 'As on the map', required: true }),
    field.text('latitude', { label: () => 'Latitude', type: 'number' }),
    field.text('openedAt', { label: () => 'Opened', type: 'datetime-local' }),
    field.select('status', {
      label: () => 'Status',
      hint: () => 'Drafts stay private',
      optionLabels: { draft: () => 'Draft', published: () => 'Published' },
    }),
  ],
);

const Comment = Schema.Struct({
  id: Schema.String,
  parentId: Schema.String,
  body: Schema.String,
});

export const commentForm = defineForm(
  {
    create: Comment,
    update: Comment,
    submit: { create: () => 'Post', update: () => 'Save' },
  },
  (field) => [field.hidden('parentId'), field.textarea('body', { label: () => 'Comment' })],
);

const Entry = Schema.Struct({
  quantity: Schema.String,
  unit: Schema.String,
  kind: Schema.String,
});

export const entryForm = defineForm(
  {
    create: Entry,
    update: Entry,
    submit: { create: () => 'Log', update: () => 'Save' },
  },
  (field) => [
    field.text('quantity', { label: () => 'Quantity', type: 'number', limits: { min: 0 } }),
    field.select('unit', {
      label: () => 'Unit',
      options: () => [{ value: 'cm', label: 'Centimetres' }],
    }),
    field.select('kind', {
      label: () => 'Kind',
      required: true,
      options: () => [{ value: 'watering', label: 'Watering' }],
    }),
  ],
);
