import { it } from '@effect/vitest';
import * as Schema from 'effect/Schema';
import { afterEach, describe, expect } from 'vite-plus/test';
import { matchChord } from '../../src/lib/hotkeys/match.ts';
import { chordOf } from '../../src/lib/hotkeys/record.ts';
import type { RegisteredAction } from '../../src/lib/hotkeys/types.ts';

afterEach(() => {
  Reflect.deleteProperty(globalThis.navigator, 'platform');
});

/** A letter or digit key, with the character a modifier may compose on it (Option+K is `˚`). */
const Key = Schema.Literals(['a', 'k', 'z', '1', '9']);
const Modifiers = Schema.Struct({
  meta: Schema.Boolean,
  ctrl: Schema.Boolean,
  alt: Schema.Boolean,
  shift: Schema.Boolean,
  composed: Schema.Boolean,
});
const MODIFIERS = ['meta', 'ctrl', 'alt', 'shift'] as const;

type Pressed = typeof Modifiers.Type;

const press = (key: string, m: Pressed): KeyboardEvent =>
  new KeyboardEvent('keydown', {
    key: m.composed ? '˚' : m.shift && /[a-z]/.test(key) ? key.toUpperCase() : key,
    code: /\d/.test(key) ? `Digit${key}` : `Key${key.toUpperCase()}`,
    metaKey: m.meta,
    ctrlKey: m.ctrl,
    altKey: m.alt,
    shiftKey: m.shift,
  });

const registered = (trigger: string): RegisteredAction => ({
  scope: 'global',
  action: { id: trigger, label: trigger, run: () => {}, group: 'actions', trigger },
});

describe('chordOf and matchChord agree', () => {
  it.prop(
    'a recorded chord fires on the press it was recorded from, and on no press with a modifier flipped',
    [Key, Modifiers, Schema.Boolean],
    ([key, modifiers, apple]) => {
      Object.defineProperty(globalThis.navigator, 'platform', {
        value: apple ? 'MacIntel' : 'Win32',
        configurable: true,
      });
      const mod = apple ? modifiers.meta : modifiers.ctrl;
      const other = apple ? modifiers.ctrl : modifiers.meta;
      // Only chords with $mod or Alt are matched as chords, and the other platform's modifier is never recorded.
      if (!(mod || modifiers.alt) || other) return;
      const chord = chordOf(press(key, modifiers), apple) ?? '';
      expect(matchChord(press(key, modifiers), [registered(chord)])?.id).toBe(chord);
      for (const flipped of MODIFIERS) {
        const changed = { ...modifiers, [flipped]: !modifiers[flipped] };
        expect(matchChord(press(key, changed), [registered(chord)])).toBeUndefined();
      }
    },
  );
});
