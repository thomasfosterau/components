import { afterEach, assert, describe, it } from '@effect/vitest';
import * as Arbitrary from 'effect/Arbitrary';
import * as Schema from 'effect/Schema';
import { matchChord } from '../../src/lib/hotkeys/match.ts';
import { chordOf } from '../../src/lib/hotkeys/record.ts';
import type { RegisteredAction } from '../../src/lib/hotkeys/types.ts';

const RawEvent = Schema.Struct({
  key: Schema.Literals(['a', 'K', 'k', '1', 'Enter', 'ArrowUp']),
  code: Schema.Literals(['KeyA', 'KeyK', 'KeyQ', 'Digit1', 'Enter', 'ArrowUp', '']),
  isApple: Schema.Boolean,
  modifier: Schema.Literals(['mod', 'alt', 'mod+alt']),
  isShift: Schema.Boolean,
  toggle: Schema.Literals(['ctrl', 'meta', 'alt', 'shift']),
});

const input = Arbitrary.schema(RawEvent).pipe(
  Arbitrary.map((raw) => {
    const mod = raw.modifier !== 'alt';
    return {
      key: raw.key,
      code: raw.code,
      isApple: raw.isApple,
      toggle: raw.toggle,
      ctrlKey: raw.isApple ? false : mod,
      metaKey: raw.isApple ? mod : false,
      altKey: raw.modifier !== 'mod',
      shiftKey: raw.isShift,
    };
  }),
);

const registration: RegisteredAction = {
  scope: 'global',
  action: { id: 'property', label: 'Property', run: () => {}, group: 'actions' },
};

const propertyOptions = { arbitrary: { runs: 60, seed: 834, size: 10 } };

afterEach(() => {
  Reflect.deleteProperty(globalThis.navigator, 'platform');
});

describe('recorded hotkey chord properties', () => {
  it.prop(
    'matches its own event and no event with a different modifier state',
    [input],
    ([raw]) => {
      Object.defineProperty(globalThis.navigator, 'platform', {
        value: raw.isApple ? 'MacIntel' : 'Win32',
        configurable: true,
      });
      const event = new KeyboardEvent('keydown', {
        key: raw.key,
        code: raw.code,
        ctrlKey: raw.ctrlKey,
        metaKey: raw.metaKey,
        altKey: raw.altKey,
        shiftKey: raw.shiftKey,
      });
      const chord = chordOf(event, raw.isApple);
      assert.ok(chord !== undefined && chord.includes('+'));
      const action: RegisteredAction = {
        scope: 'global',
        action: { ...registration.action, trigger: chord },
      };
      assert.strictEqual(matchChord(event, [action]), action.action);

      const modifiers = {
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        altKey: event.altKey,
        shiftKey: event.shiftKey,
      };
      const modifierKey = {
        ctrl: 'ctrlKey',
        meta: 'metaKey',
        alt: 'altKey',
        shift: 'shiftKey',
      } as const;
      const selected = modifierKey[raw.toggle];
      modifiers[selected] = !modifiers[selected];
      const changed = new KeyboardEvent('keydown', {
        key: event.key,
        code: event.code,
        ...modifiers,
      });
      assert.strictEqual(matchChord(changed, [action]), undefined);
    },
    propertyOptions,
  );
});
