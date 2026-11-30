# Routes and navigation

## Contents

- [Inspect the routing contract](#inspect-the-routing-contract)
- [Reused components and reactive input](#reused-components-and-reactive-input)
- [URL state](#url-state)
- [Data loading](#data-loading)
- [Guards and authentication](#guards-and-authentication)
- [User-visible navigation behavior](#user-visible-navigation-behavior)
- [Primary sources](#primary-sources)

## Inspect the routing contract

Identify Vue Router/Nuxt version, history mode, route configuration, data-loading
strategy, and deployment base. Reuse project conventions for typed/named routes.
Do not install a file-routing plugin or adopt an experimental loader merely
because current documentation shows it.

Treat routes as application contracts: valid inputs, canonical URL, navigation
effects, loading/error/empty states, redirects, and back/forward behavior.
For history-mode deployments, verify direct entry/refresh handling at the host
when deployment is part of the task; preserve real asset/API errors.

## Reused components and reactive input

Do not assume a parameter change remounts the page. React to the relevant
`route.params` or `route.query` fields, or use the appropriate update guard.
Prefer specific dependencies over watching the entire route object.
Per-route `beforeEnter` is not a general notification for every params/query
change within the same route.

Parse and validate route inputs before using them as domain values.
A TypeScript cast does not turn a string/array/null into a valid ID or page.
Choose a documented response to invalid input: reject, redirect to a canonical
URL, show not-found, or use a justified default.

Use named routes and params where suitable; let the router encode params.
Vue Router ignores `params` when a `path` is supplied; use a named route or
construct and encode the complete path deliberately. Do not interpolate
untrusted values into arbitrary paths or open redirects.

## URL state

Put shareable filters, sort order, and pagination in the URL when the product
expects reload, bookmarks, or back/forward navigation to restore them.
Keep sensitive or unsuitable values out of the URL.

Choose one authoritative representation and normalize conversions. Do not create
two watchers that endlessly synchronize a store and query parameters. Preserve
unrelated query keys when updating a subset; compare canonical state to avoid
redundant navigation.

Choose `push` for a meaningful history entry and `replace` for edits that should
not flood history, according to the UX. Do not apply one globally to every filter.
Debounce appropriate input while preserving immediate feedback and error states.

## Data loading

Choose loading before or after navigation according to desired behavior.
Either can be valid. Before-navigation loading may need a global progress signal;
after-navigation loading needs a useful page loading state.

Keep one owner for route data. Reuse query keys/cache or framework data loaders
when present instead of fetching independently in a guard, component, and store.
Track changed parameters and apply the [async write-authority rules](state-data.md#prevent-stale-writes).
Keep initial loading, background refresh, empty success, and failure distinct
when users need that distinction.

In Nuxt, use the framework's own `useRoute` (normally auto-imported or from
`#app`) rather than importing the identically named Vue Router composable
directly: their update timing differs during page navigation. In route
middleware, use the provided destination/source arguments instead of calling
a composable that assumes a current component route. URL fragments are not
sent in an HTTP request; do not make server-rendered output depend on the
fragment in `route.fullPath` unless the client/server difference is handled
deliberately.

In Nuxt, use its data-fetching and hydration contracts; consult
[SSR and Nuxt](ssr-nuxt.md). For state/cache semantics, consult
[state and data](state-data.md).

### Reused-route example

The following client-side example assumes a required single string ID and a
project loader that validates its response and accepts an AbortSignal. Its
reactive route and loader inputs make the contract explicit and allow testing
without installing a router. In component setup use
`const state = useRouteUser(useRoute(), loadUser)`, with the project's actual
user projection. The same watcher can be kept inline for one page.
Apply [the async ownership rules](state-data.md#prevent-stale-writes).

```ts
import { getCurrentScope, shallowReadonly, shallowRef, watch } from 'vue'

type User = { readonly id: string; readonly name: string }
type State =
  | { readonly status: 'invalid' }
  | { readonly status: 'loading'; readonly id: string }
  | { readonly status: 'success'; readonly id: string; readonly user: User }
  | { readonly status: 'error'; readonly id: string; readonly error: unknown }

export function useRouteUser(
  route: { readonly params: { readonly id?: unknown } },
  loadUser: (id: string, signal: AbortSignal) => Promise<User>,
) {
  const owner = getCurrentScope()
  if (!owner?.active) throw new Error('An active setup/effect scope is required')
  const state = shallowRef<State>({ status: 'invalid' })

  watch(() => route.params.id, async (id, _previous, onCleanup) => {
    // Aborting the previous run can synchronously stop its owning scope.
    if (!owner.active) return
    if (typeof id !== 'string' || id === '') {
      state.value = { status: 'invalid' }
      return
    }
    const controller = new AbortController()
    let active = true
    onCleanup(() => { active = false; controller.abort() })
    const canCommit = () => owner.active && active && route.params.id === id
    state.value = { status: 'loading', id }
    // A synchronous subscriber may have stopped the scope or changed the ID.
    if (!canCommit()) return
    try {
      const user = await loadUser(id, controller.signal)
      if (canCommit()) state.value = { status: 'success', id, user }
    } catch (error: unknown) {
      if (canCommit()) state.value = { status: 'error', id, error }
    }
  }, { immediate: true })

  return shallowReadonly(state)
}
```

Create the watcher synchronously in an active component/effect scope. Scope
stopping cancels the owned work and prevents subsequent writes, including when
an abort handler stops the scope during replacement. This component-scoped
example retains the last snapshot after disposal; it is not a standalone loader
with an explicit stop/reset API. The readonly view does not deep-freeze payloads;
use immutable snapshots or a separately documented draft contract.
No request is made for an invalid ID. A discriminated state removes the need
for a separate loading flag or finally block. If other inputs shape the
response, include them in the request identity. This is batched replacement
by key, not atomic synchronous invalidation or a server loader. Test reused
routes, reverse completion order, invalid parameters and disposal; for SSR use
the framework's prefetch mechanism.

## Guards and authentication

Prefer returning a destination, `false`, or normal continuation according to the
installed API. For existing callback-style guards, check every completion path;
do not mix conventions in a way that completes navigation more than once.

Account for session initialization before deciding whether the user is signed
in. Handle authentication failure and lack of permission distinctly where needed.
Prevent redirect loops, including login and error routes.

Validate any return URL from query/storage against the application's accepted
destinations. Recompute permission-sensitive UI after identity/tenant changes.
Treat client guards as UX; require server authorization for protected operations.

Avoid a reusable HTTP client importing a singleton router solely to handle all
401s. Locate session recovery/navigation policy in application composition or
inject an appropriate callback when the dependency boundary needs separation.
Do not label every interceptor use a cycle without tracing the imports.

## User-visible navigation behavior

Protect unsaved work when the product requires it. Define save/cancel/leave
behavior without relying on a component being destroyed for every transition.
Handle navigation failures as needed; do not report a successful transition
before the router confirms it. Vue Router 4's `router.push` can resolve with a
navigation failure (for example, an aborted or duplicated navigation), not
only reject. Inspect the returned result with the version-supported
`isNavigationFailure` API where the caller needs to distinguish outcomes;
handle thrown errors separately. A successful redirect may also reach a
different final route than requested. Check the actual destination before
performing a destination-dependent action.

Restore or move focus appropriately, update relevant titles, and distinguish
scroll restoration from arbitrary scroll-to-top behavior. Preserve browser
back/forward behavior. Test direct entry, parameter changes, refresh, and one
denied or failed navigation for substantial routing changes.

## Primary sources

See the [central source index](sources.md#primary-source-map) and
[additional references](sources.md#additional-references).
