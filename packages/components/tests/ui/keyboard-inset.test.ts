import { expect, test } from 'vite-plus/test';
import {
  initialKeyboardState,
  isTextField,
  keyboardStep,
  type KeyboardSample,
  type KeyboardState,
} from '../../src/lib/ui/keyboard-inset.ts';

const page: KeyboardSample = {
  editing: false,
  layoutWidth: 390,
  layoutHeight: 800,
  visualHeight: 800,
  visualTop: 0,
  scale: 1,
};

const run = (...samples: Partial<KeyboardSample>[]): KeyboardState =>
  samples.reduce<KeyboardState>(
    (state, sample) => keyboardStep(state, { ...page, ...sample }),
    initialKeyboardState,
  );

test('a shorter visual viewport while editing is a keyboard, inset by what it covers', () => {
  const state = run({}, { editing: true, visualHeight: 480 });
  expect(state.up).toBe(true);
  expect(state.inset).toBe(320);
});

test('without a focused text field there is no keyboard, whatever the viewport', () => {
  expect(run({}, { visualHeight: 480 }).up).toBe(false);
});

test('browser chrome moving (under 60 px) is not a keyboard', () => {
  expect(run({}, { editing: true, visualHeight: 750 }).up).toBe(false);
});

test('pinch-zoom shrinks the visual viewport but covers nothing', () => {
  expect(run({}, { editing: true, visualHeight: 400, scale: 2 }).up).toBe(false);
});

test('a scrolled visual viewport counts from its own top', () => {
  expect(run({}, { editing: true, visualHeight: 480, visualTop: 100 }).inset).toBe(220);
});

test('a layout viewport that shrank for the keyboard is up, with no inset to add', () => {
  const state = run({}, { editing: true, layoutHeight: 480, visualHeight: 480 });
  expect(state.up).toBe(true);
  expect(state.inset).toBe(0);
});

test('a late layout resize does not hide it; leaving the field does', () => {
  const up = run({}, { editing: true, visualHeight: 480 });
  const late = keyboardStep(up, { ...page, editing: true, visualHeight: 480, layoutHeight: 480 });
  expect(late.up).toBe(true);
  expect(late.resizing).toBe(true);
  expect(keyboardStep(late, { ...page, visualHeight: 480, layoutHeight: 480 }).up).toBe(false);
});

const input = (type: string): HTMLInputElement =>
  Object.assign(document.createElement('input'), { type });

test('isTextField: text-taking inputs, textareas and contenteditable', () => {
  expect(isTextField(input('text'))).toBe(true);
  expect(isTextField(input('email'))).toBe(true);
  expect(isTextField(input('checkbox'))).toBe(false);
  expect(isTextField(Object.assign(input('text'), { readOnly: true }))).toBe(false);
  expect(isTextField(document.createElement('textarea'))).toBe(true);
  expect(isTextField(document.createElement('button'))).toBe(false);
  expect(isTextField(null)).toBe(false);
});
