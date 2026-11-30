---
name: vue-engineering
description: >-
  Design, implement, review, debug, and refactor Vue 3 and TypeScript applications
  and component libraries: .vue SFCs, script setup, Composition API, composables,
  defineProps, defineEmits, defineModel, Pinia, TanStack Query, Vue Router,
  Nuxt/SSR, Vite, vue-tsc, Vitest, Vue Test Utils, performance, security,
  accessibility, and module architecture (Feature-Sliced Design, FSD, domain
  modules, vertical slices, Clean Architecture). Use whenever a task concerns
  a Vue or Nuxt codebase or a new Vue project, even without an explicit skill
  invocation: architecture selection, implementation plans, small bug fixes,
  reviews, and incremental Options API or JavaScript migrations. Not for unrelated backend or infrastructure work, translation, or visual
  critique alone, even inside a Vue repository.
license: MIT
---

# Vue Engineering

Deliver observable behavior with clear contracts, appropriate state ownership,
and the smallest architecture that supports the actual product.
Prefer Vue 3, TypeScript strict mode, Composition API, and
`<script setup lang="ts">` for new application code. Preserve justified existing
conventions and the user's requested scope.

## Classify the work

Identify application, embedded widget, Nuxt application, or published component
library before choosing tools or boundaries. Distinguish design, implementation,
bug fix, audit, migration, and performance work; deliver the requested phase.
Do not turn a small correction into a framework or directory migration.

For a new project or an architecture proposal without existing code, start with
[new-project design](references/project-design.md). Work from product requirements
and constraints; distinguish facts, assumptions, and unresolved decisions.
Keep design-only work at the proposal stage. When implementation is requested,
continue into the appropriate implementation workflow without adding an approval gate.

Treat correctness requirements, ecosystem guidance, and this skill's defaults
as different categories. Use a default to resolve an open choice, not to label
valid alternative code defective. Reconcile overlapping guidance against the
actual versions, project constraints, and explicit user decisions.

## Workflow

### 1. Establish the project context

- For existing code, read local instructions, package manifests, lockfile, scripts, tsconfig,
  relevant implementation, callers, and tests.
- For a new project, identify the intended users, core scenarios, backend,
  hosting, rendering needs, team constraints, and relevant quality requirements.
  Propose a compatible toolchain; label versions and checks not yet verified.
- Identify Vue runtime/compiler, TypeScript, language tools/`vue-tsc`, bundler,
  router, state libraries, test runner, and relevant browser/runtime targets.
- Read the installed configuration before copying current documentation syntax.
  Verify version-sensitive APIs in primary sources; do not equate an RFC,
  prerelease, or experimental feature with the supported production baseline.
- Identify rendering mode, lifecycle scope, trust boundaries, and compatibility
  obligations. In a library, inspect the consuming application's supported range.
- Reuse suitable project tools. Justify a new dependency by a concrete need,
  maintenance cost, bundle impact, and compatibility.

### 2. Define the behavior and boundary

Write a brief contract for substantial work: inputs, visible outputs/events,
state owner, effects, error/absence/loading states, and resource lifetime.
Include cancellation, concurrent operations, SSR isolation, or compatibility
only when relevant. For a small fix, a concrete example can suffice.

For each new module, component, composable, store, interface, or adapter, name its
consumer and purpose. Evaluate an independent interface separately from an
orchestration role; a concrete function can coordinate a use case. Prefer cohesive functions and composition; add a separate
interface when it protects a useful boundary. Preserve identity, mutability,
freshness, and sharing semantics that consumers rely on.

For a growing application, prefer colocating code by domain or user capability.
Keep a small public API and explicit dependency directions. Retain a suitable
existing technical layout, FSD, or Nuxt convention. Read
[architecture](references/architecture.md) for boundary decisions or migrations.

### 3. Choose the state and data flow

Identify local UI state, URL state, shared client state, server data/cache, and
derived values. Give each meaningful value an authoritative owner.
Use props/events for ordinary component communication; use context, stores,
or query caches when their scope and semantics justify them.

Keep independent business rules in ordinary TypeScript when Vue is unnecessary.
Use composables for reactive behavior and effect ownership; extraction can
improve organization even with one caller. Avoid copying cached server data into
another store without a distinct contract, such as an editable draft.

### 4. Establish the verification case

For an observable bug, reproduce it with a focused regression test before
changing behavior when feasible. For substantial new logic, use a short TDD
cycle when practical: failing behavior test, sufficient implementation, refactor.
If execution is blocked, record the exact unverified behavior and still perform
useful static checks. Do not claim a test ran because its code was written.

Verify public behavior rather than private refs, incidental component splits,
or arbitrary file counts. Include a legitimate-use control when a suspected
defect could be an intentional contract. Do not add tests solely to mirror
implementation or enforce a cosmetic edit.

### 5. Implement with explicit ownership

- Preserve reactive sources across function boundaries. Distinguish refs,
  getters, reactive objects, and snapshots.
- Derive values with pure computed getters where appropriate; put effects in
  actions, watchers, or lifecycle code according to their actual trigger.
- Define component props, events, models, slots, and exposed methods as contracts.
  Avoid accidental nested prop mutation and undeclared ownership of parent data.
- Assign an owner to subscriptions, requests, observers, timers, and effects.
  Use the [async ownership rules](references/state-data.md#prevent-stale-writes).
- Keep external data validation separate from TypeScript annotations.
  Do not silence a contract defect with broad casts or suppression directives.
- For SSR, apply [request ownership and execution rules](references/ssr-nuxt.md).
- Keep semantic HTML, keyboard interaction, focus, and error feedback part of
  the feature's behavior.

### 6. Verify and report

Run the project's relevant typecheck, lint, behavior tests, and production build
scripts. A Vite build alone is not a typecheck; include SFC/template checking.
Scale checks to the changed contract and remaining risk. For browser-dependent
behavior such as native focus, layout, or platform events, use a real-browser
check; for package changes, inspect a consumer
of the packed artifact; for optimizations, compare equivalent workloads.

Report what changed, why the boundary is appropriate, executed checks, and
material limitations. For audits, distinguish confirmed defects, plausible
risks, contract gaps, and optional improvements. Support a finding with a path
from an allowed input/action to an observable violation. A search hit is a lead.
Stop expanding checks once the relevant risks and required gates are resolved.

## Audit report format

For a substantial audit, order findings by impact. For each finding give:

- Severity and confidence; exact file/symbol and the violated contract.
- Observable consequence, triggering scenario, and evidence or reproduction.
- Smallest coherent correction, regression test, and compatibility impact.

Separate confirmed defects from risks, contract gaps, and optional improvements.
Record rejected false positives, executed commands/results, and checks not run.
Use a concise result for small tasks; do not require a report before implementing
an explicitly requested fix.

## Guardrails against common false positives

- Accept supported Options API and existing explicit `modelValue`/events.
  Do not migrate working code only for syntax uniformity.
- Accept both `const props = defineProps<...>()` and supported reactive props
  destructuring. Determine whether consumers need live input or a snapshot.
- Use `ref` normally; choose shallow APIs for their semantics or measured need.
  Do not assert that all primitive refs require `shallowRef`.
- Split components by responsibilities and useful boundaries, not fixed line,
  section, prop, or component counts. A page may own page-specific logic.
- Do not require Pinia, a query library, repositories, DDD classes, or all FSD
  layers for every feature. Do not forbid them when a real contract justifies them.
- Respect Pinia's own state registration contract; do not impose a blanket
  readonly/private-ref policy on Setup Stores.
- Do not prescribe a CSS framework, desktop-first/mobile-first strategy,
  universal scoped CSS, or a date library as a Vue correctness requirement.
- Do not call a deep import, shared reference, or type-only cycle a runtime bug
  without examining the promised boundary and observable consequence.
- Do not treat frontend route guards, TypeScript, or module privacy as server
  authorization or runtime validation.

## Load detailed guidance by task

Resolve reference paths relative to this skill's own directory, not the current
project's working directory. Read only the relevant references. For ordinary
Vue feature work, start with
components/composables; add the others when the changed boundary requires them.

| Task or risk | Reference |
|---|---|
| New project, requirements, architecture proposal, initial implementation plan | [New-project design](references/project-design.md) |
| Architecture selection, module API, FSD, clean boundaries, migration | [Architecture](references/architecture.md) |
| TS configuration, runtime boundaries, public and generic types | [TypeScript](references/typescript.md) |
| Reactivity, SFC contracts, effects, composables, cleanup | [Components and composables](references/components-composables.md) |
| State ownership, Pinia, query caching, forms, async writes | [State and data](references/state-data.md) |
| Route reuse, parameters, URL state, navigation, redirects | [Routing](references/routing.md) |
| Reproduction, TDD, behavior tests, browser and type tests | [Testing](references/testing.md) |
| Slow loading/updates, bundles, lists, measurements | [Performance](references/performance.md) |
| Trust boundaries, HTML/URL, sessions, keyboard, focus, forms | [Security and accessibility](references/security-accessibility.md) |
| Server execution, request isolation, hydration, Nuxt | [SSR and Nuxt](references/ssr-nuxt.md) |
| Published UI/composable packages, consumers, exports, CSS | [Component libraries](references/component-libraries.md) |
| Version-sensitive decisions, source conflicts, API maturity | [Sources and versions](references/sources.md) |
