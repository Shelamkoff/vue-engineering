# TypeScript contracts

## Contents

- [Configuration](#configuration)
- [Boundary types](#boundary-types)
- [External data](#external-data)
- [Vue macros and refs](#vue-macros-and-refs)
- [Errors and async APIs](#errors-and-async-apis)
- [Verification](#verification)
- [Primary sources](#primary-sources)

## Configuration

Inspect the installed toolchain and existing scripts first. For a new Vue
application, start with the compatible official scaffold/`@vue/tsconfig`.
Keep browser, server, build-tool, and test globals in the appropriate projects.
Preserve project references rather than collapsing them into one permissive config.

Prefer `strict`. Consider `noUncheckedIndexedAccess` and
`exactOptionalPropertyTypes` explicitly; neither is implied by `strict`.
Adopt stronger options deliberately in existing code, with fixes at the owning
boundary rather than blanket assertions. Do not silently turn off a check.

Use type-only imports/exports for type-only dependencies; preserve required
runtime imports and side effects. Choose `module`, `moduleResolution`,
`verbatimModuleSyntax`, and isolated-transpilation settings for the actual
bundler/runtime and TypeScript version. A TS `paths` alias alone does not make
the same alias resolvable in every runtime, test runner, or package consumer.
Do not freeze a bundler's current transformer name into a permanent requirement.

Treat `vue-tsc` or the framework's equivalent SFC-aware check as distinct from
transpilation. Use the existing script, including its project-reference mode.
An editor hint, successful Vite build, or passing unit test is not a substitute.

## Boundary types

Specify public contracts where inference would hide meaning or expose internals.
Let inference handle obvious local values. Choose `type` versus `interface`
according to unions, augmentation, and composition needs, not a universal ban.

Use discriminated unions when consumers must distinguish materially different
states or results. Keep genuinely independent flags independent. Do not rebuild
a query library's state machine solely to use a preferred type pattern.

Use generics to preserve an actual relationship between inputs and outputs.
Do not add a type parameter that appears nowhere meaningful, or return an
arbitrary caller-selected `T` through an assertion.

Distinguish absence, invalid data, empty results, cancellation, and failure when
the consumer reacts differently. Preserve units and domain meaning for money,
dates, IDs, and pagination. Add a branded/domain type when it protects a useful
invariant; a type assertion alone does not establish that invariant at runtime.

Avoid `any`, non-null assertions, double assertions, and error suppression as
repairs for missing reasoning. Allow a narrow interoperability escape hatch
when its necessity and containment are explicit. Prefer `unknown` for untrusted
inputs and narrow it before use.

Distinguish TS `readonly` from runtime enforcement, snapshots, and ownership.
A readonly view may remain live; callers may retain aliases to its data.
Do not promise deep immutability or isolation from a type annotation alone.

## External data

Identify where API responses, URL input, persisted state, messages, and dynamic
configuration enter the application. Decide which properties must be checked,
what happens on malformed data, and who owns that check.

Generated client types and `request<User>()` describe expectations; they do not
prove the received JSON matches them. Reuse a suitable runtime decoder/schema
when present. Do not install a validation package for a trivial boundary, or
duplicate full validation at every internal function.

For TypeScript 4.9+, use a small decoder with an explicit projection contract:

```ts
export interface UserSummary {
  id: string
  label: string
}

export function decodeUserSummary(input: unknown): UserSummary {
  if (
    typeof input !== 'object' || input === null ||
    !('id' in input) || typeof input.id !== 'string' ||
    !('label' in input) || typeof input.label !== 'string'
  ) {
    throw new TypeError('Invalid user summary')
  }
  return { id: input.id, label: input.label }
}
```

This decoder intentionally accepts extra fields and returns only the two checked
strings. It does not validate ID format, nonempty labels, or arbitrary hostile
objects with getters; extend the contract only when the actual input requires it.
Choose date, timezone, and numeric conversion rules explicitly in real adapters.

## Vue macros and refs

Use either runtime or type declarations for `defineProps` and `defineEmits`;
do not combine both declaration forms in one call. Type-to-runtime conversion
is compiler/AST based, not arbitrary TypeScript evaluation: check supported
imported, mapped, and conditional types for the installed compiler.

Keep macro declarations within their compiler-supported scope; do not capture
setup-local runtime values in hoisted declaration options. Imported bindings and
specific compiler-supported constants have different rules.

Type event payloads and slots that form a public contract. Handle optional props,
nullable template refs, and missing injections intentionally. A generic
component's exposed instance can require a different helper from
`InstanceType<typeof Component>`; verify actual language-tool support.

For mutable defaults, distinguish `withDefaults` factories from native defaults
in supported reactive props destructuring. Do not mechanically transfer one
form's rules to the other. Use real consumer examples for complex macro types.

### Preserve generic component relationships

When a component is generic (Vue 3.3+ SFC generics), keep the relationship
between item type, selected values, event payloads, and slot props explicit.
Prefer inference from real props; use the supported `@vue-generic` template
annotation only when the language tools cannot infer the intended argument.
Use `ComponentExposed` from `vue-component-type-helpers` for a generic
component's exposed-instance type where `InstanceType` is insufficient;
verify the helper and installed language-tool compatibility rather than
assuming every generic SFC requires a new dependency.

Check a real consumer template, not only the generic component in isolation.
Include a valid inferred use, an explicitly typed use when required, and
rejected invalid items/events when the type contract supports that check.
Do not interpret compile-time slot/prop typing as validation of arbitrary
runtime values.

#### Generic item action example

For Vue 3.3+, a component that emits the same item type it receives and
exposes an explicit imperative action:

```vue
<script setup lang="ts" generic="T extends { id: string }">
const props = defineProps<{ item: T }>()
const emit = defineEmits<{ select: [item: T] }>()
defineSlots<{ default?(props: { item: T }): unknown }>()

function select() { emit('select', props.item) }
defineExpose({ select })
</script>

<template>
  <button type="button" @click="select">
    <slot :item="props.item">{{ props.item.id }}</slot>
  </button>
</template>
```

The slot is for presentation, not nested interactive controls. The parent
owns the item; the emitted value is the same item, not an independently
mutable copy. A consumer can render additional fields through the inferred
slot type and invoke the exposed action when that imperative capability is
part of its contract. The repository typecheck fixture exercises both the
model and generic examples with real Vue language tools.

## Errors and async APIs

Narrow caught `unknown` values before reading properties. Preserve relevant
causes for diagnostics while exposing only the errors the consumer needs.
Do not leak transport response types through a boundary intended to hide them.

Make promise ownership explicit. Handle or deliberately propagate rejection;
prefixing a promise with `void` alone does not handle its rejection.
Use cancellation/result types that match actual guarantees.

## Verification

Run the SFC-aware typecheck and relevant runtime tests separately. For public
generic types, include representative valid calls and deliberately invalid
consumer cases. Use `@ts-expect-error` only for a specific expected rejection,
and verify that the negative fixture actually participates in typechecking.
In compile-only Vue template fixtures, the language tools' supported
`@vue-expect-error` directive can check an expected diagnostic for the next
node. Confirm unused directives fail the check. Do not use suppression
directives in production to conceal broken consumer contracts.
Do not publish types that pass only because the consumer uses `skipLibCheck`.

## Primary sources

See the [central source index](sources.md#primary-source-map) and
[additional references](sources.md#additional-references).
