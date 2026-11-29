# Performance and resource efficiency

Choose a user-visible workload and a representative environment before
optimizing. Separate initial network/server cost, JavaScript transfer,
parse/execute, hydration, rendering updates, event responsiveness, layout,
and memory. Measure with a production build; development mode and synthetic
microbenchmarks may misrepresent the production bottleneck.

## Measure

Identify the user flow, input data size, device/network class, concurrency,
cold/warm cache and relevant percentile. Inspect traces and allocation
profiles, not just a single elapsed time. Useful metrics can include
LCP, INP, CLS, TTFB, hydration time, frame times, DOM count and heap growth.
For SSR distinguish server compute, backend latency and caching.
Keep the baseline, changed implementation, test scenario and measurement
method comparable. Verify equivalent behavior, including rare paths.

## Optimize the responsible boundary

- Split route or component code at meaningful boundaries; inspect the
  production bundle and duplicate dependencies. Avoid excessive small
  chunks or waterfalls. Lazy loading and prefetch trade initial cost
  against later interaction.
- Use computed for pure derivation, stable keys for identity, stable
  props where beneficial, and virtualize truly large lists when needed.
  Preserve keyboard navigation, focus, accessibility and scroll semantics
  when virtualizing. Optimize algorithmic work before micro-optimizing Vue.
- For large immutable external datasets, shallowRef/shallowReactive can
  avoid unnecessary deep tracking if replacement semantics are explicit.
  markRaw is appropriate for objects intentionally outside proxy tracking.
  These choices change what updates are observed; do not use them blindly.
- Avoid broad deep watchers on high-volume data where a narrow dependency
  suffices. Avoid repeated expensive work on every interaction. Keep
  identity, ordering, cleanup and cancellation correct when batching,
  caching or debouncing.
- Use browser performance tooling to find long tasks, forced layout and
  layout thrashing. Batch reads and writes when beneficial, choose
  appropriate animation techniques and honor reduced-motion preferences.
- Check memory after repeated navigation, mount/unmount and interactions.
  Look for retained listeners, DOM nodes, timers, observers, subscriptions
  and caches whose lifetime exceeds their owner. Test controls before
  declaring a retained object a leak.

## Vue 3.6 and Vapor Mode

Vue's 3.6 release series introduced an alternative compiler/runtime mode
for direct DOM updates and a substantial reactivity-core change. The exact
status, supported SFC syntax, interoperation with VDOM components, built-ins,
SSR/hydration and tooling depend on the release. See the
[version gates](sources.md).

Do not assume an application or library is compatible because a blog calls
Vapor stable or because a simple demo works. Verify stable release status,
compiler/runtime compatibility, third-party components and SSR behavior.
For experimental adoption isolate a representative slice, retain a fallback,
and measure correctness, bundle cost, update/initial performance and memory
against the normal rendering mode. Do not require a prerelease or internal
runtime API for production code without explicit acceptance.

An optimization is successful only if the relevant measured target improves
without unacceptable semantic, accessibility, security or maintainability
regression. Report uncertainty and unmeasured paths. See [Testing](testing.md).
