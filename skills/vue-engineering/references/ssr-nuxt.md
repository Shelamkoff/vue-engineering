# Server-side rendering and Nuxt

This file owns request isolation and hydration rules. Use it for raw Vue SSR,
Nuxt and server-rendered component-library integration. Inspect the project's
Nuxt/Vue/Nitro versions, route rules and deployment adapter before using a
framework-specific API.

## Select the rendering and data strategy

SSR can improve initial content and SEO but adds server cost and hydration
work. Static generation suits content known at build time; client rendering
may suit private tools; hybrid rules can mix approaches by route.
Choose against product/deployment requirements, not a universal default.

In Nuxt, use the version's file conventions for routes, layouts, plugins,
middleware, server endpoints and runtime config. Place complex feature logic
behind those entry points. Use useAsyncData/useFetch or the installed
framework's supported prefetch mechanism for data needed in the initial
render. An ordinary $fetch call in setup may fetch again during hydration.
Ensure deterministic keys, supported serializable payloads, and consistent
options for shared keys. Do not place user-specific data under a cache key
shared across identities or leak server-only values into the client payload.

Distinguish a client navigation middleware from server-side request
authorization. Guard server endpoints independently. Read
[Security and accessibility](security-accessibility.md).

## Request isolation

Identify the lifetime of every stateful object: module/process, request,
application instance, user/tenant, component, or operation. In an SSR
process, module-level objects may outlive many requests.

- Create per-request app, router, Pinia and query/cache instances when the
  server integration requires them; use framework-provided context instead
  of global singleton state for current user, locale, tokens, request headers
  or mutable data.
- A shared immutable configuration or deliberately public, keyed server
  cache can be correct. Establish ownership, identity partitioning,
  freshness and eviction. Never use a singleton that retains a
  shorter-lived user's context.
- Resolve stores in the correct app/request context. Review store usage
  outside setup, plugin execution, asynchronous callbacks and workers.
- Serialize only permitted client state using the framework's safe serializer;
  avoid handcrafted interpolation into HTML. Runtime config marked public
  is delivered to the client. Server secrets must remain server-only.
- For user-specific server responses, explicitly consider cache-control,
  CDN keys and server route caches. Do not treat a per-request Pinia instance
  as evidence that HTTP caching is safe.

Verify isolation with two distinct identities, both sequential and
overlapping requests. Exercise the same process/cache, then inspect
rendered HTML, payload, headers, data and subsequent requests. Include
a legitimate public-sharing control. A shared module variable is a lead,
not by itself proof of a leak.

## Hydration and browser lifecycle

The first client render must match the server's intended output. Investigate
invalid HTML nesting, non-deterministic IDs, locale/time-zone formatting,
random values, browser-only state, inconsistent initial data and asynchronous
render order. Generate stable IDs with a supported mechanism (useId on
supported Vue versions), serialize initial state when appropriate, and
defer browser-only access to the correct client lifecycle.

Choose ClientOnly or an equivalent boundary for genuinely browser-only
widgets, with a meaningful SSR fallback. Do not hide ordinary hydration
defects behind client-only rendering or mismatch suppression. Test output
and post-hydration interaction. Use the installed framework's teleport,
async component, Suspense and KeepAlive guidance; these features have
distinct mounting and timing semantics.

Clean up subscriptions, observers, workers and other resources according
to the owner. Do not start indefinite browser effects during SSR. For
changing inputs and asynchronous writes apply [State and data](state-data.md).
Avoid copying request headers or cookies to arbitrary upstream origins;
forward only the credentials the trusted destination is allowed to receive.

For validation use [Testing](testing.md) and the official versioned docs
indexed in [sources](sources.md).
