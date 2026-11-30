# Performance investigation

## Contents

- [Define the user operation](#define-the-user-operation)
- [Establish a comparable baseline](#establish-a-comparable-baseline)
- [Investigate the expensive boundary](#investigate-the-expensive-boundary)
- [Reduce update work deliberately](#reduce-update-work-deliberately)
- [Preserve shallow and identity semantics](#preserve-shallow-and-identity-semantics)
- [Account for cached and retained work](#account-for-cached-and-retained-work)
- [Evaluate Vapor Mode by version and workload](#evaluate-vapor-mode-by-version-and-workload)
- [Report the result](#report-the-result)
- [Primary sources](#primary-sources)

Choose rendering and data architecture early. Apply local optimizations after
identifying a bottleneck. Preserve state ownership, freshness and observable behavior.
Use the measurement process below as this skill's policy; derive targets from the
product rather than declaring a universal timing budget.

## Define the user operation

| Concern | Example operation | Evidence to collect |
|---|---|---|
| Initial load | Open an uncached product URL | Request waterfall, delivered bytes, content/render timing |
| Navigation | Open a route already visited | Data/cache decisions, code loading, transition duration |
| Update | Type into a large filtered list | Main-thread work, Vue updates, layout/paint cost |
| Memory/lifecycle | Open and close an editor repeatedly | Retained resources and ownership after disposal |
| Data work | Refresh several related panels | Duplicate requests, avoidable waterfalls, invalidation behavior |

Name what starts and ends the measurement. Separate data fetching, computation,
rendering and painting; timing an async function need not measure visible completion.
Use browser performance tools, Vue markers or explicit performance marks as needed.

## Establish a comparable baseline

Record the build mode, relevant versions, dataset, browser/device and network setup.
Use production builds for user-facing performance claims; development overhead can
change the result. State whether browser, application and server caches are warm.
Keep inputs and conditions comparable before and after a change. Repeat measurements
enough to distinguish the effect from noise; report variation rather than one best run.
Do not infer a universal improvement from a tiny synthetic benchmark.

## Investigate the expensive boundary

1. Reproduce the slow interaction with representative data.
2. Trace where time or memory accumulates; distinguish network, JS and rendering.
3. Form a specific hypothesis and change one relevant mechanism.
4. Rerun the same scenario and inspect correctness as well as cost.
5. Keep the change only when the result supports its complexity and tradeoffs.

For load-sensitive content, consider SSR, SSG or server-rendered HTML with Vue
enhancements. A rich private application may reasonably remain an SPA.
Inspect real bundle output when adding dependencies. Use route or feature loading
boundaries where they reduce initial work; avoid producing request waterfalls by
splitting every small module. For Vue Router route components, use the documented
dynamic-import route mechanism rather than automatically wrapping them in
`defineAsyncComponent`.

## Reduce update work deliberately

- Derive repeated expensive values with appropriate computed state.
- Pass relevant, stable inputs to expensive children; avoid broad invalidation.
- Keep list identity stable when items reorder or contain local state.
- For large lists, assess virtualization together with keyboard focus, selection,
  variable row sizes, scrolling and accessibility requirements.
- Remove component layers in hot paths only after measuring their cost and
  accounting for the clarity or reuse they provide.
- Consider `v-once` only for content whose future changes may safely be ignored.
  Use `v-memo` only with dependencies sufficient to preserve all visible behavior.
- Treat `KeepAlive` as a caching/lifecycle decision, including retained memory,
  activation behavior and external work while a view is deactivated.

Do not copy React-specific memoization advice onto Vue without analyzing its
dependency tracking. Do not replace every `ref` or `reactive` as an optimization.

### Preserve computed stability

In Vue 3.4+, a change to a computed's dependencies does not by itself
rerun an effect that depends only on the computed value when that value
remains unchanged. An effect that also tracks other sources (including
reactive properties of a returned object) can still rerun. Returning a fresh object on every recomputation can
defeat that stability even when its fields are equivalent. Prefer stable
primitive results or an explicitly justified identity contract. If using the
previous computed value for stable object reuse, evaluate all dependencies
before comparing and returning the previous value. Do not introduce deep
comparison or mutate the previous result as a universal optimization.
Measure the actual downstream work and preserve the behavior consumers
expect from changes in identity.

## Preserve shallow and identity semantics

Use `shallowRef` for root-level tracking, such as a large immutable snapshot or
an external state object. It preserves the inner value as-is: mutations to
non-reactive nested data do not trigger updates, while already-reactive objects
retain their own tracking. Use the chosen replacement/notification contract;
wrapping a proxy in `shallowRef` does not make it non-reactive.
Use `markRaw` only when preserving a non-proxied object is deliberate. Consider
raw/proxy identity before using objects as keys or comparing references.
Do not prescribe deep cloning or deep comparison across the whole application.

## Account for cached and retained work

Check cache keys, invalidation, tenant/account scope, logout and memory bounds.
Keep authoritative server data distinct from an intentionally editable draft.
Deduplicate, parallelize or prefetch only where dependencies and resource costs
permit it. Decide whether abandoned work should finish for cache reuse or cancel.
Check subscriptions, timers, observers and pending operations after navigation
and disposal. A faster happy path must not introduce stale writes or cross-user data.

## Evaluate Vapor Mode by version and workload

The Vue 3.6 release series includes a redesigned reactivity core and Vapor Mode,
an alternative compiler/runtime rendering path. Check the exact release's
status, supported SFC features, VDOM interoperation, built-ins, SSR/hydration,
and third-party library and tooling compatibility using
[version gates](sources.md#version-sensitive-vue-features).

A successful small demo does not establish production readiness. Do not adopt
a prerelease or private compiler/runtime API by default. When experimental
adoption is explicitly allowed, isolate a representative slice and keep a
fallback. Compare equivalent workloads, correctness, bundle/runtime cost,
initial rendering, updates and retained memory. Avoid universal speedup claims.

## Report the result

State the scenario, baseline, change, comparable result and correctness checks.
Explain limits such as synthetic data or untested devices. If measurement is
unavailable, label the recommendation as a hypothesis and provide its verification
step; do not invent a speedup. Stop broadening benchmarks once the remaining risk
is resolved or the project's performance gate is satisfied.

## Primary sources

See the [central source index](sources.md#primary-source-map) and
[additional references](sources.md#additional-references).
