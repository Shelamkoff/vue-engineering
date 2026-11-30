# State ownership and asynchronous data

## Contents

- [Classify before selecting a library](#classify-before-selecting-a-library)
- [Use Pinia without breaking its contract](#use-pinia-without-breaking-its-contract)
- [Design data access boundaries](#design-data-access-boundaries)
- [Preserve request identity](#preserve-request-identity)
- [Prevent stale writes](#prevent-stale-writes)
- [Separate drafts and mutations](#separate-drafts-and-mutations)
- [Verify lifetime and cache scope](#verify-lifetime-and-cache-scope)
- [Primary sources](#primary-sources)


## Classify before selecting a library

| State | Usual owner | Decision |
|---|---|---|
| Local interaction | Component or local composable | Keep it local while ownership and lifetime are local. |
| Shareable page selection | URL/router | Use when refresh, links, or browser history should reproduce it. |
| Shared client workflow | Store or bounded provided context | Specify consumers and reset/disposal conditions. |
| Remote data | Data loader or query cache | Add caching infrastructure for actual freshness/deduplication needs. |
| Derived result | Computed value or pure calculation | Avoid another synchronized writable copy. |
| Unsaved edits | Explicit draft | Define initialization, reset, submit, and conflict behavior. |

Keep one authoritative owner for each meaning, not necessarily one object for all purposes.
A server snapshot and an editable draft have different contracts and can legitimately coexist.
Choose the project's existing suitable solution before introducing another state library.
Do not require Pinia or a query library for a single isolated request.
Do not label server data in a store as inherently incorrect; evaluate its cache behavior and cost.
Avoid mirroring query results into a store without a distinct reason and synchronization policy.

## Use Pinia without breaking its contract

Choose Setup or Options stores according to the project and required behavior.
Give each store a stable, unique identity and a cohesive responsibility.
Return the store's state properties from a Setup Store so Pinia can track and hydrate them.
Do not hide those properties or wrap them in readonly merely to imitate a private domain object.
Keep injected dependencies and route objects out of the store's own returned state.
Use a module facade if consumers need a narrower public capability surface.
Treat action-based mutation as a project contract when required; Pinia itself permits direct writes.

Use `storeToRefs(store)` when destructuring reactive state and getters.
Destructure actions directly when convenient; do not pass actions through `storeToRefs`.
Keep computed getters derived and free of mutation effects.
Define how logout, account changes, workflow completion, and test teardown reset state.
Use the correct Pinia instance outside component setup, especially with SSR or multiple apps.
Do not rely on whichever globally active instance happened to be installed most recently.

### Setup Store example

```ts
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

export const useSelectionStore = defineStore('selection', () => {
  const ids = ref<string[]>([])
  const count = computed(() => ids.value.length)

  function toggle(id: string) {
    ids.value = ids.value.includes(id)
      ? ids.value.filter(value => value !== id)
      : [...ids.value, id]
  }

  function $reset() {
    ids.value = []
  }

  return { ids, count, toggle, $reset }
})
```

This store exposes its state to Pinia; `ids` is not private and other callers
can mutate it. Use `storeToRefs` for reactive destructuring. A separate facade
is justified only if consumers need a restricted capability. Reset the store
when its documented owner ends, not after every unrelated navigation.

Do not confuse resetting state with disposing a store. Pinia's `$dispose()`
stops the store's effect scope and removes its registered instance, but
does not remove its entry from `pinia.state.value`. Recreating that store can
restore the old state. For an intentional fresh store, retire old consumers
and pending operations, then reset or dispose and delete the corresponding
state entry before recreating it, according to the installed Pinia contract.
When the entire Pinia instance is no longer needed, use its supported
disposal mechanism (such as `disposePinia` in versions that provide it)
rather than reusing a disposed instance. Neither store disposal nor deleting
a state entry revokes old JavaScript references or cancels every asynchronous
operation. For session changes, follow the authorization-context transition
rules below, including persisted state and late writes.

## Design data access boundaries

Keep HTTP status handling, runtime response validation, and necessary mapping at a clear boundary.
Reject invalid responses explicitly; do not disguise failures as an empty successful result.
Handle HTTP status explicitly when using `fetch`, through `response.ok` or the
endpoint's status contract; rejection is not automatic for HTTP error statuses.
Add repositories or transport ports when they hide meaningful integration decisions.
Keep a simple typed API function when an additional abstraction does not improve the contract.
Pass cancellation signals through intervening layers when the operation supports cancellation.
Do not turn a shared transport module into a hidden router/store dependency cycle.
Compose global authentication handling at an appropriate application boundary.

## Preserve request identity

Include all response-shaping inputs in a query key or equivalent request identity.
Distinguish filters, pagination, locale, account/tenant scope, and resource identifiers as applicable.
Keep secrets out of keys, logs, and persisted browser caches.
Normalize route input before constructing requests; define empty and invalid parameter behavior.
Preserve refs/getters in reactive query options instead of taking an accidental one-time `.value` snapshot.
For a plain-value input, document whether later changes require an explicit new request.
Handle initial loading, refreshing, empty results, errors, and retained previous data intentionally.

### Bind the operation to the key it will populate

In TanStack Query, distinguish the reactive inputs that select a query from the
resolved key attached to a particular fetch. For asynchronous functions, retries
or delayed execution, use the query function context's resolved `queryKey` (or
an equivalent immutable input bound to that operation). Otherwise a function
can read B's current filter after an await and store B's response under A's key,
even if the observer and the keys are individually correct. A reactive getter
used for key construction is not a request snapshot.

For example, with TanStack Vue Query v5 and a Vue 3.3+ source:

```ts
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useQuery } from '@tanstack/vue-query'

type ProductSummary = { readonly id: string; readonly name: string }

export function useProduct(
  id: MaybeRefOrGetter<string>,
  load: (id: string, signal: AbortSignal) => Promise<ProductSummary>,
) {
  return useQuery({
    queryKey: computed(() => ['product', toValue(id)] as const),
    queryFn: ({ queryKey: [, requestedId], signal }) => load(requestedId, signal),
  })
}
```

This example assumes a valid ID and a validated response from the loader. It
represents a public or already-isolated resource. Consumers sharing this
key in one QueryClient must agree on the resource and response contract;
passing a different loader function does not by itself create a different
cache entry. If the loader changes the data identity (for example, another
backend or projection), encode that distinction in the key or isolate the
cache. For private data, bind
credentials, operation lifetime and cache identity to the same authorization
context; a resolved ID alone does not prevent cross-session leakage.
Do not require rewriting a closure that already captures the correct immutable
request inputs. Test the stored entries for two distinct keys, not only the
currently visible result.

For TanStack Query v5, a successful query must not resolve to `undefined`;
use a documented empty value such as `null` when appropriate. For disabled
queries, distinguish the absence of data from an active initial fetch; a
pending status alone is not proof that a request is running. Check status and
fetch-status semantics against the installed major.

## Prevent stale writes

Decide whether repeated requests replace, queue, deduplicate, or run independently.
For replacement semantics, invalidate the previous result before it can update current state.
Guard success, `catch`, and `finally`: an old failure must not replace a new error state,
and an old finalizer must not clear the new request's loading indicator.
Register cleanup before the first `await`; late `onCleanup` registration can miss an earlier invalidation.
An operation's write authority can be scoped by a generation, a per-run flag,
keyed ownership, or a library-managed lifecycle. A transport abort alone is not
proof that an obsolete continuation cannot run.
Cancel supported work and independently prevent obsolete results from being applied.
Handle cancellation according to its cause instead of showing every aborted request as a user error.

For Vue 3.3+, use a pattern such as this for a local client loader,
created synchronously in an owned setup/effect scope:

```ts
import {
  getCurrentScope, onScopeDispose, shallowReadonly, shallowRef, toValue,
  watch, type MaybeRefOrGetter,
} from 'vue'

export interface RecordView { readonly id: string; readonly title: string }

type RecordState =
  | { readonly status: 'idle' }
  | { readonly status: 'loading'; readonly key: string }
  | { readonly status: 'success'; readonly key: string; readonly data: RecordView }
  | { readonly status: 'error'; readonly key: string; readonly error: unknown }
  | { readonly status: 'stopped' }

export function useRecord(
  key: MaybeRefOrGetter<string>,
  load: (key: string, signal: AbortSignal) => Promise<RecordView>,
) {
  const state = shallowRef<RecordState>({ status: 'idle' })
  const owner = getCurrentScope()
  let stopped = false
  let stopWatching: (() => void) | undefined

  function stop() {
    if (stopped) return
    stopped = true
    stopWatching?.()
    state.value = { status: 'stopped' }
  }

  // Register before the immediate watcher invokes the caller's loader.
  if (owner) {
    if (owner.active) onScopeDispose(stop)
    else stop()
  }

  if (!stopped) {
    stopWatching = watch(() => toValue(key), async (nextKey, _previous, onCleanup) => {
      if (stopped) return
      let current = true
      const controller = new AbortController()
      onCleanup(() => { current = false; controller.abort() })
      const canCommit = () => !stopped && current && toValue(key) === nextKey

      state.value = { status: 'loading', key: nextKey }
      if (!canCommit()) return
      try {
        const data = await load(nextKey, controller.signal)
        if (canCommit()) state.value = { status: 'success', key: nextKey, data }
      } catch (error: unknown) {
        if (canCommit()) state.value = { status: 'error', key: nextKey, error }
      }
    }, { immediate: true })
    // A synchronous loader can stop the owner before watch returns its handle.
    if (stopped) stopWatching()
  }

  return { state: shallowReadonly(state), stop }
}
```

Treat `load` as the response-validation boundary and `key` as a pure
reactive source. This example clears the previous result on replacement.
A discriminated state distinguishes even a rejection with an undefined
reason from success and removes the independently writable loading flag.
Stopping is terminal and idempotent: it invalidates work, stops watching,
and exposes a stopped state without retaining the result. Scope disposal
also stops the loader; register disposal before invoking caller-controlled work
that can synchronously end the owner. A stopped owner must not start new work.
Outside an owned scope, the caller must invoke stop.
The returned shallow readonly ref prevents replacing its value through that view.
The state envelope and record fields are readonly in TypeScript, not frozen at
runtime. The loader must return a snapshot it will not mutate after resolution;
consumers must not mutate the snapshot, directly or through an alias. Nested
writes are not tracked by this shallow ref. Use an explicitly owned reactive
draft or another documented sharing contract when editing is required.
Do not add a restart/reset operation unless a real consumer needs one.
Account for the default watcher's batched scheduling: cleanup invalidates an old
run when the replacement job executes. The key check also rejects a result
for a different current key before that job. Already exposed state is not
reset until the watcher executes; same-tick A-to-B-to-A changes may coalesce
by key. This pattern does not promise atomic consistency between the key and
all exposed state or a fresh request for every intermediate transition.
Specify and test immediate invalidation separately when a consumer requires it;
do not apply `flush: 'sync'` to every watcher as a blanket correction.
Use the framework's server data mechanism for SSR rather than copying this local-loader pattern.
When using a query library, reuse its cancellation and ownership mechanisms instead of duplicating them.
For TanStack Query, do not assume unmount always cancels the transport; consume its signal deliberately.

## Separate drafts and mutations

Initialize form drafts from validated data using an intentional field mapping or suitable copy.
Avoid binding a mutable form directly to shared query data when edits must remain unsaved.
Do not deep-clone every value automatically; preserve required types and identity semantics.
Define what happens when a background refresh arrives while the user has unsaved edits.
Map validation errors to fields; preserve unrelated edits after a failed submission.
Distinguish failure, absence, access denial, conflict, and cancellation where the UI reacts differently.

Do not assume aborting a client request rolls back a server mutation.
Handle duplicate submissions and out-of-order saves according to the operation's semantics.
Use backend concurrency/idempotency mechanisms when correctness requires them.
Make optimistic updates reversible and prevent an old rollback from overwriting newer work.
Define invalidation or cache updates after success and reconciliation after uncertain outcomes.
Avoid blanket retries for mutations or permanent errors.
Check callback lifetime rules before putting essential persistence work in per-call UI callbacks.

### Treat dynamic forms as owned workflows

Keep field identities stable across insertion, deletion and reordering; do
not key stateful rows by position when their identity must survive a move.
Define when local validation and asynchronous validation run, what invalidates
an earlier result, and whether submission waits for pending validation.
Bind a remote validation result to the field identity and value it checked;
a response for a removed field or an older value must not overwrite current
errors. Map server errors to the submitted draft revision when necessary.
Keep backend validation authoritative and distinguish a failed save from an
unknown outcome. Test reordering, invalid-to-valid edits with out-of-order
responses, and failure recovery without losing unrelated changes.

## Verify lifetime and cache scope

For SSR stores, clients and cross-request caches apply
[request isolation](ssr-nuxt.md#isolate-request-owned-state). For any cache,
establish tenant/principal scope, freshness, eviction, and authorization.
### Change the authorization context safely

A change of principal, tenant, session or effective permissions is a trust-boundary
transition, not an ordinary freshness event. Invalidation marks data stale and
may refetch it; it does not remove it. Disabling a query also does not hide
its cached result. Do not use either as the isolation mechanism.

- Before exposing the new context or awaiting cleanup, gate protected rendering
  and actions and revoke the old operation owners' write authority. Prevent new
  work under the old credentials. Coordinate with the backend session contract.
- Discard or partition old private query data, mutation state, local stores,
  drafts, retained component instances and persisted/hydrated state. A new
  session-scoped QueryClient with fresh observers is one option; scoped keys
  and targeted removal can also work if every observation path is isolated.
  Scope by the actual authorization context, including same-user re-login or
  permission changes when relevant. Never use the raw credential as a key.
- In TanStack Query, cancel old queries where supported; check cancellation's
  rollback behavior. Remove the old private entries or retire the old client.
  `removeQueries` and `clear` are not substitutes for gating mounted observers
  and resetting other state. Clearing a mutation cache does not undo a running
  server mutation. Fence late mutation callbacks, retries, rollback, refetches
  and persistence writes from the new context, even when transport ignores abort.
- Check `placeholderData`/`keepPreviousData`, `initialData`, persisted cache
  restoration, cross-tab synchronization, and SSR payload reuse. Distinct keys
  alone do not prevent previous-data placeholders or a late restore from
  exposing an old context. Bind these mechanisms to the same authorized owner;
  stop or isolate old subscriptions before activating new consumers.
- Preserve genuinely public cached data when its contract permits sharing.
  Invalidation and retained previous data remain useful within an unchanged
  authorized context; do not clear an entire public cache on every request.

Test account A to account B (and logout, same-user re-login or a permission
change as applicable), with A's data already rendered and B's response delayed.
Assert no A data or action capability appears after the transition starts.
Repeat with a pending A request, late mutation completion/rollback, a stored
cache restore, and previous-data placeholders. Check B's successful load and
unchanged-context refresh/public sharing as legitimate-use controls. Backend
authorization remains necessary for every protected operation.

Persist only data whose sensitivity and expiration policy permit browser persistence.
Test reversed completion order, old rejection, old finalization, disposal, and identity changes.
Check that editing a draft leaves the shared source unchanged until the specified commit step.

## Primary sources

See the [central source index](sources.md#primary-source-map) and
[additional references](sources.md#additional-references).
