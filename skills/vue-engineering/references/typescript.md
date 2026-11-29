# TypeScript and boundary contracts

Use the installed TypeScript and Vue language tooling. For new projects
prefer strict mode and vue-tsc (or the framework's equivalent) in CI.
Keep TS path resolution aligned with Vite/Nuxt, aliases and tests. Prefer
incremental migration over a broad unrelated compiler-flag change.

## Types and runtime data

Use unknown for untrusted data and narrow with a genuine runtime check or
schema validator. Type assertions, generic fetch wrappers and non-null
assertions do not validate values. Validate at ingress; map transport
representations to domain types when the boundary is meaningful.
Use discriminated unions to represent state that cannot occur simultaneously.

```ts
type LoadState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; value: T }
  | { status: 'error'; error: unknown }

function hasId(value: unknown): value is { id: string } {
  return typeof value === 'object' && value !== null
    && 'id' in value && typeof value.id === 'string'
}
```

This guard establishes only the stated property; it is not a complete
validator for an arbitrary entity. Normalize dates, nulls, numeric strings
and discriminants at the boundary instead of spreading unsafe casts.

Use generics to preserve meaningful relationships between inputs and outputs,
not to silence type errors. Prefer inference and explicit exported contracts
where consumers need a stable API. An interface and a type alias are both
valid tools; neither establishes behavior by itself. Prefer branded or
discriminated types only when confusion has real consequences.

## Vue typing

Use typed defineProps, defineEmits, defineSlots and defineModel supported by
the compiler version. Compiler macro type resolution has limits; runtime
validators may still be required. Use typed InjectionKey for a real shared
provider contract and handle a missing injection deliberately. Use
defineExpose for the narrow imperative surface consumed by a parent.
Ref types must include initial null/undefined when they occur; check access
after mounting. Vue 3.5+ useTemplateRef can help inference with matching
language tools; older projects may use explicitly typed refs.

Avoid any at domain boundaries. If an SDK forces it, isolate the unsafe seam,
validate data and document the limitation. Preserve literal unions with
appropriate inference or satisfies rather than broad assertions. Optional
fields and explicit undefined can differ under exactOptionalPropertyTypes;
noUncheckedIndexedAccess requires handling missing indices. Adopt extra
strictness deliberately and test existing code.

Readonly types are compile-time constraints; they do not imply deep freezing
or sole ownership. Exposing reactive objects can expose live state. Decide
whether callers receive a snapshot, restricted view or shared mutation
authority. For component and module semantics see
[Components](components-composables.md) and [Architecture](architecture.md).
For compiler API references see [sources](sources.md).
