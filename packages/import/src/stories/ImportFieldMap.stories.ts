import type { Meta, StoryObj } from '@storybook/sveltekit';
import ImportFieldMap from '../svelte/ImportFieldMap.svelte';
import { contactTarget, peopleRegion, personTarget, sampleRegion } from './demo.ts';

/** The field map over a sample CSV, pre-filled from its headers. */
const meta = {
  title: 'Import/ImportFieldMap',
  component: ImportFieldMap,
  tags: ['autodocs'],
} satisfies Meta<typeof ImportFieldMap>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SuggestedFromTheHeaders: Story = {
  tags: ['vrt'],
  args: { target: contactTarget, table: sampleRegion, read: { headerRow: 0, skipRows: 0 } },
};

export const RequiredFieldsShownAsErrors: Story = {
  args: { target: contactTarget, table: sampleRegion, read: { skipRows: 0 }, showErrors: true },
};

export const OtherWaysToFillAField: Story = {
  args: {
    target: personTarget,
    table: peopleRegion,
    read: { headerRow: 0, skipRows: 0 },
    choices: {
      name: {
        column: undefined,
        suggested: false,
        transform: { kind: 'template', template: '{First} {Last}' },
      },
      born: { column: 2, suggested: false, parse: { date: 'D/M/YYYY' } },
      spent: { column: 3, suggested: false, parse: { numbers: 'point' } },
      level: {
        column: 4,
        suggested: false,
        transform: {
          kind: 'valueMap',
          map: { Gold: 'gold', Silver: 'silver' },
          otherwise: 'keep',
        },
      },
      active: { column: 5, suggested: false, parse: { yes: 'yes', no: 'no' } },
    },
  },
};
