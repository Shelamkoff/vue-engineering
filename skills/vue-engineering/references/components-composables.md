# Components, reactivity, and composables

## Contents

- [Establish responsibility before extraction](#establish-responsibility-before-extraction)
- [Choose reactive semantics](#choose-reactive-semantics)
- [Preserve reactive inputs](#preserve-reactive-inputs)
- [Design the component contract](#design-the-component-contract)
- [Design the composable contract](#design-the-composable-contract)
- [Review asynchronous boundaries](#review-asynchronous-boundaries)
- [Verify the public behavior](#verify-the-public-behavior)
- [Primary sources](#primary-sources)


## Establish responsibility before extraction

Describe the component's user-visible responsibility and its state owner.
Keep a cohesive page implementation together when that makes its behavior easier to follow.
Extract a component for a meaningful independent responsibility, reusable interaction,
distinct lifecycle, or a boundary that improves testing and comprehension.
Treat file length and repeated markup as investigation prompts, not mandatory split thresholds.
Avoid a fixed container/form/list/footer decomposition for every CRUD screen.

Prefer Composition API and `<script setup lang="ts">` for new TypeScript components.
Respect a suitable existing Options API or render-function implementation.
Do not rewrite unrelated components simply to change syntax.
Keep styling conventions consistent with the project; scoped CSS, CSS Modules,
design-system utilities, and intentional global styles can all be appropriate.

## Choose reactive semantics

| Need | Prefer or consider | Check |
|---|---|---|
| Ordinary reactive value | `ref` | Understand object conversion and template unwrapping. |
| Cohesive reactive object | `reactive` | Preserve its proxy; extracting a primitive property loses tracking. |
| Derived value | `computed` | Keep the getter free of network requests and state-changing effects. |
| Side effect from specific inputs | `watch` | Declare the relevant sources and cleanup. |
| Side effect with implicit dependencies | `watchEffect` | Track synchronous reads; reads after the first `await` are not collected. |
| Root replacement or external instance | `shallowRef`, sometimes `markRaw` | Explain nested mutation and identity semantics. |

Keep source state small and derive other values instead of synchronizing duplicate refs.
Do not replace every primitive `ref` with `shallowRef` as a performance rule.
Do not mutate a computed result as a substitute for changing its source.
Use a writable computed only when the setter expresses an intentional contract.
Use `nextTick` or post-flush watchers for a demonstrated need to observe updated DOM;
do not add arbitrary timeouts to compensate for an unexplained lifecycle problem.

### Watch only the changes that matter

A watch on a deeply reactive object tracks nested reactive mutations by
default; a getter returning an object normally tracks replacement unless
deep watching is requested. Deep traversal does not turn raw or shallow
nested objects into reactive sources. Inspect the graph's actual proxy/ref
boundaries before attributing a missing update to the watcher. In a
deep watcher, old and new values can be the same object on a nested mutation;
do not infer the changed field from their identity. Prefer specific reactive
sources for a narrow effect; use deep traversal only when the contract
requires it. Vue 3.5+ supports a numeric maximum traversal depth. Measure
traversal costs for large graphs and test both nested mutation and replacement
when the distinction matters.

## Preserve reactive inputs

Inspect the installed compiler configuration before changing prop declarations.
Reactive destructuring of `defineProps` is enabled by default from Vue 3.5.
Earlier versions can have different or explicitly opted-in compiler behavior.
Keep `const props = defineProps<Props>()` when it is clear; it remains valid modern Vue.

For Vue 3.5+, pass a getter when the consumer must track a destructured prop:

```vue
<script setup lang="ts">
import { computed } from 'vue'

const { label } = defineProps<{ label: string }>()

function useDisplayLabel(readLabel: () => string) {
  return computed(() => readLabel().trim())
}

const displayLabel = useDisplayLabel(() => label)
</script>

<template>{{ displayLabel }}</template>
```

Do not infer that a getter is tracked merely because it was passed to a function.
Read it within a computed, watcher source, or another appropriate tracking context.
Accept a plain value when the contract intentionally takes a snapshot.
Use `MaybeRefOrGetter<T>` and `toValue` only when those input forms benefit callers;
calling `toValue` once outside a tracked context does not create a subscription.
Do not confuse this compiler transform with destructuring an arbitrary reactive object.

## Design the component contract

Declare relevant props, emitted events, slot props, and supported `v-model` bindings.
Keep parent-owned input changes explicit, normally through events or model updates.
Avoid changing nested parent objects by accident; document intentional shared mutation.
Review attribute and listener forwarding for wrappers and multiple-root components.
Ensure a declared emitted event is not also unintentionally forwarded and handled twice.
Declared events are consumed by the component; an undeclared listener may
fall through to its root. If a wrapper also emits that event, check whether
one native interaction invokes the consumer twice. Treat `useAttrs()` as a
view of current fallthrough attributes, not an ordinary reactive props object.
For reactive business inputs use explicit props; use an appropriate update
hook for effects that need current attributes.
Expose imperative capabilities such as focus only when declarative props/events are insufficient.
Avoid exposing the entire internal component instance or mutable implementation details.
Account for template refs being absent before mount and after conditional removal.
Register `defineExpose` before an asynchronous suspension when those members must be public.

### Respect compiler macro limits

- Use either a runtime declaration or a type declaration for `defineProps`/`defineEmits`.
- Treat `defineProps`/`defineEmits` declaration arguments and `defineOptions` options as hoisted; do not depend on per-instance setup variables there.
- Check the installed compiler before relying on imported or complex prop types.
- Do not assume macro conversion performs arbitrary TypeScript type analysis.
- A conditional type for one prop can work; a conditional type for the entire props object is not supported by the documented AST-based conversion.
- Use factories for mutable defaults passed through `withDefaults`; do not mechanically apply that requirement to native defaults in reactive props destructuring.
- Use `defineModel` for a real two-way contract; check absent parent values and defaults for desynchronization.
- Treat `defineSlots` as a typing aid, not runtime validation or guaranteed checking of returned slot content.

### Controlled model example

For Vue 3.4+, a text field with a required parent-initialized model:

```vue
<script setup lang="ts">
defineProps<{ id: string; label: string }>()
const model = defineModel<string>({ required: true })
</script>

<template>
  <label :for="id">{{ label }}</label>
  <input :id="id" v-model="model" />
</template>
```

The parent owns the string ref when it supplies both the model prop and its
update listener (normally through `v-model`). The child requests updates by
emitting; the parent decides whether to apply them. The `required` option
requires the prop, not the listener. Vue's model helper can update locally
when the parent omits a complete model binding; do not infer a strictly
controlled contract from `required: true` alone. When the contract forbids
local fallback even for a prop-only consumer, use an explicit read-only prop
and update event or an equivalent getter/setter that only emits. Test
prop-only use if it is supported, and distinguish the native input's temporary
DOM value from the authoritative model. This example intentionally has two roots: it supports only the
shown props/model, not arbitrary attribute forwarding. A reusable wrapper should
define its attribute forwarding contract explicitly, for example using
`inheritAttrs: false` and binding `$attrs` to the actual input. Test external
model updates and emitted edits. For Vue below 3.4 use explicit props/events.

### Provide and inject scoped capabilities

Use `InjectionKey<T>` (usually a shared exported symbol) to keep a provider
and its consumers aligned. The key must have the same runtime identity;
two symbols with the same description are not interchangeable. An injected
value may be absent: distinguish an optional dependency from a required one
and fail clearly at the consumer boundary when a required provider is missing.
Avoid an implicit default that silently creates a second state owner.

An app-level provider belongs to that app, and a component-level provider
is scoped to its descendants; a nearer provider can override it. A ref
provided as a value remains a ref when injected. Keep state changes with its
owner when that is the intended contract, for example by providing a
readonly view and named operations. A plain snapshot, a live readonly view
and an independently mutable object are different interfaces. Do not assume
TypeScript readonly freezes a nested object. For SSR, create user-specific
providers per request. Test the actual installation/provider hierarchy,
including absent and overridden providers when supported.

### Use custom directives for DOM behavior

Choose a directive for reusable low-level DOM behavior rather than ordinary
component state or composition. Register listeners and observers with an
explicit element lifetime, update them when binding inputs change, and
release them on unmount. Test repeated mount/update/unmount and SSR when
supported. A DOM-only directive is not a server rendering mechanism; use
the supported SSR hook only for attributes that must appear in server HTML.

## Design the composable contract

Name its inputs, returned capabilities, errors, effects, and state lifetime.
Prefer a plain object of refs when callers should destructure reactive results.
Choose readonly views when required by ownership; do not treat TypeScript readonly as deep runtime isolation.
Keep pure calculations as ordinary functions unless they need Vue-specific behavior.
Extract a composable for organization as well as reuse when the resulting boundary is meaningful.
Do not turn every function into `useSomething` or add service interfaces without a consumer benefit.

### Bind effects to an owner

Identify whether the owner is a component, store, explicit effect scope, or request.
Register component-dependent hooks and injections in a supported active context.
Prefer synchronous setup for ownership registration.
Recognize that top-level `await` in `<script setup>` receives compiler context restoration;
do not generalize this exception to arbitrary asynchronous callbacks.
For effects outside a component, use an explicit scope/disposal contract when appropriate.
Remember that an effect scope supplies effect ownership, not a component injection context.
Stop timers, listeners, observers, and watchers when their documented owner ends.
Decide whether a kept-alive component should pause work on deactivation or retain it.

For asynchronous effects, follow [the canonical ownership and cleanup rules](state-data.md#prevent-stale-writes).
Use `onWatcherCleanup` only during synchronous watcher execution on Vue 3.5+.
The callback-provided `onCleanup` permits later registration at the API level,
but registering after invalidation may be too late to protect an earlier resource.

## Review asynchronous boundaries

Treat `<Suspense>` as experimental under the currently documented Vue API.
Use it when its behavior fits the project; preserve framework integrations that already rely on it.
Do not add top-level `await` to an ordinary SPA component without accounting for async setup.
Provide an appropriate async boundary or the framework's supported equivalent.
Handle asynchronous failures explicitly: Suspense does not provide its own error boundary.
Use a suitable parent `onErrorCaptured`/`errorCaptured` policy when handling those failures.
Do not assume route lazy imports behave identically to suspensible async child components.

## Verify the public behavior

Check prop changes, events, model updates, slots, conditional mount/unmount, and cleanup.
Exercise both initial absence and later availability of DOM/component refs.
Test the consumer contract instead of reaching into private refs to reproduce the implementation.
For a reported reactivity defect, demonstrate a lost update and a valid-use control.

## Primary sources

See the [central source index](sources.md#primary-source-map) and
[additional references](sources.md#additional-references).
