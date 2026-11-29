---
name: vue-engineering
description: >-
  Design, implement, review, debug, and refactor Vue 3 + TypeScript code:
  .vue SFCs and <script setup>, Composition API, composables, defineProps,
  defineEmits, defineModel, Pinia, TanStack Query, Vue Router, Nuxt/SSR,
  Vite, Vitest/Vue Test Utils, vue-tsc, component libraries, performance,
  security, accessibility, and module architecture (Feature-Sliced Design,
  vertical slices, layered or clean architecture). Use whenever the user
  works on a Vue or Nuxt codebase or plans a new Vue project, even if they
  do not name this skill, including incremental Options API/JavaScript
  migrations and small bug fixes. Not for unrelated backend TypeScript or
  purely visual styling critique.
license: MIT
---

# Vue Engineering

Deliver correct, maintainable Vue software with clear contracts, explicit
state ownership, idiomatic reactivity, and evidence for architectural and
performance decisions. Preserve valid project conventions. A small fix does
not require rearchitecting the application.

## Workflow

1. Establish the task and inspect local instructions, package.json, lockfile,
   configuration, existing modules, callers, tests and target environments.
   Distinguish declared versions from installed/resolved versions. For a new
   project, identify rendering needs, domain complexity, team constraints,
   security boundaries, SEO, accessibility and deployment; make explicit
   assumptions when information is absent.
2. Identify the boundary and owner: component, composable, feature, route,
   store, server cache, application service or backend. Define client-visible
   states, errors, lifecycle and invariants. Choose the simplest sufficient
   abstraction. Use the architecture guide for new projects or disputed boundaries.
3. Read only the relevant references below. Prefer the smallest coherent change.
   Use Composition API and typed SFCs for new Vue 3 work unless compatibility
   or established conventions warrant another approach. Options API remains
   valid. Do not impose a migration without its benefit and scope.
4. Implement behavior at the responsible boundary, including normal, empty,
   loading, error, permission and cancellation states as applicable.
   Preserve observable semantics; test failures and legitimate-use controls.
5. Verify with the project's package manager and available checks. Report
   command, result and unexecuted checks; do not infer runtime correctness
   from a successful build or type check. For performance claims, obtain
   representative before/after evidence.
6. Review contracts, state ownership and lifecycle before finishing. Explicitly
   separate confirmed defects, risks, contract gaps, and optional improvements.

## Engineering baseline

- Make props, emits, slots, model bindings and public imperative methods
  sufficient for actual client scenarios. Keep implementation details hidden.
  Clarify controlled vs uncontrolled state, ownership, defaults and event timing.
- Prefer one authoritative owner for each fact. Derive values with computed
  rather than synchronized copies; use a watcher for effects, not pure derivation.
- Keep domain transformations pure where useful. Validate untrusted data at
  runtime; static types cannot authenticate API responses or user input.
- Treat async result ownership as a correctness problem. Apply the cancellation
  and write-authority rules in [State and data](references/state-data.md).
- Preserve request isolation, serialization safety and deterministic hydration
  under SSR: see [SSR and Nuxt](references/ssr-nuxt.md).
- Use narrow module exports and actual behavioral contracts. Create a separate
  interface, repository, service or adapter only when it protects a meaningful
  boundary or supports real substitution. Avoid abstraction based on counts.
- Use accessible native semantics, predictable keyboard interactions and
  explicit focus ownership. The backend remains the authorization boundary.
- Respect minimum supported versions. Prefer stable compatible APIs for
  production. Check [sources and version gates](references/sources.md) before
  adopting newly introduced or experimental features, including Vapor Mode.

## Select references

| Task | Read |
| --- | --- |
| New app, modules, boundaries, FSD, layered/hexagonal decisions | [Architecture](references/architecture.md) |
| Props, emits, slots, defineModel, reactivity, composables, lifecycle | [Components and composables](references/components-composables.md) |
| Strict TS, type narrowing, schemas, generic APIs, typed Vue | [TypeScript](references/typescript.md) |
| Pinia, TanStack Query, remote/local state, mutations and races | [State and data](references/state-data.md) |
| Vue Router, params, guards, navigation failure, route reuse | [Routing](references/routing.md) |
| Nuxt, server boundaries, SSR, hydration, runtime config | [SSR and Nuxt](references/ssr-nuxt.md) |
| Vitest, Vue Test Utils, browser and SSR regression tests | [Testing](references/testing.md) |
| Rendering, memory, bundle cost, measurement, Vapor | [Performance](references/performance.md) |
| XSS, authentication, accessibility and focus | [Security and accessibility](references/security-accessibility.md) |
| Reusable UI packages, API stability, build and distribution | [Component libraries](references/component-libraries.md) |
| Options API, JavaScript, Vue 2 or major upgrades | [Migration](references/migration.md) |
| Official docs, framework versions and feature gates | [Sources](references/sources.md) |

Read cross-linked references only when their concerns are relevant to the
task. Do not preload the whole skill or treat every recommendation as a
mandatory architecture constraint.

## Audit output

For a code review, report findings ordered by impact. For each finding use:

- Severity and confidence; concrete file/symbol/call site.
- Observable violation or risk, affected users and the conditions required.
- Minimal reproduction or evidence; identify the relevant contract/owner.
- Smallest coherent correction and regression test; compatibility impact.

Distinguish executed tests, static analysis, and hypotheses. State what was
checked, controls that rejected false positives, and what remains unverified.
For architecture recommendations, show the proposed module tree, dependency
rules, a representative end-to-end flow, alternatives and trade-offs, and
incremental adoption criteria. For implementation, include the actual changes
and verification results. Do not report a hypothetical issue as a confirmed bug.
