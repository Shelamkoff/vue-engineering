# Incremental migration and upgrades

Start with the resolved versions of Vue, compiler, router, Pinia, Nuxt,
Vite, test tooling and TypeScript. Inspect the current code, build and
supported environment; choose the smallest safe migration unit.
Use official migration guides and release notes indexed in [sources](sources.md).

## Options API and JavaScript

Options API is supported in Vue 3. Prefer Composition API for new
TypeScript-heavy code where it simplifies reuse, but do not rewrite
a correct Options API component just because it uses that form.
Characterize behavior with tests first. Migrate one component or cohesive
feature at a time, preserving props, emits, slots, refs, lifecycle,
watch timing, public APIs and route/cache behavior.

For JS-to-TS work, start at meaningful data and component boundaries.
Introduce runtime checks for external data, use inference, and migrate
strictness deliberately. Do not hide unresolved errors with pervasive any,
unsafe casts, or broad compiler suppressions. Maintain compatibility
with mixed JS/TS where needed until migration is complete.
Read [TypeScript](typescript.md) and [Components](components-composables.md).

## Framework and dependency upgrades

Check peer/version constraints, migration notes and support matrices.
For Vue 2-to-3 or router/Nuxt major upgrades, inventory breaking APIs,
rendering/hydration differences, plugins, state and test integrations.
Separate framework changes from unrelated architectural refactors to make
regressions attributable. Use adapters or temporary compatibility mechanisms
only when they have a removal plan and are supported by target versions.

Run before/after type checks, production builds, representative UI and
server integration tests. Review public package exports and consumers.
Treat prerelease, experimental and internal APIs as opt-in; do not
force an upgrade to gain a single new syntax feature. If a feature
is unavailable, use a documented equivalent or stay on the old contract.
See [Testing](testing.md) and [Performance](performance.md).
