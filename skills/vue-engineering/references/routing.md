# Routing and navigation

Use Vue Router or the selected Nuxt routing convention rather than duplicating
navigation state in stores. Define route identity, parameters, query filters,
history semantics and authorization UX. Client navigation is not server
authorization; see [Security and accessibility](security-accessibility.md).

Watch the actual reactive route property when a route component is reused.
onMounted alone does not handle parameter changes. Consider route props
when the view need not know the router. Route params and query values
are external strings/arrays/undefined; parse and validate before use.
Canonicalize defaults only when it improves behavior; avoid redirect loops,
back-button surprises and unsafe external redirects.

## Client-side route reuse example

The following SFC setup excerpt assumes a required, single string user ID
and an imported loadUser function that validates the response and accepts
an AbortSignal. It deliberately models a client-side view, not SSR prefetch.

```ts
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { loadUser, type User } from './api'

type State =
  | { status: 'idle' }
  | { status: 'invalid' }
  | { status: 'loading'; id: string }
  | { status: 'success'; id: string; user: User }
  | { status: 'error'; id: string; error: unknown }

const route = useRoute()
const state = ref<State>({ status: 'idle' })

watch(() => route.params.id, async (id, _previous, onCleanup) => {
  if (typeof id !== 'string' || id === '') {
    state.value = { status: 'invalid' }
    return
  }
  const controller = new AbortController()
  let active = true
  onCleanup(() => {
    active = false
    controller.abort()
  })

  const current = () => active && route.params.id === id
  state.value = { status: 'loading', id }
  try {
    const user = await loadUser(id, controller.signal)
    if (current()) state.value = { status: 'success', id, user }
  } catch (error: unknown) {
    if (current()) state.value = { status: 'error', id, error }
  }
}, { immediate: true })
```

The cleanup invalidates authority even if transport ignores abort. There is
no finally block that can overwrite another owner's loading state. Handle
the declared UI states in the template. If more than the ID determines the
resource, include those inputs in the key/authority check. Test A-to-B,
reverse completion, invalid parameters, errors and disposal using the
[async ownership rules](state-data.md). Use framework-supported data
prefetch for SSR.

## Navigation and lifecycle

- Distinguish guard return results, navigation failures and thrown errors
  according to the installed Router version. Prefer returning decisions
  over mixing legacy next calls with return values.
- Use route-level dynamic imports where useful; do not substitute an async
  component wrapper for a route component import without understanding router
  semantics.
- Treat scroll, focus, unsaved changes, nested routes, KeepAlive and browser
  back/forward as observable behavior. A route remount key may be useful when
  identity really requires it, not as a blanket way to avoid state ownership.
- Route metadata can support navigation UX; never use it as the only access
  control. Verify redirect targets before use. Test the allowed navigation
  and denied/invalid cases, and handle rejected guards without indefinite
  loading.

Use [SSR and Nuxt](ssr-nuxt.md) for middleware/prefetch under SSR and
[sources](sources.md) for Router version-dependent APIs.
