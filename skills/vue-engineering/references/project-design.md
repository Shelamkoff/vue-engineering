# Design a new Vue and TypeScript project

## Contents

- [Establish the brief](#establish-the-brief)
- [Identify the architecture drivers](#identify-the-architecture-drivers)
- [Compare viable approaches and choose](#compare-viable-approaches-and-choose)
- [Specify boundaries and data flow](#specify-boundaries-and-data-flow)
- [Produce a concrete proposal](#produce-a-concrete-proposal)
- [Check the design and proceed](#check-the-design-and-proceed)
- [Primary sources](#primary-sources)

## Establish the brief

Use this workflow when the user has requirements, an empty repository, or a
product idea without an implemented application. Treat absent package files and
tests as the starting condition, not as findings against an existing project.
Read any available specification and local instructions; reuse decisions already
made by the user. Establish whether the requested output is a proposal, a working
foundation, or an implemented first capability.

Separate confirmed requirements, constraints, working assumptions, and unresolved
decisions. Continue with a useful provisional recommendation when details are
missing. Ask only questions whose answers materially change the design and cannot
be reasonably deferred. Mark a decision conditional when an unknown could
invalidate it; do not silently invent infrastructure or product requirements.

## Identify the architecture drivers

Focus on the factors relevant to this product; avoid a fixed questionnaire for
every small project. Use the user's actual scenarios and realistic data volumes.

| Driver | Establish | Consequence to consider |
|---|---|---|
| Product and consumers | Users, core jobs, routes, MVP scope; app versus package | Capability boundaries and supported public interfaces |
| Content and first response | Indexing, initial content, freshness, personalization | Client rendering, server HTML, prerendering, or a route-specific combination |
| Existing systems | Backend ownership, API contracts, authentication, available design system | Integration boundaries and reuse of established capabilities |
| Workflow and data | Rules, forms, shared state, concurrent edits, offline or live updates if required | Authoritative state, draft lifetime, conflicts and synchronization |
| Delivery | Hosting/runtime limits, team ownership, independent releases if required | Deployable units, framework choice and operational cost |
| Quality | User operations, expected data size, accessibility, privacy, localization | Measurable acceptance criteria and relevant verification |
| Growth | Known near-term changes and uncertain future needs | Boundaries to establish now and decisions to defer |

Use scale estimates as inputs to investigation; do not infer microfrontends or
performance guarantees from a user count, page count, or team size alone.
Treat provisional performance budgets as targets, not measured results.

## Compare viable approaches and choose

Use [architecture](architecture.md) for the meanings and costs of technical
folders, capability modules, vertical slices, FSD, and independent domain cores.
Compare the few materially viable choices against the actual drivers, then
recommend one. State why the alternatives are less suitable now and what evidence
would change that choice. Keep the comparison brief when constraints settle it.

Make independent decisions explicitly:

- Select rendering and delivery from content and hosting requirements. Vue with
  Vite, Nuxt with an appropriate rendering mode, or Vue enhancing existing server
  HTML can each be suitable. Authentication alone does not establish a need for
  SSR; public content alone does not rule out prerendering or existing server HTML.
- Select code organization from responsibilities and change patterns. A small
  application can start with cohesive pages. A growing capability can have a
  module without requiring every entity, repository, and service in advance.
- Choose local state, URL state, shared client state, and server-data handling
  separately. Justify Pinia or a query library through actual ownership and cache
  requirements rather than including every ecosystem package automatically.
- Choose package and deployment boundaries from real consumers and release
  requirements. One repository need not mean one deployment; multiple directories
  do not establish independently deployable applications.

Honor an existing backend. Define which system owns business rules, authorization,
validation and data. If proposing a rendering server or BFF, explain its necessary
responsibility without silently moving backend ownership into the frontend stack.
Account for the established session/cookie contract and trusted request destinations.

For a new Vite application, start from compatible official Vue tooling when
implementation begins. Prefer strict TypeScript and Composition API as this skill's
defaults. Verify current stable versions, peer requirements and runtime targets
before giving an executable setup. Distinguish a proposed toolchain from one
already installed and tested. Use Nuxt's own conventions when Nuxt is selected.

## Specify boundaries and data flow

Define modules around user capabilities and cohesive rules, rather than mirroring
every backend table. Name each module's responsibility, consumers, owned state,
public operations and permitted dependencies. Locate cross-module coordination
where it can depend on its participants without a cycle. Apply FSD restrictions
only if that methodology is selected; ordinary modules can have intentional
acyclic dependencies through public contracts.

Show a compact directory map with a purpose for every proposed area. Label paths
as proposed when no files exist. Keep framework routing, plugin discovery and
server/client conventions valid. Avoid empty layers and speculative packages.
Describe how important dependency restrictions will be checked, proportionately
to the project's actual boundaries and available tooling.

Trace one representative user operation through its UI entry, validation, data
boundary, state change, failure handling and visible result. Include concurrency
or disposal where the operation requires them. A directory map alone is insufficient
to establish that the architecture can support the workflow.

Identify the authoritative owner, readers and lifetime of important state.
Separate remote snapshots, editable drafts, URL selections and derived values.
For SSR, establish request isolation, payload visibility and shared-cache policy.
For offline or collaborative behavior, address conflicts and recovery explicitly
only when they are part of the product; avoid introducing a speculative sync engine.

Specify API errors, authorization enforcement, runtime validation and cancellation
at their actual boundaries. Define relevant keyboard, focus, form and loading
behavior alongside the feature contract. For a published library, use the
[library guidance](component-libraries.md) for its consumer and compatibility plan.

## Produce a concrete proposal

Scale detail to the decision. For a substantive architecture request, cover:

1. **Context:** goal, core scenarios, constraints, assumptions and unresolved facts.
2. **Recommendation:** rendering, framework/toolchain, code organization and
   delivery boundaries, each with a reason tied to the requirements.
3. **Alternatives:** relevant tradeoffs and the conditions for reconsidering them.
4. **Structure:** proposed modules/paths, responsibilities, public entry points
   and allowed dependencies; use a small diagram only when it clarifies relationships.
5. **Behavior:** one concrete flow, state ownership, API integration and relevant
   lifecycle, failure, security and accessibility requirements.
6. **Verification:** acceptance criteria and planned type, behavior, browser,
   build or consumer checks. Select checks for the actual risks.
7. **Implementation sequence:** smallest working foundation, first end-to-end
   capability and subsequent increments with an observable completion criterion.
8. **Decision record:** important decisions, deferred scope, remaining risks and
   concrete triggers for revisiting the architecture.

Use a concise decision table when separate ADR files add little value. Explain
which choices are easy to revise and which create lasting consumer or data contracts.
Avoid an unexplained technology list or many equally recommended architectures.
Do not promise scalability or security merely because a named pattern is selected.

## Check the design and proceed

Walk the representative operation through the proposed boundaries. Check that
every dependency has an allowed direction, every meaningful state has an owner,
and server-only capabilities stay outside the browser boundary. Confirm that
rendering and deployment fit the stated hosting and data freshness requirements.
Make sure the first implementation increment can exercise those decisions.

For design-only work, report assumptions and planned checks honestly; source
review and design reasoning do not establish a passing build or benchmark.
When implementation is requested, continue with scaffolding and the first working
capability within the authorized scope. Use existing user decisions without asking
for approval again. Validate the generated foundation before expanding it.

## Primary sources

Treat this workflow and its proposal format as engineering synthesis. Use primary
documentation for each selected framework or methodology's actual guarantees.

See the [central source index](sources.md#primary-source-map) and
[additional references](sources.md#additional-references).
