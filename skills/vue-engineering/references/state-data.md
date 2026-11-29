# State, data fetching and asynchronous correctness

This file owns the rules for asynchronous result ownership. Other references
link here rather than repeat them.

## Choose one authoritative state owner

| State | Typical owner |
| --- | --- |
| Input, open/closed state, transient interaction | Component or composable |
| Shareable navigation state, filters that should survive navigation | URL / route |
| Cross-feature client state, preferences, workflow state | Pinia or deliberate app provider |
| Remote data with fetching, caching, freshness and invalidation | TanStack Query, framework data layer or existing cache |
| Derived values | Computed or pure selector |
| Persisted business facts and authorization | Backend |

A store is not the default owner of all data. Do not mirror query cache
results in Pinia unless there is a separate explicit client snapshot or
editing draft. Do not create a global store for one local interaction.
Choose Nuxt's data facilities for Nuxt SSR workflows when appropriate,
and clarify cache ownership if combining them with a query library.

## Pinia setup-store example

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

  function reset() {
    ids.value = []
  }

  return { ids, count, toggle, reset }
})
```

Pinia state is public by its store contract; setup stores expose state
needed by SSR, devtools and plugins. Do not pretend the above array is
private or hide reactive store state solely to enforce a setter. If
outside mutation must be prohibited, design a separate restricted facade
or domain object with a genuine ownership contract. Use storeToRefs for
reactive state/getter destructuring; actions can be called directly.
Provide explicit reset semantics for setup stores. Clear scoped state
and relevant caches on identity/tenant transitions; use the
[SSR isolation procedure](ssr-nuxt.md) when running on a server.

## Async result ownership and cancellation

Every async operation that writes UI/cache state needs a defined identity,
lifetime and authority to commit. For changing inputs, route reuse, refresh,
search, and unmount, inspect both successful and failed results. An earlier
request must not overwrite a newer owner's data, loading state or error.

1. Define the identity and desired policy: latest request wins, keyed parallel
   requests, serialized operation, or server-authoritative result.
2. Register cleanup before the first await. Use AbortSignal where supported
   to cancel unnecessary transport or work. Cancellation alone is not a proof
   against a late completion from an uncancellable dependency.
3. Enforce write authority at the state owner using a request generation,
   invalidation flag, keyed ownership or library-managed query lifecycle.
   Check every write, including catch and finally, not only success.
4. On dispose or identity change, invalidate old work. Test opposite completion
   order, late errors, ignored cancellation and unmount. Avoid stale finally
   blocks clearing a newer request's loading state.
5. Distinguish read cancellation from write semantics. Aborting a client
   request cannot undo a server mutation. Use server idempotency keys, expected
   revisions, explicit conflict handling or serialized mutations as appropriate.
   For optimistic UI, keep rollback scoped to the mutation and reconcile with
   server truth; blindly restoring an old snapshot can undo a newer change.

See the [route watcher example](routing.md) for a client-side implementation.
For query libraries, use complete and stable keys (resource ID, filters,
identity/tenant where relevant). Preserve reactive inputs in the Vue adapter;
do not pass a one-time unwrapped value if the key should track it. Respect
the query's provided signal, invalidation and retry semantics for the installed
version. A cache hit must not leak another user's data.

Represent loading, refreshing, success/empty, error, partial/stale data and
mutation status according to the product. Use an explicit state machine
when it prevents impossible states. Keep errors actionable; avoid logging
sensitive payloads. Use [Testing](testing.md) for behavioral verification.
See [sources](sources.md) for Pinia and TanStack Query APIs.
