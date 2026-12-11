import { assert, layer } from '@effect/vitest';
import * as Effect from 'effect/Effect';
import { createToaster } from '../../src/lib/feedback/toaster-relay.ts';
import { ToasterService } from '../../src/lib/feedback/toaster-service.ts';
import type { NewToast, ToasterApi } from '../../src/lib/feedback/toaster.ts';

const shown: NewToast[] = [];
const relay = createToaster();
const api: ToasterApi = {
  add: (toast) => shown.push(toast),
  update: () => true,
  promise: () => 0,
  dismiss: () => {},
  result: () => Promise.resolve('timeout'),
};
relay.connect(api);

layer(ToasterService.layer(relay))('ToasterService', (it) => {
  it.effect('posts through its relay, and an unknown id fails as UnknownToast', () =>
    Effect.gen(function* () {
      const toaster = yield* ToasterService;
      const id = yield* toaster.add({ title: 'Sync finished', tone: 'success' });
      assert.deepStrictEqual(shown, [{ title: 'Sync finished', tone: 'success' }]);
      assert.strictEqual(yield* toaster.result(id), 'timeout');
      const missing = yield* Effect.flip(toaster.result(999));
      assert.strictEqual(missing._tag, 'UnknownToast');
    }),
  );
});
