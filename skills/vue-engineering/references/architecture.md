# Architecture and module design

Choose an architecture from product needs, volatility, real dependencies and
team ownership, not from a preferred folder tree. Vue and Nuxt conventions
are framework requirements only where the selected tooling says so; the rest
of this guide is design policy.

## Decide the application shape

| Approach | Appropriate when | Cost or risk |
| --- | --- | --- |
| Flat conventional Vue app | Small app, few business flows | Shared folders can grow into unrelated dependencies |
| Feature-first modules / vertical slices | Multiple independent workflows and owners | Cross-feature coordination must be deliberate |
| Feature-Sliced Design (FSD) | Teams need a consistent direction of dependencies and slice public APIs | Taxonomy, rule enforcement and cross-slice friction |
| Layered architecture | Distinct domain, application and infrastructure concerns benefit from separate evolution | Layer hopping and ceremony for simple screens |
| Ports/adapters or clean architecture | Business rules outlive UI and API providers; offline/multi-provider workflows | Extra translation and abstractions |
| Monorepo with reusable packages | Independent package ownership, versioning or multiple products | Build and release complexity |

A small app may remain conventional; a feature-first module may internally use
clean architecture only where complexity demands it. Do not introduce all
layers upfront. Nuxt file-based conventions remain in place; put feature
implementation behind route files instead of fighting the framework.

## New-project proposal

Identify the product, render strategy (SPA, SSR, SSG, hybrid), SEO and public
pages, authenticated workflows, backend/API contract, offline needs, state,
scale and team, localization and accessibility, build/deploy environments.
Choose Vite-based Vue or Nuxt according to those needs. Start with strict TS,
a locked package manager, linting/formatting, typecheck, unit/component and
critical-flow browser tests. Document assumptions. For example, a medium
catalogue/dashboard app with several independent features may use:

    src/
      app/              # composition root, router, app providers
      pages/            # route-level composition
      features/
        orders/
          api/          # network adapters and boundary mapping
          model/        # state, domain types, business operations
          ui/           # feature components and composables
          index.ts      # small supported feature API
        customers/
          ...
      shared/
        api/            # transport primitives, no feature business rules
        ui/             # reusable UI primitives
        lib/            # cross-domain utilities with actual reuse

The exact directories are not required. An orders page composes a list,
search/filter state and an order-loading operation through the orders public
API. The operation owns its result and error contract; the transport receives
a typed request and validates external data; the UI expresses the states.
Do not duplicate a remote cache in another store.

## Dependency direction and coupling

- Application composition can wire features and providers. Lower-level
  modules do not import the composition root or route-level implementation.
- Keep feature details private. Import across module boundaries through the
  public API; use local relative imports within a feature to avoid barrel
  cycles. An index export is an API, not runtime security.
- For conventional FSD, higher layers depend on permitted lower layers;
  same-layer slices are isolated by default. Typical layers are app, pages,
  widgets, features, entities, shared; use only needed layers. Check the
  current FSD documentation for defined exceptions such as explicit cross
  references in entities. Do not claim an arbitrary folder layout is FSD.
- Cross-feature use cases belong with the owner or an explicit composition
  boundary. Prefer passing inputs/commands rather than hidden global
  event buses or reciprocal imports.
- Use interfaces/ports for real independently changing contracts (e.g. an
  offline data provider or external payment SDK). A plain typed function is
  sufficient for a pure transformation or one straightforward request.
  Avoid one-to-one interfaces or repositories merely to satisfy SOLID.
- A service coordinating a use case may be a function; keep domain invariants
  with their owner. Preserve an existing public contract when changing internals.
- For a UI library, isolate application-specific routing, stores, auth and
  network calls unless the library explicitly promises such integration.

## Ownership and migration

Name one owner for each kind of state; see [State and data](state-data.md).
A route/page orchestrates, a feature owns domain behavior, shared primitives
own their local reusable contracts. Do not put every helper in shared.
Use strict compiler settings, path aliases that agree across TypeScript,
bundler and tests, and dependency/lint checks where boundaries warrant
enforcement. Add a module architecture decision record when the trade-offs
matter. Migrate vertical slices incrementally, establish compatibility tests,
extract meaningful duplication, and stop when the measured problems are solved.

For project recommendations include rationale, module tree, allowed imports,
sample data flow, test strategy, rollout and criteria for evolving the design.
See [sources](sources.md) for Vue scaling guidance and FSD's own specification.
