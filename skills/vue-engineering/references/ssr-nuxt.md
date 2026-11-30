# SSR, hydration, and Nuxt

## Contents

- [Choose the rendering model deliberately](#choose-the-rendering-model-deliberately)
- [Map execution environments](#map-execution-environments)
- [Isolate request-owned state](#isolate-request-owned-state)
- [Make hydration reproducible](#make-hydration-reproducible)
- [Adapt to Nuxt conventions](#adapt-to-nuxt-conventions)
- [Verify both execution paths](#verify-both-execution-paths)
- [Primary sources](#primary-sources)


## Choose the rendering model deliberately

Establish whether the product needs browser rendering, server rendering, prerendering,
or a route-specific combination. Consider content discovery, initial content latency,
interactivity, hosting constraints, personalization, and the cost of server work.
Do not add SSR because it is assumed to improve every application.
Prefer a suitable existing framework integration over a new custom SSR infrastructure.
Treat rendering mode as separate from business-module organization.

## Map execution environments

Identify code that runs on the server, in the browser, or in both environments.
Review module initialization as well as component setup and event handlers.
Keep browser-only globals and browser-only imports out of server execution paths.
Move DOM setup to a supported client lifecycle; use a client-only component when appropriate.
Check whether a dynamically imported package still performs browser work at import time.
Keep server credentials and server-only implementations outside the client dependency graph.
Do not infer that a file is server-only from its name without checking framework conventions.

### Bind effects to the correct lifetime

Do not start intervals, observers, or long-lived subscriptions during universal setup
when their only teardown is a client unmount hook.
Remember that `onMounted` and `onUnmounted` do not run during server rendering.
Use request/framework cleanup or `try/finally` for resources actually required by server work.
Register teardown before asynchronous work can outlive its owner.
Use supported server-prefetch mechanisms for server data loading.
Recognize `onServerPrefetch` as a server lifecycle API; do not claim that no hooks run on the server.
Account for aborted requests and rendering failures when releasing resources.
Do not use disabled SSR reactivity as evidence that arbitrary setup side effects are harmless.

## Isolate request-owned state

Create a fresh application, router, stores, and user-specific query/cache context per SSR request.
Pass the correct application/Pinia instance to code running outside component setup.
Keep authenticated users, request cookies, authorization headers, and request-specific clients
out of mutable process-level singleton state.
Check closure capture and mutable HTTP defaults as well as exported reactive objects.
Avoid changing a shared client's authentication header before an awaited request.
Prefer request-local options or an explicitly request-owned configured client.

Allow immutable configuration and stateless services to be shared when safe.
For a deliberate cross-request cache, specify the scope of its data and its freshness policy.
Include all relevant tenant/principal differences, or cache only appropriately public results.
Do not assume adding a user ID to a cache key replaces authorization checks.
Ensure shared HTML caches do not serve personalized responses to another identity.
Treat serialization, logs, and error pages as possible output paths for request-owned data.

In Nuxt, prefer its request-scoped `useState` or a correctly installed store
for shared application state that must survive hydration; do not export a
mutable module-level ref containing request data. Resolve state keys within
the intended application and keep their value contracts consistent.
Account for payload serialization and client-side retention; `useState`
does not reset private state merely because the user logs out. Use the
session transition rules in [state and data](state-data.md#change-the-authorization-context-safely).

## Make hydration reproducible

Establish the initial state used by both the server render and client hydration.
Restore serialized state before consumers depend on it according to framework ordering.
Investigate mismatches through the actual HTML and initial data, not warnings alone.
Check invalid element nesting, random values, time/locale differences, and client-only storage.
Use deterministic or serialized inputs for values that must agree.
Defer browser-dependent presentation when its value is unavailable on the server.
Use SSR-compatible identity utilities where available; avoid independent random IDs for linked controls.
Vue 3.5+ `useId` provides stable SSR/client IDs unique within an application,
not necessarily across independently mounted apps. For multiple Vue apps or
widgets in the same document, configure distinct `app.config.idPrefix` values
and keep each app's prefix consistent between server and client.
Do not suppress a mismatch to hide a fixable ownership or rendering defect.
Use version-supported mismatch allowances only for understood, intentional differences.
Check that the UI remains usable while client-only content or delayed hydration is pending.

### Keep localization consistent across execution paths

When localization affects SSR, resolve locale, time zone and formatting
inputs consistently for server rendering and initial hydration. Do not read
browser-only preferences on the server or infer that server defaults match
the user. Include locale in cache/request identity when it changes the
response. For localized interfaces, test translated labels, formatting,
and direction-aware layout when RTL is supported.

### Include teleported content when server rendering is required

For custom Vue SSR, include the renderer's `teleports` markup in the appropriate
dedicated target containers, preserving its hydration markers. An enabled Teleport's
children are outside the main rendered string; a disabled Teleport's children render
inline. Inspect its actual server-rendered state before treating missing target
content as a defect.
Avoid using `body` as the target for content that must hydrate with other server HTML.
In Nuxt, use its configured SSR Teleport container (`#teleports` by default).
Check the installed version, `app.teleportId`, the resolved `app.teleportAttrs.id`,
and any renderer customizations before classifying a target as unsupported.
For targets outside that integration, use client-only rendering when their content
need not appear in the initial HTML; otherwise establish the required server and
hydration integration. Verify the final HTML, not only client navigation.

### Serialize for the actual destination

Use the framework's safe state serializer and hydration mechanism when available.
Do not interpolate raw `JSON.stringify` output containing untrusted values
into an HTML script element, including non-executable JSON payload scripts:
the HTML parser recognizes a closing script tag regardless of the script's
type. Use the serializer/escaping required by the actual embedding context.
Distinguish JavaScript/HTML escaping from runtime shape validation.
Expose only state the browser is allowed to receive; filtering the rendered text is insufficient.
Check supported serialization of dates, maps, custom classes, undefined values, and errors.
Keep payloads bounded and avoid accidentally serializing service objects or whole stores with secrets.
Test a user-controlled string containing HTML/script delimiters through the real response path.

## Adapt to Nuxt conventions

Read the installed Nuxt major version and its project configuration before changing structure.
Use the framework's application/server directories, routing, plugins, middleware, and auto-import rules.
Adapt domain boundaries to those conventions rather than relocating files blindly.
Distinguish a business module, a Nuxt module that extends the framework, and a Nuxt layer.
Use layers when sharing or composing application parts improves the intended boundary.
Review override order and auto-registration when multiple layers define the same resource.
Keep server-only imports out of auto-imported client utilities and shared barrel files.
Avoid collisions or hidden coupling introduced by broad auto-import scopes.

### Choose the data primitive by its contract

| Need | Consider | Check |
|---|---|---|
| Initial URL-based server/client data | `useFetch` | Reactive inputs, cache identity, payload transfer. |
| Initial data from a custom async operation | `useAsyncData` | Stable key, supported handler and option semantics. |
| An explicit browser event or standalone request | `$fetch` | Error handling and the operation's owner. |
| Existing query-cache integration | Its SSR adapter | Per-request client, dehydration, hydration, freshness. |

Use Nuxt data composables when their payload transfer should prevent duplicate hydration requests.
Do not assume a bare `$fetch` in universal setup transfers its result to the browser.
Do not require a second query library merely because the application uses Vue.
Keep `useAsyncData` handlers focused on data; do not use repeated render-time fetching as a mutation trigger.
Check the installed version's keys, shared options, deduplication, cancellation, and null-result behavior.
Calls using the same `useAsyncData` key share reactive results and status;
they are not independent fetch instances. Keep their handler, transformation,
projection, default, cache and reactivity options consistent as documented
for that release. Use distinct keys when data identity or response shape
differs. Check automatic `useFetch` keys against the actual identity of the
request rather than assuming they include every authorization or projection input.

Treat absent data and unstarted loading separately. In particular,
`server: false` can leave data unavailable during client setup until hydration
finishes, even if the caller awaits the composable. Preserve the supported
Nuxt setup context and thenable contract in custom data composables; follow
the installed version's official wrapper/factory recipe instead of treating
`useFetch` as an ordinary asynchronous HTTP function. Do not copy a newer
factory API into an older Nuxt installation without checking its availability.
Avoid broad promises such as “this call always runs exactly once.”
Choose blocking or lazy loading according to the page's navigation and pending-state contract.
Distinguish initial pending state from background refresh where the UI needs both.

### Preserve credentials and error boundaries

Use the documented request-aware mechanism when server fetching needs incoming cookies or headers.
In Nuxt, `useRequestFetch` can forward incoming cookies and authorization
headers even to an absolute URL or another base origin. It is not a
destination allowlist. Use it only for explicitly trusted resolved targets;
for third-party APIs prefer a deliberately configured transport with only
the headers that destination needs. Relative internal `useFetch` commonly
uses request-aware fetching on the server; verify the installed version and
custom fetch configuration. Do not assume the same forwarding behavior for
bare `$fetch` or every absolute `useFetch` URL.
Forward only appropriate headers to the intended destination; do not copy all headers to arbitrary origins.
For credential-bearing SSR fetches, follow the
[redirect policy](security-accessibility.md#constrain-credential-bearing-redirects).
Check the installed `$fetch`/ofetch, Fetch or custom server client's redirect
behavior and option forwarding; an allowed base URL is not sufficient. Do not
assume the server transport has a browser's CORS or cookie protections.
Avoid sharing request credentials through cached or globally configured transport state.
Check response cookies separately from incoming credentials. Nuxt data fetching does
not automatically relay an internal SSR response's `Set-Cookie` to the browser.
When session renewal or deletion depends on that response, explicitly propagate the
required cookies from a trusted endpoint through the outgoing server response unless
the integration already does so. Preserve separate `Set-Cookie` fields, including
unrelated cookies already attached to the outgoing response. Use a server-supported
API for individual values (for example, `Headers.getSetCookie()` where available)
and an append operation or a complete correctly merged list. Assigning a response
header can replace its existing values; do not split a combined cookie header on
commas because attributes such as `Expires` contain commas. Apply the application's
cookie domain/path and security policy; do not blindly relay arbitrary upstream cookies. Verify the outgoing response and the subsequent browser request.
Handle unauthenticated, forbidden, missing, and failed responses at the correct product boundary.
Preserve safe user-facing errors while keeping secrets and internal details out of payloads.
Treat route middleware as navigation behavior; enforce protected operations on the server.

Respect Nuxt's supported asynchronous rendering integration.
Remember that Vue currently documents Suspense as experimental and without its own error handling.
Use the framework's documented error handling or appropriate parent capture for async failures.
Do not bolt a competing generic Suspense/error mechanism onto a working framework flow.

## Verify both execution paths

Check a direct request, hydration, refresh, and client navigation for the same screen.
Run concurrent requests with distinct identities and inspect HTML and serialized state for isolation.
Exercise server fetch failure, client refresh failure, redirects, cancellation, and expired authentication.
Verify no duplicate mutation is caused by rendering or hydration.
Check headers and cache policy on personalized responses, not only the rendered component.
Compare visible data and permitted actions between server-first and client navigation paths.

## Primary sources

See the [central source index](sources.md#primary-source-map) and
[additional references](sources.md#additional-references).
