# Architecture and module boundaries

## Contents

- [Establish the context](#establish-the-context)
- [Choose a proportionate structure](#choose-a-proportionate-structure)
- [Keep independent decisions independent](#keep-independent-decisions-independent)
- [Define meaningful module boundaries](#define-meaningful-module-boundaries)
- [Apply FSD when the project adopts it](#apply-fsd-when-the-project-adopts-it)
- [Isolate a domain core when it earns its cost](#isolate-a-domain-core-when-it-earns-its-cost)
- [Design public entry points and inspect cycles](#design-public-entry-points-and-inspect-cycles)
- [Trace ownership and lifetime](#trace-ownership-and-lifetime)
- [Migrate incrementally and verify](#migrate-incrementally-and-verify)
- [Primary sources](#primary-sources)

## Establish the context

For a new project, use [new-project design](project-design.md) to turn requirements
into a concrete proposal; use this reference to assess its boundaries and methods.

Identify whether the target is an application, embedded widget, Nuxt project,
component library, or a package shared by several applications. Read existing
architecture decisions, framework conventions, entry points, imports, and tests.
Determine the actual consumers, rendering environments, compatibility promises,
state owners, and deployment boundaries before suggesting a directory structure.

Name the problem to solve: unclear ownership, coupled changes, leaked state,
cyclic initialization, inaccessible testing boundaries, or expensive integration.
Preserve an existing structure that supports the task. Treat directory names,
file length, and the absence of a favorite pattern as investigation prompts,
not proof of a defect. Separate confirmed failures from design tradeoffs.

## Choose a proportionate structure

Use this table as this skill's decision guidance, not as a Vue standard.
Combine compatible approaches only when their responsibilities remain clear.

| Approach | Prefer when | Inspect the cost |
| --- | --- | --- |
| Technical folders: components, stores, API | A small application remains easy to navigate | Check whether one change spreads across unrelated global folders |
| Domain-oriented modules: catalog, orders | Stable product capabilities have distinct ownership | Define contracts and dependency directions, not just folders |
| Feature or vertical slices: place-order | A user scenario changes as a cohesive unit | Avoid tiny slices that obscure larger responsibilities |
| Feature-Sliced Design | The project benefits from standardized layers and import rules | Apply the current methodology consistently; do not create unused layers |
| Clean or Hexagonal boundaries | Substantial rules need independence from UI or external systems | Justify ports, adapters, mappings, and orchestration |
| DDD modeling | Terms and invariants differ between business contexts | Establish context boundaries without requiring a class for each concept |

Start a new growing application with cohesive pages or capability modules and
small explicit interfaces. Extract shared behavior when its meaning and consumers
are established. Keep a page-specific form or request local when that is clearer.
Nest user scenarios inside a capability when they share ownership; compose a
cross-capability scenario at a level allowed to depend on its participants.

## Keep independent decisions independent

Choose SPA, SSR, SSG, progressive enhancement, or hybrid rendering from product
needs. Do not present a rendering mode as an alternative to modularity or FSD.

Adapt business boundaries to Nuxt conventions. Distinguish a business module,
a Nuxt layer that extends application files/configuration, and a Nuxt module
that extends framework behavior. Inspect generated routes, auto-imports,
aliases, and layer overrides when moving files; explicit imports alone do not
describe every Nuxt dependency. Preserve server/client execution boundaries.

Use workspace packages when several applications or libraries need separately
defined package contracts. Do not infer microfrontends from a monorepo, or infer
independent deployment from separate directories.

Consider microfrontends only when independent ownership and delivery justify
their integration cost. Evaluate dependency sharing, routing, failure isolation,
observability, and UI consistency. Do not introduce them solely because the
repository is large.

Use Atomic Design or component-driven organization for UI composition where
helpful. Define business rules and data ownership separately. For a UI library,
design for consumers rather than copying the host application's routes or stores.

## Define meaningful module boundaries

- Name the capability, state owner, supported consumers, and public operations.
- Co-locate files that change for the same reason; split independent concerns.
- Expose the smallest sufficient interface, including errors and lifecycle rules.
- Hide implementation paths when callers need only a stable module contract.
- Document allowed dependencies and verify important restrictions with available
  project tooling. Do not install a new architecture framework automatically.
- Allow intentional acyclic public dependencies between generic capability
  modules. Do not apply FSD's sibling-slice rule to a project that does not use FSD.
- Place cross-module coordination at an appropriate composition boundary; avoid
  moving business dependencies into a vaguely named shared utility to hide a cycle.
- Introduce shared code for a stable common responsibility. Similar syntax alone
  does not establish common business semantics.

Split components by responsibility, lifecycle, independent change, or meaningful
reuse. Treat size as a signal. Do not require a fixed container/form/list/footer
decomposition or a separate component for every visual section.

## Apply FSD when the project adopts it

Use the current pages-first approach: keep page-specific UI and logic in its
slice, then extract reusable responsibilities as needed. Do not enforce thin
pages or pre-create all layers. Treat Processes as deprecated.

Apply the layer import rule to other slices: import them from strictly lower
layers through their public APIs, not their internal files. Allow internal
imports within the same slice. Recognize that App and Shared contain segments
rather than business slices and allow their segments to reference one another;
this does not authorize upward dependencies. Define public entry points at
the useful boundary (for example, an individual Shared UI component or API
library), rather than requiring one barrel for an entire layer.

Use `entities/A/@x/B` for a deliberate API from entity A to entity B when their
relationship warrants it. Keep these relationships explicit and limited.
Do not use `@x` as a general exception for feature-to-feature dependencies.

Allow UI logic in Shared components and infrastructure in Shared API libraries;
do not flag every request function or interactive component there as a violation.
Keep business-specific ownership clear. Do not equate FSD `model` with a
framework-independent domain: it may contain stores, validation, and reactive
state. Apply framework independence only to a core designed with that promise.

## Isolate a domain core when it earns its cost

Keep substantial calculations, invariants, and state transitions independent of
Vue when the task benefits from an independent core. Adapt them to reactive UI
through components/composables at the edge. Keep Vue `Ref`, router instances,
Pinia stores, and transport-specific response objects out of that core's API.

Choose functions, data structures, or cohesive objects according to the problem.
Do not equate Clean Architecture, DDD, or SOLID with mandatory classes.
For each interface/port, name the consumer and the dependency or variation it
separates. One production implementation can justify a real boundary; a copied
interface or forwarding layer without an identifiable purpose adds obligations.
Keep dependencies explicit through parameters, factories, or scoped injection.

## Design public entry points and inspect cycles

Use explicit exports for supported contracts. Avoid exposing every internal file
through wildcard exports. A small `index.ts` is useful, but it is not mandatory
for every directory or every architecture. Respect adopted FSD conventions.

Within a slice, import a needed implementation file directly instead of importing
the slice's own barrel. Inspect large shared barrels for unwanted dependency
loading and impaired code splitting. Introduce component/library entry points
when the actual bundle or development behavior warrants them.

Separate environment-specific public entry points when a combined export mixes
server-only and client code. Check both type resolution and emitted dependency
graphs. Do not assume a filename, missing export, or TypeScript `private` provides
runtime security isolation.

Distinguish runtime initialization cycles from type-only relationships. Type-only
imports do not create the same runtime dependency, but still couple contracts and
may violate the project's architectural rules. Demonstrate the actual consequence
before reporting a cycle as a runtime defect. Fix the ownership problem rather
than replacing a visible import with an undocumented global lookup.

## Trace ownership and lifetime

Specify whether state belongs to a component, page, application, user session,
SSR request, or external cache. Check inputs, returned references, nested mutable
values, retained callbacks, and disposal across those boundaries.

Classify scope from behavior, not from the presence of a module-level declaration.
For server-side lifetimes use [request isolation](ssr-nuxt.md#isolate-request-owned-state);
for cache identity, freshness and account transitions use [state and data](state-data.md).

## Migrate incrementally and verify

1. Record the observable behavior and the dependency problem being corrected.
2. Select one cohesive boundary and identify callers, state, and public exports.
3. Preserve behavior or explain the authorized contract change explicitly.
4. Move ownership and adapt callers together; avoid permanent duplicate paths.
5. Check generated framework wiring and build/type resolution after file moves.
6. Run meaningful behavior checks and relevant import/build checks; distinguish
   executed verification from source analysis and remaining assumptions.
7. For libraries, verify the built package from a consumer, including declarations,
   exported paths, runtime dependencies, styles, and minimum supported Vue runtime.

## Primary sources

See the [central source index](sources.md#primary-source-map) and
[additional references](sources.md#additional-references).
