/**
 * The toaster as an Effect service, for apps whose background work runs as
 * Effects. It posts through a `createToaster()` relay, so the same
 * `<Toaster relay={…}>` shows its toasts.
 *
 * @module
 */

import * as Context from 'effect/Context';
import * as Effect from 'effect/Effect';
import * as Layer from 'effect/Layer';
import * as Schema from 'effect/Schema';
import type { NewToast, ToastOutcome } from './toaster.ts';
import type { ToasterRelay } from './toaster-relay.ts';

/** `result` was asked about an id this toaster never issued. */
export class UnknownToast extends Schema.TaggedError<
  UnknownToast,
  { readonly brand: unique symbol }
>()('UnknownToast', {
  id: Schema.Int,
}) {}

/** What `ToasterService` offers: the `ToasterApi`, as Effects. */
interface ToasterOperations {
  /** Post a toast; succeeds with its id. A `durationMs` of `0` makes it sticky. */
  readonly add: (toast: NewToast, durationMs?: number) => Effect.Effect<number>;
  /** Change a toast still showing; `false` when it has gone. */
  readonly update: (
    id: number,
    changes: Partial<NewToast>,
    durationMs?: number,
  ) => Effect.Effect<boolean>;
  /** Remove a toast early. */
  readonly dismiss: (id: number) => Effect.Effect<void>;
  /** How the toast ended, once it has. */
  readonly result: (id: number) => Effect.Effect<ToastOutcome, UnknownToast>;
}

/** The toaster service. Provide it with `ToasterService.layer(relay)`. */
export class ToasterService extends Context.Service<ToasterService, ToasterOperations>()(
  '@thomasfosterau/components/Toaster',
) {
  /** A layer that posts through `relay`, the one the root `<Toaster relay={…}>` shows. */
  static readonly layer = (relay: ToasterRelay): Layer.Layer<ToasterService> =>
    Layer.succeed(ToasterService, fromRelay(relay));
}

const fromRelay = (relay: ToasterRelay): ToasterOperations => ({
  add: (toast, durationMs) => Effect.sync(() => relay.add(toast, durationMs)),
  update: (id, changes, durationMs) => Effect.sync(() => relay.update(id, changes, durationMs)),
  dismiss: (id) => Effect.sync(() => relay.dismiss(id)),
  result: (id) =>
    Effect.tryPromise({
      try: () => relay.result(id),
      catch: () => new UnknownToast({ id }),
    }),
});
