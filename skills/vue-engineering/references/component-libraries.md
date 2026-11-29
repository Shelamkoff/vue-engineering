# Component libraries and public API design

A UI component library has external clients and a compatibility obligation.
Design supported contracts around real use cases. Do not let app-specific
stores, routes, providers or undocumented DOM details leak into a reusable
primitive unless those dependencies are an explicit integration contract.

## Decide the public surface

Define the component's props, model(s), emits, slots, exposed methods,
attributes, semantic structure and theme tokens. Document default values,
valid combinations, controlled/uncontrolled behavior, timing, identity and
resource ownership. Use the [components guide](components-composables.md)
for the baseline contract rules.

- Prefer an explicit operation when callers would otherwise need fragile
  sequences of private actions. For example, expose focus() when a consumer
  needs focus, rather than the entire internal input instance.
- Separate independent responsibilities only when real clients benefit.
  A large option object can conceal incompatible modes; a discriminated
  union, named variants or separate components may be better. A simple
  boolean is fine for a genuine binary option.
- Do not leak mutable internal state through events or slots by accident.
  Define whether an exposed value is a snapshot, live readonly view or
  intentionally shared authority. Type readonly alone is not runtime
  isolation; preserve expected identity and supported sharing.
- Specify index/key semantics, invalid input behavior, event ordering,
  external updates, reset and disposal where relevant. Examples: a carousel
  needs a defined logical item identity separate from clones; a date input
  needs calendar-date versus instant semantics; a list must define what
  happens when a selected item is removed.
- Distinguish accessibility contracts from incidental visual implementation.
  Forward meaningful attrs to the correct element and provide predictable
  focus; see [Security and accessibility](security-accessibility.md).
- Document which CSS custom properties, classes, slots and DOM attributes
  are supported extension points. Avoid coupling consumers to undocumented
  internal markup. Prefer semantic design tokens to global CSS resets.
  Check dark/light, RTL, reduced motion and responsive layouts as supported.

## Packaging and integration

Declare compatible Vue peer dependencies and supported environments. Align
runtime/compiler/language tooling with the tested range. Avoid bundling a
second Vue runtime when peer integration is expected. Choose package export
conditions, ESM/CJS support and CSS distribution from real consumers.
Generate and verify declarations; check package files, sideEffects settings
and tree shaking in an actual consumer build. Do not mark necessary CSS
or initialization side effects as removable.

Keep SSR import paths safe: no unguarded DOM globals at module evaluation,
no leaking request state. See [SSR and Nuxt](ssr-nuxt.md). Test import,
mount/unmount, hydration and browser behavior for the promised platforms.
Separate optional integrations into adapters when their dependencies would
otherwise burden all consumers.

## Compatibility review

Evaluate callers, TypeScript consumers, slots, emitted payloads/timing,
model defaults, exposed methods, theme contracts, CSS imports, bundle format
and runtime behavior. A signature-compatible change may still be breaking.
Use the library's declared version policy; follow SemVer where adopted.
Document intentional behavior changes and migration. Verify old consumer
scenarios and new features with regression tests. Avoid speculative
abstractions and release blockers based only on public-method counts.

For evidence and performance see [Testing](testing.md) and
[Performance](performance.md). Source links are centralized in [sources](sources.md).
