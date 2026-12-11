import { expect, test } from 'vite-plus/test';
import { createToaster } from '../../src/lib/feedback/toaster-relay.ts';
import type { NewToast, ToastOutcome, ToasterApi } from '../../src/lib/feedback/toaster.ts';

/** A stand-in toaster that records what reaches it and settles on `end`. */
const fakeToaster = () => {
  const shown = new Map<number, NewToast>();
  const settle = new Map<number, (outcome: ToastOutcome) => void>();
  const results = new Map<number, Promise<ToastOutcome>>();
  let nextId = 100;
  const api: ToasterApi = {
    add(toast) {
      const id = nextId++;
      shown.set(id, toast);
      results.set(id, new Promise((resolve) => settle.set(id, resolve)));
      return id;
    },
    update(id, changes) {
      const toast = shown.get(id);
      if (toast === undefined) return false;
      shown.set(id, { ...toast, ...changes });
      return true;
    },
    promise(_work, states) {
      return api.add(states.loading, 0);
    },
    dismiss(id) {
      shown.delete(id);
      settle.get(id)?.('dismissed');
    },
    result(id) {
      return results.get(id) ?? Promise.reject(new Error('unknown'));
    },
  };
  const end = (id: number, outcome: ToastOutcome): void => {
    shown.delete(id);
    settle.get(id)?.(outcome);
  };
  return { api, shown, end };
};

test('toasts posted before a toaster connects show in order, with their edits', () => {
  const relay = createToaster();
  relay.add({ title: 'First' });
  const second = relay.add({ title: 'Second' });
  expect(relay.update(second, { title: 'Second, edited' })).toBe(true);

  const toaster = fakeToaster();
  relay.connect(toaster.api);

  expect([...toaster.shown.values()].map((toast) => toast.title)).toEqual([
    'First',
    'Second, edited',
  ]);
});

test('once connected, posts go straight through and results follow the toaster', async () => {
  const relay = createToaster();
  const toaster = fakeToaster();
  relay.connect(toaster.api);

  const id = relay.add({ title: 'Saved' });
  expect([...toaster.shown.values()]).toEqual([{ title: 'Saved' }]);

  toaster.end(100, 'timeout');
  await expect(relay.result(id)).resolves.toBe('timeout');
});

test('dismissing a waiting toast drops it and settles it as dismissed', async () => {
  const relay = createToaster();
  const id = relay.add({ title: 'Never shown' });
  relay.dismiss(id);

  const toaster = fakeToaster();
  relay.connect(toaster.api);

  expect(toaster.shown.size).toBe(0);
  await expect(relay.result(id)).resolves.toBe('dismissed');
});

test('after disconnecting, updates report the toast gone and new posts wait', () => {
  const relay = createToaster();
  const first = fakeToaster();
  const disconnect = relay.connect(first.api);
  const id = relay.add({ title: 'Saved' });
  disconnect();

  expect(relay.update(id, { title: 'Changed' })).toBe(false);
  relay.add({ title: 'Later' });
  expect(first.shown.size).toBe(1);

  const second = fakeToaster();
  relay.connect(second.api);
  expect([...second.shown.values()]).toEqual([{ title: 'Later' }]);
});

test('result rejects for an id the relay never issued', async () => {
  await expect(createToaster().result(42)).rejects.toThrow('No toast with id 42');
});
